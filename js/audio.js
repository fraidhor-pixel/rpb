export class AudioManager{
  constructor(settings={}){
    this.s={...settings};
    this.musicEl=null;
    this.voiceEl=null;
    this.ctx=null;
    this.masterStarted=false;
    this.toneTimer=null;this.sceneToken=0;this.lastSfx=new Map();
  }
  apply(settings){
    this.s={...this.s,...settings};
    if(this.musicEl){
      this.musicEl.volume=this.s.musicVolume;
      if(this.s.music)this.musicEl.play().catch(()=>{});
      else this.stop();
    }else if(!this.s.music&&this.toneTimer){
      this.stop();
    }
  }
  async start(){
    try{
      const Ctx=window.AudioContext||window.webkitAudioContext;
      if(!Ctx)return false;
      if(!this.ctx)this.ctx=new Ctx();
      if(this.ctx.state==='suspended')await this.ctx.resume().catch(()=>{});
      this.masterStarted=this.ctx.state!=='closed';
      return this.masterStarted;
    }catch{
      return false;
    }
  }
  async playScene(scene,src=null){
    const token=++this.sceneToken;
    if(this.musicEl){try{this.musicEl.pause();this.musicEl.currentTime=0;}catch{}this.musicEl=null;}
    if(this.toneTimer){clearInterval(this.toneTimer);this.toneTimer=null;}
    if(!this.s.music)return;
    await this.start();
    if(token!==this.sceneToken)return;
    if(src){
      try{
        const audio=new Audio(src);
        audio.loop=true;
        audio.volume=this.s.musicVolume;
        audio.preload='auto';
        this.musicEl=audio;
        await audio.play();
        if(token!==this.sceneToken){try{audio.pause();}catch{};if(this.musicEl===audio)this.musicEl=null;return;}
        return;
      }catch{}
    }
    this.syntheticMusic(scene);
  }
  syntheticMusic(scene='menu'){
    if(!this.ctx||!this.s.music||this.toneTimer)return;
    const tracks={
      menu:[196,247,294,330,262,220],
      campaign:[220,277,330,392,330,277],
      loadout:[262,330,392,523,392,330],
      almanac:[330,392,494,392,330,294],
      shop:[294,370,440,554,440,370],
      shop_seeds:[392,440,494,587,494,440],
      shop_chests:[220,277,330,392,330,277],
      shop_skins:[330,392,523,659,523,392],
      garden:[196,220,262,330,294,247],
      quests:[247,294,370,440,370,294],
      settings:[220,247,294,330,294,247],
      skins:[262,294,370,440,494,440],
      endless:[165,196,247,294,247,196],
      world0:[196,247,294,330,262,220],
      world1:[220,277,330,370,311,247],
      world2:[185,233,277,311,277,233],
      world3:[247,330,392,494,440,330],
      world4:[146,185,220,277,220,185],
      boss0:[110,147,196,147,123,98],
      boss1:[123,165,220,185,147,110],
      boss2:[98,123,165,196,147,110],
      boss3:[146,196,247,330,262,196],
      boss4:[73,98,123,146,110,82],
      minigames:[262,330,392,523,392,330],
      minigame_conveyor:[330,392,494,587,523,440],
      minigame_fog:[196,233,294,247,220,185],
      minigame_vases:[294,330,392,440,392,330],
      minigame_bowling:[220,277,330,440,523,440]
    };

      for(let w=5;w<15;w++){
        tracks[`world${w}`]=[165+w*7,208+w*9,247+w*11,330+w*13,294+w*5,220+w*3];
        tracks[`boss${w}`]=[82+w*3,110+w*5,147+w*7,98+w*4,73+w*2,61+w];
      }
      tracks['world14']=[148,185,247,330,278,196];
      tracks['boss14']=[55,73,98,123,92,61];
    const notes=tracks[scene]||tracks.menu;
    let i=0;
    this.toneTimer=setInterval(()=>{
      if(!this.s.music||!this.ctx||this.ctx.state==='closed')return;
      const o=this.ctx.createOscillator(),g=this.ctx.createGain();
      o.type='triangle';
      const f=notes[i++%notes.length];
      o.frequency.setValueAtTime(f,this.ctx.currentTime);
      g.gain.setValueAtTime(this.s.musicVolume*0.03,this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001,this.ctx.currentTime+0.18);
      o.connect(g);g.connect(this.ctx.destination);
      o.start();o.stop(this.ctx.currentTime+0.18);
    },340);
  }
  stop(){
    this.sceneToken++;
    if(this.musicEl){try{this.musicEl.pause();this.musicEl.currentTime=0;}catch{}this.musicEl=null;}
    if(this.voiceEl){try{this.voiceEl.pause();this.voiceEl.currentTime=0;}catch{}this.voiceEl=null;}
    if(this.toneTimer){clearInterval(this.toneTimer);this.toneTimer=null;}
  }
  voice(src){
    if(!src||!this.s.sfx)return false;
    try{
      if(this.voiceEl){try{this.voiceEl.pause();this.voiceEl.currentTime=0;}catch{}}
      const audio=new Audio(src);
      audio.volume=Math.min(1,Math.max(0,Number(this.s.sfxVolume)||0));
      audio.preload='auto';
      this.voiceEl=audio;
      audio.addEventListener('ended',()=>{if(this.voiceEl===audio)this.voiceEl=null;},{once:true});
      const p=audio.play();
      if(p&&typeof p.catch==='function')p.catch(()=>{if(this.voiceEl===audio)this.voiceEl=null;});
      return true;
    }catch{return false;}
  }
  destroy(){this.stop();if(this.ctx){this.ctx.close().catch(()=>{});this.ctx=null;}this.masterStarted=false;}
  sfx(type='hit'){
    if(!this.s.sfx||!this.ctx||this.ctx.state==='closed')return;
    const wallNow=performance.now();const last=this.lastSfx.get(type)||-Infinity;if(wallNow-last<35)return;this.lastSfx.set(type,wallNow);
    const map={
      click:[330,.045,'triangle'],place:[520,.08,'sine'],error:[100,.1,'square'],coin:[780,.12,'triangle'],pill:[430,.08,'sine'],boom:[78,.22,'sawtooth'],win:[523,.18,'sine'],lose:[110,.38,'sawtooth'],unlock:[392,.12,'triangle'],chest:[660,.22,'triangle'],upgrade:[294,.2,'sine'],power_fire:[130,.22,'sawtooth'],power_ice:[860,.18,'sine'],power_electric:[520,.18,'square'],power_nourish:[360,.2,'triangle'],shovel:[210,.12,'sine'],
      flauery_hit:[330,.09,'triangle'],flauery_burst:[92,.28,'sawtooth'],char_dimasik:[480,.07,'sine'],char_kirieshka:[220,.06,'square'],char_freidhor:[900,.08,'square'],char_kovsh:[310,.08,'triangle'],char_sol:[660,.1,'sine'],char_hammer:[180,.1,'square'],char_skullik:[120,.11,'sine'],char_dich:[540,.1,'triangle'],char_misha:[260,.05,'square'],char_lev:[95,.2,'sawtooth'],char_esp32:[700,.07,'square'],char_syrnik:[1200,.08,'square'],char_denis:[370,.06,'triangle'],char_daniil:[210,.09,'sawtooth'],char_catgrush:[70,.25,'sawtooth'],
      enemy_boar:[160,.06,'sawtooth'],enemy_gunboar:[480,.07,'square'],enemy_armored:[90,.1,'square'],enemy_muborov:[300,.1,'sine'],enemy_boarfast:[240,.05,'square'],enemy_raspberry:[780,.1,'sawtooth'],enemy_balloon:[560,.08,'sine'],enemy_egyptian:[210,.08,'triangle'],enemy_tomb:[130,.12,'sine'],enemy_rubber:[180,.08,'sine'],enemy_torch:[100,.16,'sawtooth'],enemy_airship:[230,.1,'triangle'],enemy_pillboar:[360,.05,'square'],enemy_saefag:[58,.18,'sawtooth'],enemy_prime:[620,.09,'sine'],boss:[55,.3,'sawtooth'],gunshot:[170,.06,'square']
    };
    let [f,d,w]=map[type]||[260,.05,'square'];
    if(!map[type]){
      let h=0;for(let i=0;i<String(type).length;i++)h=((h<<5)-h+String(type).charCodeAt(i))|0;
      const waves=['sine','triangle','square','sawtooth'];
      f=120+Math.abs(h%760);d=.045+(Math.abs(h)%95)/1000;w=waves[Math.abs(h)%waves.length];
    }
    const o=this.ctx.createOscillator(),g=this.ctx.createGain(),now=this.ctx.currentTime;
    o.type=w;o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(Math.max(30,f*.58),now+d);
    g.gain.setValueAtTime(this.s.sfxVolume*.07,now);g.gain.exponentialRampToValueAtTime(.0001,now+d);
    o.connect(g);g.connect(this.ctx.destination);o.start(now);o.stop(now+d+.03);
  }
}
