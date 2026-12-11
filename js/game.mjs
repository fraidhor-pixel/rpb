const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const uid=()=>{try{return crypto.randomUUID()}catch{return `${Date.now()}-${Math.random()}`}};
const SHARED_IMAGES=new Map();
const SHARED_IMAGE_LOADS=new Map();
const seededFieldRand=(seed)=>{let s=(Number(seed)||1)>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
const FLOWERY_SPAWN_VOICES=[
  'assets/sounds/flowery/flowery_leaf_it_to_me.wav',
  'assets/sounds/flowery/flowery_2.wav'
];
const FLOWERY_HIT_VOICES=[
  'assets/sounds/flowery/flowery_jarona_4.wav',
  'assets/sounds/flowery/flowery_jarona_3.wav',
  'assets/sounds/flowery/flowery_jarona_2.wav',
  'assets/sounds/flowery/flowery_jarona_1.wav'
];
const FLOWERY_BURST_VOICE='assets/sounds/flowery/flowery_last_jarona.wav';
const BOSS_MUSIC={
  lucifraud:'assets/music/lucifraud_i_will_survive.mp3',
  verity:'assets/music/verity_rydermix.mp3'
};
class GameEngine{
  constructor({canvas,level,characters,enemies,bosses,save,audio,progression,onEnd,persist}){
    this.canvas=canvas;this.ctx=canvas.getContext('2d');this.level=level;this.characters=characters;this.enemies=enemies;this.bosses=bosses;this.save=save;this.audio=audio;this.progression=progression;this.onEnd=onEnd;this.persist=persist||(()=>{});
    this.running=false;this.paused=false;this.shovelMode=false;this.discoRaveUntil=0;this.nextRaveAt=18;this.oilCells=[];this.vietnamShots=0;this.t=0;this.last=0;this.waveIndex=0;this.pendingSpawns=[];this.nextRegularSpawnAt=level.endless?6:18;this.regularSpawnCount=0;this.waveStates=[];this.pills=level.startingPills;this.coins=save.currency;this.score=0;this.kills=0;this.selected=null;this.cols=level.columns||9;this.lanes=level.lanes||5;
    this.cells=Array.from({length:this.lanes},()=>Array(this.cols).fill(null));this.graves=Array.from({length:this.lanes},()=>Array(this.cols).fill(0));this.blockedUntil=Array.from({length:this.lanes},()=>Array(this.cols).fill(0));this.hazardAt=this.t+8;this.hazardFlashUntil=0;this.guys=[];this.enemiesLive=[];this.projectiles=[];this.effects=[];this.marmeladPoisonCells=[];this.gasterWaves=[];this.currentAttacker=null;this.texts=[];this.saltZones=[];this.stormClouds=[];this.assets=new Map();this.cooldowns={};this.powerCooldowns={};this.global={fireUntil:0,iceUntil:0};this.bossTelegraphUntil=0;this.bossFlashUntil=0;this.bossSpawned=false;this.bossSplash={until:0,start:0,bossId:null};this.waveBanner={life:0,max:0,title:'',sub:''};this.destroyed=false;this.frameBound=this.frame.bind(this);this.maxEffects=420;this.maxTexts=80;this.lastErrorLog=0;this.endless=!!level.endless;this.endlessWave=0;this.nextEndlessWaveAt=30;this.nextEndlessSurgeAt=48;this.endlessDeckSwapReady=false;this.endlessDeckSwapAt=75;this.targetingGuy=null;this.activeDeck=[];this.realityPulseAt=18;this.worldMechanicAt=12;this.currentWaveBannerCount=0;this.discoLitUntil=Array.from({length:this.lanes},()=>Array(this.cols).fill(0));this.discoLightEffects=[];this.campaignDifficulty=this.endless?1:clamp(1+(((Number(level.world)||0)*10+Math.max(0,(Number(level.number)||1)-1))/149)*0.70,1,1.70);this.verityAdUntil=0;this.verityHatUntil=0;this.verityStringUntil=0;this.verityStringTargets=[];this.verityMichaelSerial=0;this.pacmanFreeAt=this.t+2;this.pacmanBreathAt=this.t+6;this.pacmanGhostDefense=[0,0,0,0];this.herculesJawAt=this.t+7;this.herculesThrowAt=this.t+13;this.dragonMeteorAt=this.t+10;this.dragonPortalAt=this.t+16;this.dottoreRiftAt=this.t+9;this.dottoreShieldAt=this.t+18;this.dottoreCutAt=this.t+13;this.dottoreShieldUsed=[false,false,false,false];this.antScanAt=this.t+8;this.antMutationAt=this.t+15;this.robertSideViewUntil=0;this.robertCameraX=0;this.robertDragX=0;this.robertCameraRow=Math.floor(this.lanes/2);this.robertRewindAt=this.t+15;this.robertRewindHistory=[];this.robertEpicAt=this.t+22;this.robertDestructiveFireAt=this.t+8;this.robertFrostAt=this.t+15;this.robertElectroAt=this.t+24;this.robertCollisionAt=this.t+31;this.robertShadowsAt=this.t+40;this.robertAuthorityAt=this.t+50;this.robertMountainPairs=[];this.robertMountainMain=new Set();this.robertMountainBlocked=new Set();this.robertElectroUntil=0;this.robertFrostUntil=0;this.robertShadowState=null;this.robertAuthorityState=null;
    this.bound=this.resize.bind(this);window.addEventListener('resize',this.bound);this.resize();this.pointer=this.pointer.bind(this);canvas.addEventListener('pointerdown',this.pointer);this.pointerMove=this.pointerMove.bind(this);canvas.addEventListener('pointermove',this.pointerMove);canvas.addEventListener('pointerup',()=>{this.robertDragging=false});canvas.addEventListener('pointercancel',()=>{this.robertDragging=false});this.loadImages();
  }
  async loadImages(){
    const list=new Set();
    for(const x of this.characters)if(x?.sprite)list.add(x.sprite);
    list.add('assets/effects/hellhammer_mjollnir.png');
    for(const x of this.enemies)list.add(`assets/enemies/${x.id}.png`);
    for(const x of this.bosses)list.add(`assets/bosses/${x.id}.png`);
    if(this.level.background)list.add(this.level.background);
    for(const path of list){
      if(SHARED_IMAGES.has(path)){const im=SHARED_IMAGES.get(path);if(im)this.assets.set(path,im);continue;}
      let pending=SHARED_IMAGE_LOADS.get(path);
      if(!pending){
        pending=(async()=>{try{const im=new Image();im.decoding='async';im.src=path;if(typeof im.decode==='function')await im.decode();else await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=reject;});SHARED_IMAGES.set(path,im);return im;}catch{SHARED_IMAGES.set(path,null);return null;}finally{SHARED_IMAGE_LOADS.delete(path);}})();
        SHARED_IMAGE_LOADS.set(path,pending);
      }
      const im=await pending;if(im)this.assets.set(path,im);
    }
  }
  destroy(){this.destroyed=true;this.running=false;window.removeEventListener('resize',this.bound);this.canvas.removeEventListener('pointerdown',this.pointer);this.canvas.removeEventListener('pointermove',this.pointerMove);if(this.raf)cancelAnimationFrame(this.raf);this.raf=null;this.pendingSpawns.length=0;this.guys.length=0;this.enemiesLive.length=0;this.projectiles.length=0;this.effects.length=0;this.texts.length=0;this.audio.stop();}
  resize(){const r=this.canvas.getBoundingClientRect();const d=Math.min(2,window.devicePixelRatio||1);const rw=Math.max(1,r.width||1280),rh=Math.max(1,r.height||720);this.canvas.width=Math.max(900,Math.floor(rw*d));this.canvas.height=Math.max(520,Math.floor(rh*d));this.scaleX=this.canvas.width/1280;this.scaleY=this.canvas.height/720;}
  start(){this.audio.start();this.running=true;this.last=performance.now();this.raf=requestAnimationFrame(this.frameBound);const bossId=this.level.boss||this.level.miniBoss||this.level.eventBoss;const customBossMusic=BOSS_MUSIC[bossId]||null;this.audio.playScene(bossId?`boss${this.level.world}`:`world${this.level.world}`,bossId?(customBossMusic||null):this.level.music);}
  setPaused(v){this.paused=v;}
  pointer(ev){if(this.paused||!this.running)return;if(this.robertSideViewUntil>this.t){this.robertDragging=true;this.robertLastPointerY=ev.clientY;return;}const r=this.canvas.getBoundingClientRect();const x=(ev.clientX-r.left)/r.width*1280,y=(ev.clientY-r.top)/r.height*720;if(y<120||x<80||x>1230)return;const c=Math.floor((x-105)/112),row=Math.floor((y-155)/100);if(row<0||row>=this.lanes||c<0||c>=this.cols)return;if(this.shovelMode){this.shovel(row,c);return;}if(this.targetingGuy){this.deployVietnamAt(row,c);return;}const occupied=this.cells[row]?.[c];if(occupied&&['vietnam','letopis','zavod','glovefreid'].includes(occupied.char)){if(this.activateGuy(occupied))return;}if(!this.selected)return;this.place(this.selected,row,c);}
  pointerMove(ev){
    if(!this.running||this.paused||this.robertSideViewUntil<=this.t||!this.robertDragging)return;
    const dy=ev.clientY-(this.robertLastPointerY??ev.clientY);this.robertLastPointerY=ev.clientY;
    this.robertCameraRow=clamp((this.robertCameraRow??Math.floor(this.lanes/2))-dy/90,0,Math.max(0,this.lanes-1));
  }
  shovel(row,col){
    const g=this.cells[row]?.[col];
    if(!g){this.audio.sfx('error');return false;}
    const root=g.chemicalRootId?this.getChemicalRoot(g):g;
    if(root?.chemicalPartnerId){const partner=this.guys.find(x=>x.id===root.chemicalPartnerId&&!x.dead);if(partner)partner.dead=true;root.dead=true;this.cells[row][col]=null;this.pushEffect({kind:'chemicalBreak',x:root.x,y:root.y,life:.55,max:.55});}
    else{g.dead=true;this.cells[row][col]=null;}
    this.pushEffect({kind:'shovel',x:g.x,y:g.y,life:.3,max:.3});this.audio.sfx('shovel');this.shovelMode=false;this.selected=null;return true;
  }
  deployVietnamAt(row,col){
    const g=this.targetingGuy;
    if(!g||g.dead){this.targetingGuy=null;return false;}
    if((g.shots||0)>=3){this.targetingGuy=null;return false;}
    const soldier={id:uid(),char:'vietnamSoldier',row,col,x:161+col*112,y:205+row*100,hp:90,maxHp:90,atk:.25,life:18,temp:true,invulnerable:true,dead:false};
    this.guys.push(soldier); g.shots=(g.shots||0)+1; g.specialAt=this.t+.25; this.targetingGuy=null;
    if(g.shots>=3) g.overheated=true;
    this.pushEffect({kind:'soldierDeploy',x:soldier.x,y:soldier.y,life:.55,max:.55}); this.audio.sfx('char_vietnam'); return true;
  }

  fireTiviMan(g,e){if(!g||g.dead)return false;const d=this.characters.find(x=>x.id==='tivi_man')||{};const dmg=this.stat('tivi_man','damage',d.damage);this.projectiles.push({x:g.x+24,y:g.y-8,row:g.row,target:null,speed:610,damage:dmg,type:'uv',owner:g.id,life:2.8,hitIds:[],uv:true});g.tvCharging=false;g.tvChargeAt=0;g.atk=this.stat('tivi_man','attackSpeed',d.attackSpeed);this.pushEffect({kind:'bossFun',variant:'tiviBlast',x:g.x,y:g.y,tx:e?.x,ty:g.y,life:.75,max:.75});this.pushText({x:g.x,y:g.y-46,text:'УЛЬТРАФИОЛЕТ!',life:.6,max:.6});this.audio.sfx('boom');return true;}
  activateGuy(g){
    if(!g||g.dead)return false;
    const d=this.characters.find(x=>x.id===g.char);
    if(!d)return false;
    if(this.t<(g.specialAt||0)){this.audio.sfx('error');return true;}
    if(g.char==='tivi_man'){
      if(g.tvCharging){const e=this.enemiesLive.filter(x=>!x.dead&&x.row===g.row&&x.x>g.x).sort((a,b)=>a.x-b.x)[0];if(e){this.fireTiviMan(g,e);return true;}}return false;
    }
    if(g.char==='vietnam'){
      g.shots=g.shots||0;
      if(g.shots>=3||g.overheated){g.specialAt=this.t+40;g.shots=0;g.overheated=false;this.pushText({x:g.x,y:g.y-52,text:'ОГЛУШЕНИЕ 40с',life:1.1,max:1.1});this.pushEffect({kind:'specialStun',x:g.x,y:g.y,life:.7,max:.7});return true;}
      this.targetingGuy=g;this.pushText({x:g.x,y:g.y-52,text:'🎯 ВЫБЕРИ КЛЕТКУ ДЛЯ СОЛДАТИКА',life:1.5,max:1.5});return true;
    }
    if(g.char==='letopis'){
      if(!g.recorded){
        const current=[...this.enemiesLive].filter(e=>!e.dead&&!e.boss).sort((a,b)=>a.x-b.x).map(e=>e.type).slice(0,14);
        g.recorded=current;g.specialAt=this.t+26;this.pushText({x:g.x,y:g.y-52,text:'ПОСЛЕДОВАТЕЛЬНОСТЬ ЗАПИСАНА',life:1.4,max:1.4});
      }else{
        const byType=new Map();for(const e of this.enemiesLive.filter(e=>!e.dead&&!e.boss)){if(!byType.has(e.type))byType.set(e.type,[]);byType.get(e.type).push(e);}
        let k=0;for(const type of g.recorded){const arr=byType.get(type)||[];for(const e of arr.slice(0,2)){e.x=Math.max(170,1180-k*72);e.row=(g.row+(k%2))%this.lanes;e.y=205+e.row*100;e.slowUntil=Math.max(e.slowUntil||0,this.t+2.5);k++;if(k>=14)break;}if(k>=14)break;}
        g.recorded=null;g.specialAt=this.t+26;this.pushText({x:g.x,y:g.y-52,text:'ПОРЯДОК ВОССТАНОВЛЕН',life:1.2,max:1.2});this.pushEffect({kind:'recordReplay',x:g.x,y:g.y,life:.8,max:.8});
      }
      this.audio.sfx('char_letopis');return true;
    }
    if(g.char==='zavod'){
      for(const id of Object.keys(this.cooldowns))this.cooldowns[id]=Math.min(this.cooldowns[id],this.t+0.15);
      for(const o of this.guys){if(o.dead||o===g||o.temp)continue;if(Number.isFinite(o.specialAt))o.specialAt=Math.min(o.specialAt,this.t+0.15);}
      g.specialAt=this.t+22;this.pushText({x:g.x,y:g.y-52,text:'ПЕРЕЗАРЯДКИ УСКОРЕНЫ',life:1.2,max:1.2});this.pushEffect({kind:'factoryBoost',x:g.x,y:g.y,life:.8,max:.8});this.audio.sfx('char_zavod');return true;
    }
    if(g.char==='glovefreid'){
      const dur=8+(this.save.plantLevels?.[g.char]||1)*.18;for(const e of this.enemiesLive)if(!e.dead&&!e.boss){const dE=this.enemies.find(x=>x.id===e.type);if(dE?.robot)e.disabledUntil=this.t+dur;}g.specialAt=this.t+16;this.pushText({x:g.x,y:g.y-52,text:`РОБОТЫ ОТКЛЮЧЕНЫ ${dur.toFixed(1)}с`,life:1.2,max:1.2});this.pushEffect({kind:'robotBan',x:g.x,y:g.y,life:.8,max:.8});this.audio.sfx('char_glovefreid');return true;
    }
    return false;
  }

  stat(charId,key,base){const level=Math.max(1,this.save.plantLevels?.[charId]||1);const pu=this.progression?.plantUpgrade||{};const milestones=pu.milestones||{};const mult=(keyName,per)=>{let m=1+per*(level-1);for(const [lv,bonus] of Object.entries(milestones))if(level>=Number(lv))m+=Number(bonus[keyName]||0);return m;};if(key==='health')return Math.round(base*mult('health',pu.healthPerLevel??.05));if(key==='damage')return Math.round(base*mult('damage',pu.damagePerLevel??.05));if(key==='attackSpeed')return Math.max(.25,base*(1-(pu.attackSpeedReductionPerLevel??.015)*(level-1)));if(key==='cooldown')return Math.max(.8,base*(1-(pu.attackSpeedReductionPerLevel??.015)*(level-1)));if(key==='cost'){const red=Number(pu.costReductionByPlant?.[charId]||0);return Math.max(20,Math.round(base-red*(level-1)));}if(key==='abilityMultiplier'){let bonus=0;if(level>=5)bonus+=.06;if(level>=10)bonus+=.07;if(level>=15)bonus+=.08;if(level>=20)bonus+=.09;return 1+bonus;}return base;}
  place(char,row,col){
    const def=this.characters.find(x=>x.id===char);if(!def)return;
    const mountainKey=`${row},${col}`;
    if(this.robertMountainBlocked?.has(mountainKey)&&!this.robertMountainMain?.has(mountainKey)){this.audio.sfx('error');return;}
    const existing=this.cells[row][col];
    const chemicalPair=existing&&((existing.char==='sukhar'&&char==='skubzik')||(existing.char==='skubzik'&&char==='sukhar'))&&!existing.chemicalPartnerId;
    if(existing&&def.type!=='premium_absorb'&&!chemicalPair){this.audio.sfx('error');return;}
    if(this.graves[row][col]>this.t||this.blockedUntil[row][col]>this.t){this.audio.sfx('error');return;}
    if(char==='hellhammer'&&this.guys.filter(x=>!x.dead&&x.char==='hellhammer').length>=3){this.audio.sfx('error');return;}
    if((this.cooldowns[char]||0)>this.t||this.pills<this.stat(char,'cost',def.cost)){this.audio.sfx('error');return;}
    const cost=this.stat(char,'cost',def.cost);this.pills-=cost;this.cooldowns[char]=this.t+this.stat(char,'cooldown',def.cooldown);
    const hp=this.stat(char,'health',def.health);
    const g={id:uid(),char,row,col,x:161+col*112,y:205+row*100,hp,maxHp:hp,atk:0,aux:0,hidden:false,armed:def.type==='mine',invulnerable:def.id==='misha',dead:false,linked:null,burnUntil:0,anchorId:existing?.id||null,storedPills:def.type==='bank'?0:undefined,oilUntil:0,shieldHp:def.type==='premium_absorb'?this.stat(char,'health',def.health):0,stormCooldown:0,stunCooldownAt:0,flaueryStacks:0,chemicalRootId:null,chemicalPartnerId:null,chemicalPartner:false,chemicalHp:0,chemicalMaxHp:0,chemicalPulseAt:0,rolling:false,rollHitIds:[],rollSpeed:780,rollEndX:1215,hammerActive:false,mityaCharge:0,mityaStormBoostNext:false};
    if(def.type==='premium_absorb'){g.temp=true;g.invulnerable=true;}
    this.guys.push(g);if(!existing)this.cells[row][col]=g;
    this.pushEffect({kind:'spawn',x:g.x,y:g.y,life:.32,max:.32});this.audio.sfx(`char_${char}`);
    if(def.type==='flauery'){const voice=FLOWERY_SPAWN_VOICES[Math.floor(Math.random()*FLOWERY_SPAWN_VOICES.length)];this.audio.voice(voice);}
    if(def.type==='bomb'||def.type==='doom'){g.aux=this.t+(def.type==='doom'?1.3:1);if(this.robertFrostUntil>this.t){g.robertFrostDetonateAt=g.aux;g.robertFrostAbilityDamage=this.stat(char,'damage',def.damage||0)*this.stat(char,'abilityMultiplier',1);g.robertFrostRadius=Number(def.range)||200;}}
    if(def.type==='mine')g.aux=this.t+.5;
    if(def.type==='bank')g.storedPills=0;
    if(def.type==='premium_freeze'){this.saltZones.push({row,col,until:this.t+10,trapArmed:false});g.dead=true;this.guys=this.guys.filter(x=>x!==g);this.cells[row][col]=null;this.pushEffect({kind:'saltFreezeZone',x:g.x,y:g.y,life:1.1,max:1.1});this.pushText({x:g.x,y:g.y-38,text:'🧂 СОЛЯНАЯ ЗОНА · 10с',life:1.1,max:1.1});}
    if(chemicalPair){
      const root=existing;root.chemicalRootId=root.id;root.chemicalPartnerId=g.id;root.chemicalHp=3000;root.chemicalMaxHp=3000;root.hp=3000;root.maxHp=3000;root.chemicalPulseAt=this.t+1.5;
      g.chemicalRootId=root.id;g.chemicalPartnerId=root.id;g.chemicalPartner=true;g.chemicalHp=3000;g.chemicalMaxHp=3000;g.hp=3000;g.maxHp=3000;g.atk=999;
      this.pushEffect({kind:'chemicalCombo',x:root.x,y:root.y,life:.9,max:.9});this.audio.sfx('boom');
    }
  }
  frame(now){
    if(this.destroyed)return;
    const dt=Math.min(.05,Math.max(0,(now-this.last)/1000));
    this.last=now;
    try{
      if(this.running&&!this.paused){this.t+=dt;if(!(this.bossSplash&&this.bossSplash.until>this.t))this.update(dt);else this.updateEffects(dt*.55);}
      if(this.running)this.draw();
    }catch(err){
      console.error('Game frame recovered:',err);
      this.recoverFromFrameError();
    }
    if(this.running&&!this.destroyed)this.raf=requestAnimationFrame(this.frameBound);
  }
  recoverFromFrameError(){
    this.pendingSpawns=this.pendingSpawns.filter(s=>s&&typeof s.enemy==='string'&&Number.isFinite(s.due));
    this.projectiles=this.projectiles.filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.life));
    this.effects=this.effects.filter(f=>f&&Number.isFinite(f.life)&&f.life>0).slice(-this.maxEffects);
    this.texts=this.texts.filter(t=>t&&Number.isFinite(t.life)&&t.life>0).slice(-this.maxTexts);
    this.enemiesLive=this.enemiesLive.filter(e=>e&&!e.dead&&Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.hp));
    this.guys=this.guys.filter(g=>g&&!g.dead&&Number.isFinite(g.x)&&Number.isFinite(g.y)&&Number.isFinite(g.hp));
  }
  pushEffect(fx){
    if(this.effects.length>=this.maxEffects)this.effects.splice(0,Math.max(1,Math.floor(this.maxEffects*.2)));
    this.effects.push(fx);
  }
  pushText(tx){
    if(this.texts.length>=this.maxTexts)this.texts.splice(0,Math.max(1,Math.floor(this.maxTexts*.2)));
    this.texts.push(tx);
  }
  update(dt){
    try{this.updateHazards(dt);this.updateSpawns();this.updatePendingSpawns();}catch(err){this.pendingSpawns=[];this.waveIndex=Math.max(this.waveIndex,0);this.reportError('waves',err);}
    try{this.updateGuys(dt);}catch(err){this.guys=this.guys.filter(g=>g&&!g.dead&&Number.isFinite(g.x)&&Number.isFinite(g.y)&&Number.isFinite(g.hp));this.reportError('guys',err);}
    try{this.updateEnemies(dt);}catch(err){this.enemiesLive=this.enemiesLive.filter(e=>e&&!e.dead&&Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.hp));this.reportError('enemies',err);}
    try{this.updateProjectiles(dt);}catch(err){this.projectiles=[];this.reportError('projectiles',err);}
    try{this.updateEffects(dt);}catch(err){this.effects=[];this.texts=[];this.reportError('effects',err);}
    this.cleanup();
    if(this.shouldWin())this.end(true);
    if(this.running&&this.enemiesLive.some(e=>e.x<45&&!e.charmed))this.end(false);
  }
  reportError(section,err){const n=performance.now();if(n-this.lastErrorLog>2000){this.lastErrorLog=n;console.error('Game '+section+' error recovered:',err);}}
  updateHazards(dt){
    if(!this.level.hazard||this.t<this.hazardAt)return;
    const h=this.level.hazard;
    if(h==='roots'||h==='inferno'){
      const empties=[];for(let r=0;r<this.lanes;r++)for(let c=0;c<this.cols;c++)if(!this.cells[r][c]&&!this.graves[r][c]&&this.blockedUntil[r][c]<=this.t)empties.push([r,c]);
      if(empties.length){const [r,c]=empties[Math.floor(Math.random()*empties.length)];this.blockedUntil[r][c]=this.t+(h==='roots'?4.5:5);this.pushEffect({kind:'hazard',x:159+c*112,y:205+r*100,life:1,max:1,mode:h});}
    }else if(h==='neonPulse'){
      this.hazardFlashUntil=this.t+4.2;
      for(const e of this.enemiesLive)if(!e.dead)e.boost=Math.max(e.boost||1,1.42);
      const free=[];for(let r=0;r<this.lanes;r++)for(let c=0;c<this.cols;c++)if(!this.cells[r][c]&&!this.graves[r][c]&&this.blockedUntil[r][c]<=this.t)free.push([r,c]);
      for(let i=0;i<Math.min(2,free.length);i++){const [r,c]=free.splice(Math.floor(Math.random()*free.length),1)[0];this.blockedUntil[r][c]=this.t+4.4;this.pushEffect({kind:'hazard',x:159+c*112,y:205+r*100,life:1.2,max:1.2,mode:'neon'});}
      this.pushText({x:640,y:135,text:'⚡ НЕОНОВЫЙ СБОЙ: ПИК СКОРОСТИ',life:1.6,max:1.6});
    }else if(h==='mirrorShift'){
      const movers=this.enemiesLive.filter(e=>!e.dead&&!e.boss).sort(()=>Math.random()-.5).slice(0,Math.min(2,Math.ceil(this.enemiesLive.length*.25)));
      for(const e of movers){e.row=Math.floor(Math.random()*this.lanes);e.y=205+e.row*100;}
      this.pushText({x:640,y:135,text:'🪞 ЗЕРКАЛЬНЫЙ СДВИГ',life:1.4,max:1.4});
    }else if(h==='stadiumRush'){
      const row=Math.floor(Math.random()*this.lanes);for(const e of this.enemiesLive)if(!e.dead&&e.row===row)e.boost=Math.max(e.boost||1,1.5);
      this.hazardFlashUntil=this.t+4.5;
      const cols=[Math.floor(Math.random()*this.cols),Math.floor(Math.random()*this.cols)];
      for(const c of [...new Set(cols)])if(!this.cells[row][c]&&!this.graves[row][c]){this.blockedUntil[row][c]=this.t+5.2;this.pushEffect({kind:'hazard',x:159+c*112,y:205+row*100,life:1.25,max:1.25,mode:'stadium'});}
      const nextRow=(row+1+Math.floor(Math.random()*2))%this.lanes;for(const e of this.enemiesLive)if(!e.dead&&e.row===nextRow)e.boost=Math.max(e.boost||1,1.25);
      this.pushText({x:640,y:135,text:'⚽ РЫВОК! ДВА МЯЧА ЗАКРЫВАЮТ ПОЛЕ',life:1.6,max:1.6});
    }else if(h==='orbitShift'){
      const foes=this.enemiesLive.filter(e=>!e.dead&&!e.boss).sort(()=>Math.random()-.5).slice(0,Math.min(2,this.enemiesLive.length));
      for(const e of foes){e.row=Math.floor(Math.random()*this.lanes);e.y=205+e.row*100;this.pushEffect({kind:'portalPlant',x:e.x,y:e.y,life:.4,max:.4});}
    }else if(h==='skullShuffle'){
      const pool=this.guys.filter(g=>!g.dead&&!g.temp);
      if(pool.length>=2&&Math.random()<.55){const a=pool[Math.floor(Math.random()*pool.length)],b=pool.find(x=>x!==a);if(a&&b){const ar=a.row,ac=a.col,ax=a.x,ay=a.y;a.row=b.row;a.col=b.col;a.x=b.x;a.y=b.y;b.row=ar;b.col=ac;b.x=ax;b.y=ay;this.cells[a.row][a.col]=a;this.cells[b.row][b.col]=b;this.pushEffect({kind:'recordReplay',x:640,y:405,life:.65,max:.65});}}
    }else if(h==='discoRave'){
      this.discoRaveUntil=this.t+10;for(const e of this.enemiesLive)if(!e.dead&&!e.boss)e.boost=Math.max(e.boost||1,1.28+Math.max(0,this.level.world-6)*.02);this.pushEffect({kind:'rave',x:640,y:360,life:1.2,max:1.2});this.pushText({x:640,y:135,text:'🪩 РЕЙВ! ВСЯ СТАЯ УСИЛЕНА',life:1.5,max:1.5});
    }else if(h==='blockCollapse'){
      const c=Math.floor(Math.random()*this.cols),r=Math.floor(Math.random()*this.lanes);this.blockedUntil[r][c]=this.t+4.5;this.pushEffect({kind:'hazard',x:159+c*112,y:205+r*100,life:.9,max:.9,mode:'neon'});
    }else if(h==='customsCheck'){
      const eligible=this.enemiesLive.filter(e=>!e.dead&&!e.boss);const e=eligible[Math.floor(Math.random()*Math.max(1,eligible.length))];if(e){e.slowUntil=this.t+3.5;e.customs=true;this.pushEffect({kind:'stunPulse',x:e.x,y:e.y,life:.35,max:.35});}
    }else if(h==='meatGrowth'){
      const free=[];for(let r=0;r<this.lanes;r++)for(let c=0;c<this.cols;c++)if(!this.cells[r][c]&&!this.graves[r][c]&&this.blockedUntil[r][c]<=this.t)free.push([r,c]);
      if(free.length){const [r,c]=free[Math.floor(Math.random()*free.length)];this.blockedUntil[r][c]=this.t+5;this.pushEffect({kind:'acid',x:159+c*112,y:205+r*100,life:.8,max:.8});}
    }else if(h==='darkMagic'){
      const r=Math.floor(Math.random()*this.lanes);for(const g of this.guys)if(!g.dead&&g.row===r&&!g.invulnerable)g.hp-=30;this.pushEffect({kind:'bossQuake',x:640,y:205+r*100,life:.7,max:.7,row:r});
    }else if(h==='elementCycle'){
      const phase=Math.floor(this.t/8)%3;for(const e of this.enemiesLive)if(!e.dead){if(phase===0)e.boost=Math.max(e.boost||1,1.18);else if(phase===1)e.shield=Math.max(e.shield||0,30);else e.slowUntil=this.t+2.5;}this.pushEffect({kind:'elementCycle',x:640,y:360,life:.8,max:.8,phase});
    }else if(h==='scientificReveal'){
      for(const e of this.enemiesLive)if(!e.dead&&!e.boss&&e.x<161+4*112)e.revealed=true;
    }else if(h==='realityFracture'){
      const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols);this.blockedUntil[r][c]=this.t+3.2;for(const e of this.enemiesLive)if(!e.dead&&!e.boss&&e.row===r)e.boost=Math.max(e.boost||1,1.3);this.pushEffect({kind:'realityFracture',x:159+c*112,y:205+r*100,life:.9,max:.9});
    }
    this.hazardAt=this.t+(h==='inferno'?9:h==='mirrorShift'?11:h==='neonPulse'?12:10);
  }
  getAvailableRegularPool(){
    let pool=Array.isArray(this.level.availableEnemies)?this.level.availableEnemies.filter(Boolean):['boar'];
    if(this.level.endless){
      if(this.endlessWave>=250){
        const robots=this.enemies.filter(e=>e.robot).map(e=>e.id); const potato=this.enemies.filter(e=>e.potatoOnly).map(e=>e.id);
        const cycle=Math.floor((this.endlessWave-250)/25)%4;
        if(cycle===0)pool=[...new Set([...pool,...robots])];
        if(cycle===1)pool=[...new Set([...pool,...potato])];
        if(cycle>=2)pool=[...new Set([...pool,...robots,...potato])];
      }
      if(this.endlessWave>=250 && this.endlessWave%25>=20){
        pool=pool.filter(id=>this.enemies.find(e=>e.id===id)?.robot || this.enemies.find(e=>e.id===id)?.potatoOnly || id==='saefag' || id==='boarfast');
        if(!pool.length)pool=['boar'];
      }
    }
    if(!pool.length)pool=['boar'];
    const duration=this.level.endless?900:Math.max(1,Number(this.level.durationTargetSec)||240);
    const progress=this.level.endless?clamp(this.t/900,0,1):clamp(this.t/duration,0,1);
    const maxCount=Math.max(2,Math.min(pool.length,2+Math.floor(progress*Math.max(0,pool.length-2))));
    let candidates=pool.slice(0,maxCount);
    if(this.t<30)candidates=candidates.slice(0,Math.min(2,candidates.length));
    else if(this.t<60)candidates=candidates.slice(0,Math.min(3,candidates.length));
    return candidates.length?candidates:['boar'];
  }
  queueSpawnBatch(count, at, multiplier=1, difficulty=1){
    let n=Math.max(0,Math.round(Number(count)||0));
    if(!this.level.endless && Number(this.level.world)===0 && n>0) n=Math.max(1,Math.round(n*.96));
    const firstAt=Number(at);
    if(!Number.isFinite(firstAt)||n<=0)return 0;
    const mult=Math.max(1,Number(multiplier)||1);
    const diff=Math.max(1,Number(difficulty)||1);
    const pool=this.getAvailableRegularPool();
    if(!pool.length)return 0;
    const spacing=mult>=6?0.42:mult>=4?0.58:0.78;
    for(let i=0;i<n;i++){
      const enemy=pool[(this.regularSpawnCount+i+Math.floor(firstAt*10))%pool.length]||pool[0];
      const due=firstAt+i*spacing+((i%2)*0.08);
      this.pendingSpawns.push({enemy,due,difficulty:diff});
    }
    return n;
  }
  updateSpawns(){
    // Endless is deliberately isolated from campaign wave[] configuration.
    // It owns its own regular flow, surge cadence and 75-wave deck checkpoints.
    if(this.level.endless){
      while(this.t>=this.nextRegularSpawnAt && this.nextRegularSpawnAt<1000000000){
        const elapsed=this.t;
        let count;
        if(elapsed<18) count=1+Math.floor(Math.random()*2);                 // 1–2 at the very start
        else if(elapsed<45) count=2+Math.floor(Math.random()*2);            // 2–3 early
        else count=3+Math.floor(Math.random()*3);                           // 3–5 normal flow
        const difficulty=1+Math.min(0.95,Math.max(0,this.endlessWave-1)*0.0028);
        this.queueSpawnBatch(count,this.nextRegularSpawnAt,1,difficulty);
        this.regularSpawnCount++;
        this.nextRegularSpawnAt+=6;
      }

      while(this.t>=this.nextEndlessWaveAt){
        this.endlessWave++;
        const w=this.endlessWave;
        const difficulty=1+Math.min(1.35,Math.max(0,w-1)*0.0048);
        this.waveIndex=w;

        // Every sixth checkpoint is a real pressure surge layered on top of the regular flow.
        if(w%6===0){
          const extra=5+Math.min(10,Math.floor(w/25));
          this.queueSpawnBatch(extra,this.t+.15,1.8,difficulty);
          this.waveBanner={title:`НАТИСК ${w}`,sub:`+${extra} боровых · усиленный поток`,life:2.5,max:2.5};
          this.pushText({x:640,y:115,text:`⚠ НАТИСК ${w}!`,life:1.8,max:1.8});
          this.pushEffect({kind:'waveSurge',x:640,y:360,life:.9,max:.9});
        }

        // Every 75 waves, pause the flow only long enough to let the player choose a new deck.
        if(w>=75 && w%75===0){
          this.endlessDeckSwapReady=true;
          this.pushText({x:640,y:150,text:'🧩 МОЖНО СМЕНИТЬ КОЛОДУ',life:2.4,max:2.4});
        }

        this.nextEndlessWaveAt+=30;
      }
      return;
    }

    const waves=this.level.waves||[];
    const duration=Math.max(1,Number(this.level.durationTargetSec)||240);
    if(!this.level.boss || !this.bossSpawned){
      while(this.t>=this.nextRegularSpawnAt && this.nextRegularSpawnAt<duration){
        const progress=clamp(this.t/duration,0,1);
        const early=this.t<18?1:this.t<30?1:0;
        const floorCount=early||Math.min(5,2+Math.floor(progress*2));
        const ceiling=Math.min(5,floorCount+2);
        const count=floorCount+Math.floor(Math.random()*(ceiling-floorCount+1));
        this.queueSpawnBatch(count,this.nextRegularSpawnAt,1,this.campaignDifficulty);
        this.regularSpawnCount++;
        this.nextRegularSpawnAt+=6;
      }
    }
    while(this.waveIndex<waves.length&&this.t>=waves[this.waveIndex].at){
      const w=waves[this.waveIndex]||{};
      const progress=clamp(this.t/duration,0,1);
      const baseCount=Math.min(8,3+Math.floor(progress*2)+Math.floor(Math.random()*3));
      let total=0;
      if(w.kind==='surge'){
        if(Array.isArray(w.parts)&&w.parts.length){
          const first=this.queueSpawnBatch(baseCount,w.at,Number(w.parts[0])||1,(w.difficulty||1)*this.campaignDifficulty);
          const secondMult=Number(w.parts[1]||0);
          if(secondMult>0)this.pendingSpawns.push({due:w.at+6,__surgeMarker:true,enemy:null,multiplier:secondMult,baseCount,difficulty:(w.difficulty||1)*this.campaignDifficulty});
          total=first+(secondMult?Math.round(baseCount*secondMult*2/3):0);
        }else total=this.queueSpawnBatch(baseCount,w.at,Number(w.multiplier)||1,(w.difficulty||1)*this.campaignDifficulty);
      }else{
        for(const ent of w.entries||[]){const n=Number(ent.count)||0;total+=this.queueSpawnBatch(n,w.at+Number(ent.startOffset||0),1,(w.difficulty||1)*this.campaignDifficulty);}
      }
      if(w.warning){
        const title=w.label==='2 / 2'?'ВТОРАЯ БОЛЬШАЯ ВОЛНА':'БОЛЬШАЯ ВОЛНА';
        const sub=w.parts?`${Math.round(total)} боровых · усиление потока${w.parts.length>1?' • вторая часть через 6 сек.':''}`:`${Math.round(total)} боровых`;
        this.waveBanner={title,sub,life:3.1,max:3.1};
        this.pushText({x:640,y:115,text:'⚠ '+title+'!',life:2.4,max:2.4});
      }
      this.waveIndex++;
    }
    const markers=this.pendingSpawns.filter(x=>x&&x.__surgeMarker&&x.due<=this.t);
    if(markers.length){
      this.pendingSpawns=this.pendingSpawns.filter(x=>!(x&&x.__surgeMarker&&x.due<=this.t));
      for(const m of markers)this.queueSpawnBatch(m.baseCount,m.due,Number(m.multiplier)||1,m.difficulty||1);
    }
    if(this.waveIndex===waves.length&&!this.bossSpawned&&(this.level.boss||this.level.miniBoss||this.level.eventBoss)&&this.enemiesLive.filter(e=>e.boss).length===0){if(this.level.boss||this.level.miniBoss)this.spawnBoss();else if(this.level.eventBoss&&this.level.eventBoss==='disco_ball_event'){this.discoRaveUntil=this.t+18;this.pushText({x:640,y:110,text:'🪩 ШАР ДИСКОТЕКИ ЗАПУЩЕН!',life:2.2,max:2.2});this.pushEffect({kind:'rave',x:640,y:360,life:1.6,max:1.6});}this.bossSpawned=true;}
  }
  updatePendingSpawns(){if(!this.pendingSpawns.length)return;if(this.pendingSpawns.length>240)this.pendingSpawns.splice(0,this.pendingSpawns.length-240);const due=this.pendingSpawns.filter(x=>x&&!x.__surgeMarker&&x.due<=this.t);if(due.length){this.pendingSpawns=this.pendingSpawns.filter(x=>!(x&&!x.__surgeMarker&&x.due<=this.t));for(const s of due)this.spawnEnemy(s.enemy,Math.floor(Math.random()*this.lanes),s.difficulty||1);}}
  spawnEnemy(id,row,difficulty=1){const d=this.enemies.find(x=>x.id===id)||this.enemies[0];const safeId=d?.id||id;const diff=Math.max(1,Number(difficulty)||1);const hpScale=1+Math.min(0.42,Math.max(0,diff-1)*0.92);const dmgScale=1+Math.min(0.26,Math.max(0,diff-1)*0.58);const speedScale=1+Math.min(0.16,Math.max(0,diff-1)*0.34);const e={id:uid(),type:safeId,row:clamp(row,0,this.lanes-1),x:1195,y:205+clamp(row,0,this.lanes-1)*100,hp:Math.round(d.health*hpScale),maxHp:Math.round(d.health*hpScale),baseSpeed:d.speed*speedScale,damage:Math.round(d.damage*dmgScale),atk:0,shield:d.balloon?55:0,dead:false,boost:1,burnUntil:0,slowUntil:0,explodeAt:d.explode?this.t+8:Infinity,flying:!!d.flying};this.enemiesLive.push(e);if(d.chaos&&Math.random()<.16){e.row=Math.floor(Math.random()*this.lanes);e.y=205+e.row*100;}this.audio.sfx(`enemy_${id}`);this.pushEffect({kind:'spawnEnemy',x:e.x,y:e.y,life:.28,max:.28});}
  spawnBoss(){
    const bossId=this.level.boss||this.level.miniBoss;
    if(!bossId)return;
    const d=this.bosses.find(x=>x.id===bossId)||this.bosses[this.level.world];
    if(!d)return;
    const hs=Number(d.difficultyScale||1),ds=Number(d.damageScale||1),ss=Number(d.speedScale||1);
    const hp=Math.round(d.health*hs);
    if(d.id==='cube_c137')this.captureC137StartState();
    const e={id:uid(),type:d.id,row:2,x:1160,y:405,hp,maxHp:hp,baseSpeed:d.speed*ss,damage:Math.round(d.damage*ds),atk:0,boss:true,bossDef:d,phase:1,abilityAt:this.t+6,dead:false,charge:0,phaseBuff:1,glebReflectCheckAt:this.t+2,glebReflectUntil:0,glebSwapAt:this.t+8,forestRootsAt:this.t+10,forestRushAt:this.t+15,forestQuakeAt:this.t+18,glebEchoAt:this.t+12,saeOffsideAt:this.t+10,saeCurveAt:this.t+14,saeKickAt:this.t+18,luciPortalAt:this.t+11,luciRainAt:this.t+15,luciSealAt:this.t+20,newBossAt:this.t+5,phaseAbilityAt:this.t+4,acidMoveAt:this.t+6,robertFractureAt:this.t+9,funAttackAt:this.t+8.5,funAttack2At:this.t+14.5};
    if(d.id==='disco_ball_event'){
      e.discoSpotlightAt=this.t+4.8;
      e.discoHuntersAt=this.t+11.5;
      e.discoSoundAt=this.t+16.5;
      e.discoBassAt=this.t+22;
      e.discoStrobeAt=this.t+34;
      e.discoFinalAt=this.t+48;
      e.discoBoarSpawnAt=this.t+5;
      e.discoLineCooldown=Array(this.lanes).fill(0);
      e.discoHunterSerial=0;
      e.discoSmallBalls=[];
      e.discoFinalDone=false;
      e.hitRadius=Number(d.hitboxRadius)||112;
    }
    if(d.id==='verity'){
      e.veritySpawnAt=this.t+5;e.verityStringsAt=this.t+11;e.verityAdAt=this.t+17;e.verityGlitchAt=this.t+22;e.veritySpawnCount=0;e.verityHatUntil=0;e.verityStringUntil=0;e.verityStringTargets=[];
    }
    if(d.id==='pacman_os'){
      e.pacmanFreeAt=this.t+2.5;e.pacmanBreathAt=this.t+7;e.pacmanCopyAt=this.t+11;e.pacmanMazeAt=this.t+16;e.pacmanGhostDefense=[0,0,0,0];
    }
    if(d.id==='hercules_beetle'){e.herculesJawAt=this.t+7;e.herculesThrowAt=this.t+13;e.herculesAcidWaveAt=this.t+19;}
    if(d.id==='controlled_dragon'){e.dragonMeteorAt=this.t+9;e.dragonPortalAt=this.t+15;e.dragonDiveAt=this.t+23;}
    if(d.id==='dottore'){e.dottoreRiftAt=this.t+9;e.dottoreShieldAt=this.t+18;e.dottoreCutAt=this.t+13;e.dottoreShieldUsed=[false,false,false,false];e.dottoreCloneAt=this.t+24;}
    if(d.id==='scientific_ant'){e.antScanAt=this.t+8;e.antMutationAt=this.t+15;e.antSwarmAt=this.t+23;}
    if(d.id==='robert_great'){e.robertSideAt=this.t+16;e.robertRewindAt=this.t+20;e.robertEpicAt=this.t+28;e.robertDestructiveFireAt=this.t+8;e.robertFrostAt=this.t+15;e.robertElectroAt=this.t+24;e.robertCollisionAt=this.t+31;e.robertShadowsAt=this.t+40;e.robertAuthorityAt=this.t+50;e.robertRewindHistory=[];e.robertSideViewUntil=0;e.robertCameraX=0;e.robertCameraRow=Math.floor(this.lanes/2);}
    if(d.id==='garden_dreams'){e.newBossAt=this.t+6.5;e.gardenPulseAt=this.t+4.5;e.gardenSummonAt=this.t+12;e.gardenFinalAt=this.t+18;}
    if(d.id==='cube_c137'){
      // Тессеракт: ровно один раз в каждой фазе.
      e.c137TesseractAt=this.t+11.5;
      e.c137TesseractUsed=[false,false,false,false];
      e.c137CaptureAt=this.t+18.5;
      e.c137LaserAt=this.t+23;
      e.c137RainAt=this.t+7.5;
      e.c137PrismAt=this.t+32;
      e.c137LaserReadyByRow=Array(this.lanes).fill(this.t);
      e.c137CaptureCycles=0;
      e.c137ExtraBurstAt=this.t+38;
    }
    this.enemiesLive.push(e);
    this.bossSplash={until:this.t+2.8,start:this.t,bossId:d.id};
    this.pushText({x:640,y:85,text:`БОСС: ${d.name}`,life:2.8,max:2.8});
    this.audio.sfx('boss');
    this.pushEffect({kind:'bossEnter',x:e.x,y:e.y,life:2.0,max:2.0});
  }
  captureC137StartState(){
    const timeFields=new Set(['burnUntil','poisonUntil','hiddenUntil','tempBuffUntil','stunCooldownAt','specialAt','charmUntil']);
    const guys=[];
    for(const g of this.guys){
      if(!g||g.dead)continue;
      try{
        const state=JSON.parse(JSON.stringify(g));
        const remaining={};
        for(const key of timeFields){
          const value=Number(g[key]);
          if(Number.isFinite(value)){
            remaining[key]=value>this.t?Math.max(0,value-this.t):0;
            delete state[key];
          }
        }
        if(Number.isFinite(g.life)){
          state.lifeRemaining=Math.max(0,g.life);
          delete state.life;
        }
        guys.push({oldId:g.id,state,remaining});
      }catch{}
    }
    this.c137StartSnapshot={capturedAt:this.t,guys};
  }
  restoreC137StartState(e){
    const phase=clamp(Number(e?.phase)||1,1,4);
    if(e?.c137TesseractUsed?.[phase-1])return false;
    const snap=this.c137StartSnapshot;
    if(!snap||!Array.isArray(snap.guys))return;
    for(const g of this.guys)g.dead=true;
    this.guys=[];
    this.cells=Array.from({length:this.lanes},()=>Array(this.cols).fill(null));
    this.enemiesLive=this.enemiesLive.filter(x=>!x.capturedGuy);
    this.projectiles=[];
    this.effects=[];
    this.texts=[];
    const idMap=new Map(),restored=[];
    for(const item of snap.guys){
      const g=JSON.parse(JSON.stringify(item.state||{}));
      const oldId=item.oldId||g.id;
      g.id=uid();g.dead=false;
      g.row=clamp(Number(g.row)||0,0,this.lanes-1);
      g.col=clamp(Number(g.col)||0,0,this.cols-1);
      g.x=Number.isFinite(Number(g.x))?Number(g.x):161+g.col*112;
      g.y=Number.isFinite(Number(g.y))?Number(g.y):205+g.row*100;
      const remaining=item.remaining||{};
      for(const [key,rem] of Object.entries(remaining))g[key]=this.t+Math.max(0,Number(rem)||0);
      if(g.lifeRemaining!==undefined){g.life=Math.max(0,Number(g.lifeRemaining)||0);delete g.lifeRemaining;}
      idMap.set(oldId,g.id);restored.push(g);
    }
    for(const g of restored){
      if(g.anchorId)g.anchorId=idMap.get(g.anchorId)||null;
      this.guys.push(g);
      if(!g.anchorId&&!this.cells[g.row][g.col])this.cells[g.row][g.col]=g;
    }
    for(const g of this.guys)if(g.anchorId){const anchor=this.guys.find(x=>x.id===g.anchorId&&!x.dead);if(anchor){g.row=anchor.row;g.col=anchor.col;g.x=anchor.x;g.y=anchor.y;}}
    this.targetingGuy=null;
    this.pushText({x:640,y:118,text:'⌛ ТЕССЕРАКТ: ОТКАТ К НАЧАЛУ БОЯ!',life:2,max:2});
    this.pushEffect({kind:'bossFun',variant:'c137Tesseract',x:640,y:390,life:1.9,max:1.9});
    for(const g of this.guys.slice(0,80))this.pushEffect({kind:'bossFun',variant:'c137Rewind',x:g.x,y:g.y,life:.65,max:.65});
    this.audio.sfx('boom');
    if(e){
      e.c137TesseractUsed=e.c137TesseractUsed||[false,false,false,false];
      e.c137TesseractUsed[phase-1]=true;
      e.c137TesseractAt=Infinity;
    }
    return true;
  }
  c137ChooseRows(count,avoidCooldown=false,e=null){
    const rows=[];
    for(let r=0;r<this.lanes;r++){
      if(avoidCooldown&&e&&Array.isArray(e.c137LaserReadyByRow)&&this.t<Number(e.c137LaserReadyByRow[r]||0))continue;
      if(this.cells[r]?.some(g=>g&&!g.dead))rows.push(r);
    }
    rows.sort(()=>Math.random()-.5);
    return rows.slice(0,Math.min(count,rows.length));
  }
  isC137ProtectedGuy(g){
    if(!g||g.dead)return false;
    const d=this.characters.find(x=>x.id===g.char);
    return !!d&&['tank','premium_tank','premium_absorb'].includes(d.type);
  }
  c137CaptureAttack(e){
    const count=e.phase>=3?3:2,rows=this.c137ChooseRows(count,false,e),points=[];
    for(const r of rows){
      const target=this.guys.filter(g=>!g.dead&&!g.temp&&!g.anchorId&&!this.isC137ProtectedGuy(g)&&this.cells[r]?.[g.col]===g).sort((a,b)=>b.x-a.x)[0];
      if(!target)continue;
      for(const o of this.guys.filter(x=>!x.dead&&x.anchorId===target.id))o.dead=true;
      if(this.cells[r]?.[target.col]===target)this.cells[r][target.col]=null;
      const sourceDef=this.characters.find(x=>x.id===target.char)||{};
      const eatDamage=Math.max(12,Math.round((Number(sourceDef.damage)||18)*0.75));
      const captured={id:uid(),type:'capturedGuy',capturedGuy:true,sourceChar:target.char,row:r,col:target.col,x:target.x,y:target.y,hp:Math.max(1,Number(target.hp)||1),maxHp:Math.max(1,Number(target.maxHp)||1),baseSpeed:20,damage:0,atk:0,boost:1,dead:false,invulnerable:false,stunUntil:0,bossId:e.id,capturedAt:this.t,originCol:target.col,eatTargetId:null,eatDamage:eatDamage,eatCooldownAt:0};
      target.dead=true;
      this.guys=this.guys.filter(g=>g!==target);
      this.enemiesLive.push(captured);
      points.push({x:captured.x,y:captured.y,row:r,targetId:captured.id});
    }
    if(points.length){
      e.c137CaptureCycles=(e.c137CaptureCycles||0)+1;
      this.pushEffect({kind:'bossFun',variant:'c137Capture',points,life:1.5,max:1.5,bossX:e.x,bossY:e.y});
      this.pushText({x:640,y:116,text:`⛓ КУБИК ЗАХВАТИЛ ${points.length} РЕБЯТ!`,life:1.35,max:1.35});
      this.audio.sfx('boss');
    }
  }
  c137LaserAttack(e){
    const rows=this.c137ChooseRows(1,true,e);if(!rows.length)return false;
    const r=rows[0],ready=e.c137LaserReadyByRow||[];e.c137LaserReadyByRow=ready;ready[r]=this.t+40;
    for(let c=0;c<this.cols;c++){
      const g=this.cells[r]?.[c];
      if(g&&!g.dead){this.damageGuy(g,40);if(g.hp<=0){g.dead=true;this.cells[r][c]=null;}}
    }
    this.pushEffect({kind:'bossFun',variant:'c137Laser',x1:110,x2:1190,row:r,life:1.35,max:1.35});
    const moves=this.c137ShuffleRow(r);
    this.pushEffect({kind:'bossFun',variant:'c137Shuffle',row:r,moves,life:1.4,max:1.4});
    this.pushText({x:640,y:116,text:`⚡ ЛУЧ ИЗМЕРЕНИЯ · ЛИНИЯ ${r+1} · 40 УРОНА`,life:1.35,max:1.35});
    this.audio.sfx('boom');return true;
  }
  c137ShuffleRow(row){
    const anchors=[];
    for(let c=0;c<this.cols;c++){const g=this.cells[row]?.[c];if(g&&!g.dead)anchors.push({g,fromX:g.x,fromY:g.y,fromCol:c});}
    if(anchors.length<2)return [];
    const newCols=anchors.map(x=>x.fromCol).sort(()=>Math.random()-.5);
    this.cells[row].fill(null);const moves=[];
    for(let i=0;i<anchors.length;i++){
      const {g,fromX,fromY}=anchors[i],col=newCols[i];g.col=col;g.row=row;g.x=161+col*112;g.y=205+row*100;this.cells[row][col]=g;
      for(const child of this.guys.filter(o=>!o.dead&&o.anchorId===g.id)){child.row=row;child.col=col;child.x=g.x;child.y=g.y;}
      moves.push({fromX,fromY,toX:g.x,toY:g.y,char:g.char});
    }
    return moves;
  }
  c137CubeRain(e){
    const pts=[];
    for(let i=0;i<Math.min(5,2+e.phase);i++){const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols);pts.push({x:159+c*112,y:205+r*100,row:r,col:c});this.blockedUntil[r][c]=Math.max(this.blockedUntil[r][c],this.t+3.3+e.phase*.15);const g=this.cells[r]?.[c];if(g&&!g.dead)this.damageGuy(g,28+e.phase*7);}
    this.pushEffect({kind:'bossFun',variant:'cubeRain',points:pts,life:1.35,max:1.35});
  }
  c137PrismAttack(e){
    const rows=[...Array(this.lanes).keys()].sort(()=>Math.random()-.5).slice(0,Math.min(3,this.lanes)),points=[];
    for(const r of rows){const g=this.guys.filter(x=>!x.dead&&!x.temp&&!x.anchorId&&x.row===r).sort((a,b)=>b.x-a.x)[0];if(g){this.damageGuy(g,48+e.phase*7);points.push({x:g.x,y:g.y,row:r});}}
    this.pushEffect({kind:'bossFun',variant:'c137Prism',points,life:1.25,max:1.25});
    this.pushText({x:640,y:116,text:'🔷 ПРИЗМЕННАЯ ВОЛНА!',life:1.25,max:1.25});this.audio.sfx('boom');
  }
  isElectricGuy(g){return !!g&&!g.dead&&['freidhor','syrnik','esp32','zhimasik','freidjor'].includes(g.char);}
  isColdGuy(g){return !!g&&!g.dead&&['ice_lulya','hiyoriyo','snedzhik'].includes(g.char);}
  isPotatoGuy(g){return !!g&&!g.dead&&['dimasik','zhimasik','sukhar','skubzik','hellhammer','brotacho','igorround','mne_normal'].includes(g.char);}
  getChemicalRoot(g){if(!g)return null;return g.chemicalRootId?this.guys.find(x=>x.id===g.chemicalRootId&&!x.dead)||g:g;}
  applyFreidjorStarBoost(attacker){
    if(!attacker||attacker.char!=='freidjor')return;
    attacker.mityaStormBoostNext=true;
    this.pushEffect({kind:'mityaFreidjorStar',x:attacker.x,y:attacker.y,life:.9,max:.9});
  }
  resolveMityaReaction(owner,meta={}){
    if(meta.mityaResolved)return meta;
    const attacker=owner||this.currentAttacker;meta.mityaResolved=true;
    if(!this.isElectricGuy(attacker))return meta;
    const mityas=this.guys.filter(m=>!m.dead&&m.char==='mitya_genshing'&&m.row===attacker.row&&m.col===attacker.col-1);if(!mityas.length)return meta;
    let best=null;
    for(const m of mityas){
      const cold=this.cells[m.row]?.[m.col-1];const continuous=this.isColdGuy(cold);
      m.mityaCharge=Math.min(100,(m.mityaCharge||0)+20);const star=m.mityaCharge>=100;if(star)m.mityaCharge=0;
      if(star){best={reaction:'star',multiplier:2,stunChance:.5};this.pushEffect({kind:'mityaStar',x:m.x,y:m.y,tx:attacker.x,ty:attacker.y,life:.85,max:.85});this.pushEffect({kind:'mityaChargePulse',x:m.x,y:m.y,charge:100,star:true,life:.5,max:.5});this.applyFreidjorStarBoost(attacker);}
      else if(continuous){best=best||{reaction:'continuous',multiplier:1.5,stunChance:0};this.pushEffect({kind:'mityaContinuous',x:m.x,y:m.y,tx:attacker.x,ty:attacker.y,life:.38,max:.38});}
      this.pushEffect({kind:'mityaChargePulse',x:m.x,y:m.y,charge:m.mityaCharge,life:.25,max:.25});
    }
    if(best){meta.mityaMultiplier=best.multiplier;meta.mityaStunChance=best.stunChance||0;meta.mityaReaction=best.reaction;}
    return meta;
  }

  updateGuys(dt){
    for(const g of this.guys){
      if(g.dead) continue;
      this.currentAttacker=g;
      if(g.temp&&g.char==='vietnamSoldier'){
        g.life-=dt;g.atk-=dt;if(g.life<=0){g.dead=true;continue;}
        if(g.atk<=0){const target=this.enemiesLive.filter(e=>!e.dead&&Math.abs(e.x-g.x)<620).sort((a,b)=>Number(b.boss)-Number(a.boss)||a.x-b.x)[0];if(target){this.hit(target,16,'normal');this.pushEffect({kind:'soldierShot',x:g.x,y:g.y,tx:target.x,ty:target.y,life:.18,max:.18});g.atk=1.0;}}
        continue;
      }
      if(g.hiddenUntil>this.t&&!g.temp) continue;
      if(g.robertFrostDetonateAt&&this.t>=g.robertFrostDetonateAt&&!g.robertFrostDetonated){g.robertFrostDetonated=true;const d0=this.characters.find(x=>x.id===g.char)||{};const boomDamage=g.robertFrostAbilityDamage||d0.damage||0,boomRadius=g.robertFrostRadius||d0.range||200;this.areaHit(g.x,g.y,boomDamage,boomRadius,'explosion',g,{skipMitya:true,skipKurona:true,skipBossId:'robert_great'});if(this.robertFrostUntil>this.t){const robert=this.enemiesLive.find(x=>x.boss&&x.bossDef?.id==='robert_great'&&!x.dead);if(robert)this.hit(robert,boomDamage,'explosion',true,g,{skipMitya:true,skipKurona:true});const damagedChemicalRoots=new Set();for(const other of this.guys){if(other.dead||other===g||other.invulnerable)continue;const root=other.chemicalRootId?this.getChemicalRoot(other):null;if(root){if(damagedChemicalRoots.has(root.id))continue;damagedChemicalRoots.add(root.id);this.damageGuy(root,boomDamage);root.hitFlashUntil=this.t+.18;}else{this.damageGuy(other,boomDamage);other.hitFlashUntil=this.t+.18;}}}g.dead=true;if(this.cells[g.row]?.[g.col]===g)this.cells[g.row][g.col]=null;this.pushEffect({kind:'bossFun',variant:'robertFrostExplosion',x:g.x,y:g.y,life:1,max:1});continue;}
      if(g.robertFrozenUntil>this.t&&!g.temp) continue;
      if(g.robertAuthorityUntil>this.t) continue;
      if(g.chemicalPartner)continue;
      if(g.chemicalRootId===g.id&&g.chemicalPartnerId&&this.t>=(g.chemicalPulseAt||0)){g.chemicalPulseAt=this.t+1.5;for(const e of this.enemiesLive){if(e.dead||e.boss)continue;if(Math.hypot(e.x-g.x,e.y-g.y)<=180+(Number(e.hitRadius)||0))this.hit(e,50,'potato',true,g,{skipMitya:true,skipKurona:true});}this.pushEffect({kind:'chemicalPulse',x:g.x,y:g.y,radius:180,life:.5,max:.5});}
      if(g.reviveAt&&this.t>=g.reviveAt){g.hiddenUntil=0;g.reviveAt=0;this.pushEffect({kind:'hologramReturn',x:g.x,y:g.y,life:.45,max:.45});}
      if(g.flaueryLeap){
        const L=g.flaueryLeap, span=Math.max(.001,L.endAt-L.startAt), u=clamp((this.t-L.startAt)/span,0,1);
        const forward=u<.5?u*2:2-u*2;
        g.x=L.fromX+(L.toX-L.fromX)*forward; g.y=L.baseY-Math.sin(Math.PI*u)*28;
        if(!L.hitDone && this.t>=L.hitAt){
          L.hitDone=true; const target=this.enemiesLive.find(e=>e.id===L.targetId&&!e.dead);
          if(target){this.hit(target,L.damage,'physical');g.flaueryStacks=Math.min(4,(g.flaueryStacks||0)+1);L.impactX=target.x;L.impactY=target.y;
            this.pushText({x:g.x,y:g.y-44,text:`ДЖАРОНА! · СТАК ${g.flaueryStacks}/4`,life:.7,max:.7});
            this.audio.sfx('flauery_hit');
            const voice=FLOWERY_HIT_VOICES[Math.floor(Math.random()*FLOWERY_HIT_VOICES.length)];
            this.audio.voice(voice);
            if(g.flaueryStacks>=4){this.areaHit(target.x,target.y,L.damage*2.3,150,'normal');g.flaueryStacks=0;this.pushEffect({kind:'bossFun',variant:'flaueryBurst',x:target.x,y:target.y,life:.8,max:.8});this.audio.sfx('flauery_burst');
              this.audio.voice(FLOWERY_BURST_VOICE);
            }
          }
        }
        if(this.t>=L.endAt){g.x=L.fromX;g.y=L.baseY;g.flaueryLeap=null;g.atk=this.stat('flauery','attackSpeed',1.65);}
        continue;
      }
      if(g.char==='mne_normal'){
        const anchor=this.guys.find(x=>x.id===g.anchorId&&!x.dead);
        if(!anchor){g.dead=true;continue;}
        g.x=anchor.x;g.y=anchor.y;g.hp=Math.min(g.maxHp,anchor.hp);
        if(g.atk<=0){
          const angle=Math.random()*Math.PI*2;
          const speed=42+Math.random()*16;
          const spawnX=120+Math.random()*1040,spawnY=170+Math.random()*500;
          this.projectiles.push({
            x:spawnX,y:spawnY,
            vx:Math.cos(angle),vy:Math.sin(angle),speed,damage:8,
            type:'granite',owner:g.id,life:5.5,hitIds:[],radius:28,
            age:0,turnRate:2.4+Math.random()*1.6,turnPhase:Math.random()*Math.PI*2
          });
          this.pushEffect({kind:'graniteShot',x:g.x,y:g.y,life:.42,max:.42});
          g.atk=5;
        }
        continue;
      }
      const d=this.characters.find(x=>x.id===g.char);
      if(!d){g.dead=true;continue;}
      // Диско-прожектор временно отключает работу ребятёнка на подсвеченной клетке.
      if(this.discoLitUntil?.[g.row]?.[g.col]>this.t){
        g.atk=Math.max(g.atk,0);
        continue;
      }
      let dmg=this.stat(g.char,'damage',d.damage)*(g.damageBuff||1);
      let abilityMult=this.stat(g.char,'abilityMultiplier',1);
      let atkSpeed=this.stat(g.char,'attackSpeed',d.attackSpeed);
      if(this.robertElectroUntil>this.t){dmg*=.58;atkSpeed*=1.65;if(!Number.isFinite(g.robertElectroTickAt)||this.t>=g.robertElectroTickAt){g.robertElectroTickAt=this.t+1;this.damageGuy(g,10);this.pushEffect({kind:'bossFun',variant:'robertElectroTick',x:g.x,y:g.y,life:.3,max:.3});}}
      g.atk-=dt;
      if(d.type==='true_descended'){
        if(g.atk<=0){
          const robert=this.enemiesLive.find(e=>!e.dead&&e.boss&&e.bossDef?.id==='robert_great');
          const target=robert||this.enemiesLive.filter(e=>!e.dead&&e.row===g.row&&e.x>g.x).sort((a,b)=>a.x-b.x)[0];
          if(target){
            this.hit(target,dmg,'normal',true,g,{skipMitya:true,skipKurona:true});
            this.pushEffect({kind:'trueDescendedStrike',x:g.x,y:g.y,tx:target.x,ty:target.y,life:.55,max:.55});
          }
          g.atk=atkSpeed;
        }
      }else if(d.type==='producer'){
        if(g.atk<=0){
          if(d.id==='dich'){this.pills+=50;this.coins+=5;this.pop(g.x,g.y-35,'+50 💊 +5 🪙');this.audio.sfx('coin');this.characterVfx(g,'dich');}
          else {this.pills+=25;this.pop(g.x,g.y-35,'+25 💊');this.audio.sfx('pill');this.characterVfx(g,'kovsh');}
          g.atk=atkSpeed;
        }
      }else if(d.type==='bank'){g.storedPills=Math.min(500,(g.storedPills||0)+dt*22);if(Math.floor(this.t*2)%2===0)this.pushEffect({kind:'bankGlow',x:g.x,y:g.y,life:.08,max:.08});}
      else if(d.type==='flauery'){
        if(g.atk<=0&&!g.flaueryLeap){const e=this.enemiesLive.filter(e=>!e.dead&&e.row===g.row&&e.x>g.x&&e.x-g.x<d.range).sort((a,b)=>a.x-b.x)[0];if(e){const toX=clamp(Math.min(e.x-42,g.x+170),g.x+48,1100);g.flaueryLeap={fromX:g.x,toX,baseY:g.y,startAt:this.t,hitAt:this.t+.16,endAt:this.t+.34,targetId:e.id,damage:dmg,hitDone:false};this.pushEffect({kind:'bossFun',variant:'flaueryKick',x:g.x,y:g.y,tx:toX,ty:g.y,life:.5,max:.5});g.atk=999;}}
      }
      else if(d.type==='poisoner'){
        if(g.atk<=0){const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols);this.marmeladPoisonCells.push({row:r,col:c,until:this.t+6.5,tickAt:this.t,damage:14+(this.save.plantLevels?.[g.char]||1)*1.1});this.pushEffect({kind:'bossFun',variant:'marmeladPoison',x:161+c*112,y:205+r*100,life:1,max:1});g.atk=atkSpeed;}}
      else if(d.type==='gaster'){
        if(g.atk<=0){const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols);const wave={id:uid(),gasterWave:true,row:r,x:161+c*112,y:205+r*100,speed:82,life:9,dead:false,hitIds:[]};this.enemiesLive.push(wave);g.atk=atkSpeed;this.pushEffect({kind:'bossFun',variant:'gasterWave',x:wave.x,y:wave.y,life:.65,max:.65});}}
      else if(d.type==='tviman'){
        if(g.tvCharging){if(this.t>=g.tvChargeAt){const e=this.enemiesLive.filter(x=>!x.dead&&x.row===g.row&&x.x>g.x).sort((a,b)=>a.x-b.x)[0];if(e)this.fireTiviMan(g,e);} }else if(g.atk<=0){const e=this.enemiesLive.filter(x=>!x.dead&&x.row===g.row&&x.x>g.x&&x.x-g.x<d.range).sort((a,b)=>a.x-b.x)[0];if(e){g.tvCharging=true;g.tvChargeAt=this.t+3.8;g.tvStartedAt=this.t;this.pushEffect({kind:'bossFun',variant:'tiviCharge',x:g.x,y:g.y,life:3.8,max:3.8});}}
      }
      else if(d.type==='genshing'){g.atk=999;}
      else if(d.type==='aircontrol'){
        if(g.atk<=0){let count=0;for(const e of this.enemiesLive){if(!e.dead&&e.flying){e.x=Math.min(1260,e.x+290);count++;this.pushEffect({kind:'bossFun',variant:'airBlow',x:e.x,y:e.y,life:.68,max:.68});this.pushEffect({kind:'airShockwave',x:g.x,y:g.y,tx:e.x,ty:e.y,life:.62,max:.62,seed:count});}}if(count){this.pushText({x:g.x,y:g.y-42,text:`ВЕТЕР! СДУТО ${count}`,life:.9,max:.9});}g.atk=atkSpeed;}}
      else if(d.type==='portal'){if(g.atk<=0){const targets=this.enemiesLive.filter(e=>!e.dead&&e.row===g.row&&e.x>g.x&&e.x<g.x+260).slice(0,4);for(const e of targets){if(e.boss){this.hit(e,dmg,'normal');}else{e.x=Math.max(118,e.x-112);e.slowUntil=Math.max(e.slowUntil||0,this.t+1.5);e.slowFactor=.62;this.hit(e,dmg*.8,'normal');}this.pushEffect({kind:'portalPlant',x:e.x,y:e.y,life:.55,max:.55});this.pushEffect({kind:'readableImpact',x:e.x,y:e.y,style:g.char,type:'portal',life:.34,max:.34});}g.atk=3.2;this.pushEffect({kind:'portalPlant',x:g.x+112,y:g.y,life:.8,max:.8});this.characterVfx(g,'yarik',targets[0]);}}
      else if(d.type==='oilheal'){if(g.atk<=0){const candidates=this.guys.filter(o=>!o.dead&&o!==g&&!o.temp&&Math.abs(o.row-g.row)<=1&&Math.abs(o.col-g.col)<=1&&o.hp<o.maxHp*.98).sort((a,b)=>(a.hp/a.maxHp)-(b.hp/b.maxHp));const cell=candidates[0]||g;const before=cell.hp;cell.hp=Math.min(cell.maxHp,cell.hp+dmg*1.35);cell.oilUntil=this.t+6;this.pushEffect({kind:'oilHeal',x:cell.x,y:cell.y,life:.55,max:.55});if(cell===g&&before>=cell.maxHp*.98)this.pushText({x:g.x,y:g.y-34,text:'МАСЛО ГУСТОЕ · РЕГЕН',life:.7,max:.7});this.characterVfx(g,'samsa',cell);this.pushEffect({kind:'readableImpact',x:cell.x,y:cell.y,style:g.char,type:'heal',life:.32,max:.32});g.atk=atkSpeed;}}
      else if(d.type==='cooldown'){/* activated on click */}
      else if(d.type==='robotban'||d.type==='recorder'||d.type==='summoner'){/* activated on click */}
      else if(d.type==='teleporter'){const e=this.enemiesLive.find(e=>!e.dead&&!e.boss&&e.row===g.row&&Math.abs(e.x-g.x)<95);if(e&&g.atk<=0){const tx=e.x,ty=e.y;e.row=Math.floor(Math.random()*this.lanes);e.y=205+e.row*100;g.hp=Math.max(20,g.hp-dmg*.45);g.atk=atkSpeed;this.pushEffect({kind:'teleportHit',x:tx,y:ty,life:.5,max:.5});this.characterVfx(g,'glavglav',{x:tx,y:ty});}}
      else if(d.type==='bomb'||d.type==='doom'){if(g.aux>0&&this.t>=g.aux){this.characterVfx(g,d.id==='doom'?'catgrush':'lev');this.areaHit(g.x,g.y,dmg*abilityMult,d.range,'explosion');g.dead=true;this.cells[g.row][g.col]=null;if(d.type==='doom')this.graves[g.row][g.col]=this.t+12;}}
      else if(d.type==='mine'){if(g.armed&&this.t>=g.aux){const near=this.enemiesLive.find(e=>!e.dead&&dist(e,g)<150);if(near){this.characterVfx(g,'esp32');this.areaHit(g.x,g.y,dmg*abilityMult,210,'electric',g,{});g.dead=true;this.cells[g.row][g.col]=null;}}}
      else if(d.type==='melee'||d.type==='tank'){const e=d.id==='kirieshka'?this.findMeleeTargetThroughOne(g,d.range):this.enemiesLive.find(e=>e.row===g.row&&!e.dead&&e.x>=g.x-10&&e.x<=g.x+115&&!e.flying);if(e&&g.atk<=0){this.hit(e,dmg,d.damageType||'physical');this.characterVfx(g,d.id==='kirieshka'?'kirieshka':'skullik',e);g.atk=atkSpeed;}}
      else if(d.type==='spike'){const e=this.enemiesLive.find(e=>e.row===g.row&&!e.dead&&Math.abs(e.x-g.x)<70);if(e&&g.atk<=0){this.hit(e,dmg,'spike');this.characterVfx(g,'misha',e);g.atk=atkSpeed;}}
      else if(d.type==='charm'){const salt=this.saltZones.find(z=>z.until>this.t&&z.row===g.row&&z.col===g.col);if(salt){salt.trapArmed=true;g.dead=true;this.cells[g.row][g.col]=null;this.pushEffect({kind:'saltTrapArmed',x:g.x,y:g.y,life:.9,max:.9});this.characterVfx(g,'sol');}else{const e=this.enemiesLive.find(e=>e.row===g.row&&!e.charmed&&!e.boss&&!e.dead&&Math.abs(e.x-g.x)<95);if(e){e.charmed=true;e.charmUntil=this.t+7;e.dir=-1;this.pushEffect({kind:'charm',x:e.x,y:e.y,life:1,max:1});this.characterVfx(g,'sol',e);g.dead=true;this.cells[g.row][g.col]=null;}}}
      else if(d.type==='link'){this.updateLink(g,dmg,abilityMult);}
      else if(d.type==='roller'){if(g.rolling){g.x+=g.rollSpeed*dt;g.y=205+g.row*100;for(const e of this.enemiesLive){if(e.dead||e.row!==g.row||g.rollHitIds.includes(e.id))continue;if(Math.abs(e.x-g.x)<48){this.hit(e,dmg*abilityMult,d.damageType||'physical',true,g,{skipMitya:true});g.rollHitIds.push(e.id);this.pushEffect({kind:'daniilRollHit',x:e.x,y:e.y,life:.28,max:.28});}}this.pushEffect({kind:'daniilRoll',x:g.x,y:g.y,life:.04,max:.04});if(g.x>=g.rollEndX){g.dead=true;g.rolling=false;this.pushEffect({kind:'daniilRollEnd',x:g.x,y:g.y,life:.45,max:.45});}}else if(g.atk<=0){g.rolling=true;g.rollHitIds=[];g.rollSpeed=780;g.rollEndX=1215;g.atk=999;this.cells[g.row][g.col]=null;this.characterVfx(g,'daniil');}}
      else if(d.type==='stealth'){const near=this.enemiesLive.some(e=>e.row===g.row&&e.x<g.x+145&&!e.dead);g.hidden=near;if(!near&&g.atk<=0){const e=this.findTarget(g,d.range);if(e){this.hit(e,dmg,'normal');this.characterVfx(g,'denis',e);g.atk=atkSpeed;}}}
      else if(d.type==='carbomb'){if(g.atk<=0){g.x+=34;const e=this.enemiesLive.find(e=>!e.dead&&e.row===g.row&&e.x>=g.x-20&&e.x<=g.x+60);if(e){this.characterVfx(g,'trikmobile',e);this.areaHit(g.x,g.y,dmg,d.range,'explosion');g.dead=true;this.cells[g.row][g.col]=null;}g.atk=.25;}}
      else if(d.type==='stunshot'){const e=this.findTarget(g,d.range);if(e&&g.atk<=0){this.hit(e,dmg,'normal');if(Math.random()<.30&&this.t>=(g.stunCooldownAt||0)){e.stunUntil=this.t+1;g.stunCooldownAt=this.t+25;this.pushText({x:e.x,y:e.y-34,text:'ОГЛУШЕНИЕ 1с',life:.7,max:.7});this.pushEffect({kind:'stunPulse',x:e.x,y:e.y,life:.3,max:.3});}this.characterVfx(g,'kirpich',e);g.atk=atkSpeed;}}
      else if(d.type==='slow'){const e=this.findTarget(g,d.range);if(e&&g.atk<=0){this.hit(e,dmg,'ice');e.slowUntil=this.t+4.5;e.slowFactor=.34;for(const near of this.enemiesLive.filter(x=>!x.dead&&x!==e&&x.row===e.row&&Math.abs(x.x-e.x)<82))this.hit(near,Math.round(dmg*.45),'ice');this.characterVfx(g,'ice_lulya',e);g.atk=atkSpeed;}}
      else if(d.type==='bounce'){const e=this.findTarget(g,d.range);if(e&&g.atk<=0){this.projectiles.push({x:g.x+20,y:g.y-5,row:g.row,target:e.id,speed:520,damage:dmg,type:'bounce',owner:g.id,life:3.2,hitIds:[],bounces:4,baseDamage:dmg});this.characterVfx(g,'prostrel',e);g.atk=atkSpeed;}}
      else if(d.type==='radiation'){const e=this.enemiesLive.find(e=>e.row===g.row&&!e.dead&&e.x>g.x&&e.x-g.x<260);if(e&&g.atk<=0){e.radioactive=true;e.radioUntil=this.t+8;e.radioTickAt=this.t+.5;this.hit(e,dmg,'normal');g.dead=true;this.cells[g.row][g.col]=null;this.pushEffect({kind:'radiation',x:e.x,y:e.y,life:.8,max:.8});g.atk=atkSpeed;}}
      else if(d.type==='tar'){if(g.atk<=0){const e=this.enemiesLive.filter(x=>!x.dead).sort((a,b)=>Number(b.boss)-Number(a.boss)||a.x-b.x)[0];if(e){const c=clamp(Math.floor((e.x-105)/112),0,this.cols-1);const cells=[[e.row,c], [e.row-1,c],[e.row+1,c]];for(const [r,cc] of cells)if(r>=0&&r<this.lanes)this.oilCells.push({row:r,col:cc,until:this.t+10,kind:'tar',damageMult:1.42,slowFactor:.45});this.pushEffect({kind:'tar',x:e.x,y:e.y,life:.8,max:.8});}g.atk=atkSpeed;}}
      else if(d.type==='devour'){const e=this.enemiesLive.find(e=>!e.boss&&e.row===g.row&&!e.dead&&e.x>g.x&&e.x-g.x<d.range);if(e&&g.atk<=0){this.characterVfx(g,'griboed',e);this.killEnemy(e);g.digest=this.t+6;g.digestReady=true;this.pushText({x:g.x,y:g.y-36,text:'ПЕРЕВАРИВАНИЕ…',life:1,max:1});g.atk=atkSpeed;}if(g.digestReady&&this.t>=g.digest){this.pills+=110;g.digestReady=false;this.pop(g.x,g.y-35,'+110 💊');this.pushEffect({kind:'readableImpact',x:g.x,y:g.y,style:g.char,type:'devour',life:.34,max:.34});}}
      else if(d.type==='shrapnel'){if(g.atk<=0&&!g.armed2){g.armed2=true;g.aux=this.t+1;} if(g.armed2&&this.t>=g.aux){const base=12;for(let i=0;i<16;i++){const ang=Math.PI*2*i/12;this.projectiles.push({x:g.x,y:g.y,target:null,row:g.row,speed:260+Math.random()*80,damage:base,type:'shrapnel',owner:g.id,life:1.5,hitIds:[],vx:Math.cos(ang),vy:Math.sin(ang),bounce:0});}this.pushEffect({kind:'shrapnelBurst',x:g.x,y:g.y,life:.7,max:.7});g.armed2=false;g.atk=atkSpeed;}}
      else if(d.type==='hybrid'){const e=this.enemiesLive.find(e=>e.row===g.row&&!e.dead&&e.x>g.x&&e.x-g.x<d.range);if(e&&g.atk<=0){const close=e.x-g.x<145;const type=close?'potato':'normal';this.hit(e,close?dmg*1.45:dmg*.82,type);this.characterVfx(g,'brotacho',e,{mode:close?'potato':'gun'});g.atk=atkSpeed;}}
      else if(d.type==='cat'){const near=this.enemiesLive.some(e=>e.row===g.row&&!e.dead&&e.x<g.x+155);g.hidden=near;g.lungeUntil=g.lungeUntil||0;if(near&&g.lungeUntil<=this.t&&g.x<1000){g.x=Math.min(1000,g.x+96);g.lungeUntil=this.t+4.5;this.pushEffect({kind:'snedzhikLunge',x:g.x,y:g.y,life:.45,max:.45});}if(g.atk<=0){const e=this.findTarget(g,d.range);if(e){const level=this.save.plantLevels?.[g.char]||1;this.hit(e,dmg,level>=15?'ice':'potato');this.characterVfx(g,'snedzhik',e,{level:this.save.plantLevels?.[g.char]||1});g.atk=atkSpeed;}}if(near&&g.aux<=this.t){g.aux=this.t+3.5;for(const e of this.enemiesLive)if(!e.dead&&e.row===g.row&&Math.abs(e.x-g.x)<210)this.hit(e,dmg*1.05,'potato');}}
      else if(d.type==='reflect'){const e=this.enemiesLive.find(e=>!e.dead&&e.row===g.row&&Math.abs(e.x-g.x)<Math.max(90,d.range));if(e&&g.atk<=0){g.lastReflect=Math.max(0,e.damage);this.hit(e,Math.max(14,e.damage*.70),'normal');g.atk=atkSpeed;this.characterVfx(g,'kolobot',e,{reflected:g.lastReflect||0});}}
      else if(d.type==='buffer'){if(g.atk<=0){const e=this.enemiesLive.find(e=>!e.dead&&dist(e,g)<500);if(e&&Math.random()<.62){this.hit(e,dmg*.7,'normal',true,g,{skipKurona:true});this.pushEffect({kind:'shark',x:e.x,y:e.y,life:.5,max:.5});}g.atk=atkSpeed;this.characterVfx(g,'kuronaranz',e,{buffed:this.guys.filter(o=>!o.dead&&o!==g&&!o.temp&&this.isPotatoGuy(o)).length,shark:!!e});}}
      else if(d.type==='revive'){if(g.atk<=0){const e=this.enemiesLive.find(e=>!e.dead&&e.row===g.row&&Math.abs(e.x-g.x)<g.range);if(e)this.hit(e,dmg,'normal');g.atk=atkSpeed;this.characterVfx(g,'hologram',e);}}
      else if(d.type==='oilroller'){if(g.atk<=0){g.x+=56;this.oilCells.push({row:g.row,col:clamp(Math.floor((g.x-105)/112),0,this.cols-1),until:this.t+10,kind:'oil',damageMult:1.18,slowFactor:.58});for(const e of this.enemiesLive)if(!e.dead&&e.row===g.row&&Math.abs(e.x-g.x)<82)this.hit(e,dmg,'potato');g.atk=.45;}}
      else if(d.type==='premium_multishot'){
        if(g.atk<=0){
          const types=['electric','ice','potato','normal'];
          const shotDamage=Math.max(1,Math.round(dmg*0.62));
          for(let i=0;i<4;i++){
            this.projectiles.push({x:g.x+20,y:g.y-8,row:g.row,target:null,speed:500,damage:shotDamage,type:types[i],owner:g.id,life:3.2,hitIds:[],startAt:this.t+i*0.5,label:'zhimasik'});
          }
          g.atk=atkSpeed;this.characterVfx(g,'zhimasik',null,{volley:4});
        }
      }else if(d.type==='premium_cross'){
        if(g.atk<=0){
          const dirs=[
            this.enemiesLive.filter(e=>!e.dead&&!e.flying&&e.row===g.row&&e.x>g.x&&e.x-g.x<=180).sort((a,b)=>a.x-b.x)[0],
            this.enemiesLive.filter(e=>!e.dead&&!e.flying&&e.row===g.row&&e.x<g.x&&g.x-e.x<=180).sort((a,b)=>b.x-a.x)[0],
            this.enemiesLive.filter(e=>!e.dead&&!e.flying&&Math.abs(e.x-g.x)<52&&e.row===g.row-1)[0],
            this.enemiesLive.filter(e=>!e.dead&&!e.flying&&Math.abs(e.x-g.x)<52&&e.row===g.row+1)[0]
          ].filter(Boolean);
          const hitIds=new Set(),attackMeta={};for(const e of dirs){if(hitIds.has(e.id))continue;hitIds.add(e.id);this.hit(e,dmg,'potato',true,g,attackMeta);this.pushEffect({kind:'crossHit',x:e.x,y:e.y,life:.24,max:.24,fromX:g.x,fromY:g.y});}
          g.atk=atkSpeed;this.characterVfx(g,'sukhar');
        }
      }else if(d.type==='premium_hammer'){
        if(g.atk<=0&&!g.hammerActive){this.projectiles.push({x:g.x+28,y:g.y-12,row:g.row,speed:650,damage:30,type:'hellhammer',owner:g.id,life:4,hitOut:new Set(),hitBack:new Set(),startX:g.x+28,maxX:1218,returning:false,rows:[g.row-1,g.row,g.row+1],radius:168,renderW:336,renderH:300});g.hammerActive=true;g.atk=999;this.characterVfx(g,'hellhammer');}
      }else if(d.type==='premium_storm'){
        if(g.atk<=0){
          const foes=[...this.enemiesLive]
            .filter(e=>!e.dead)
            .sort((a,b)=>Number(b.boss)-Number(a.boss)||a.x-b.x)
            .slice(0,3);
          const starBoost=!!g.mityaStormBoostNext;g.mityaStormBoostNext=false;
          for(const e of foes){const base=10+Math.min(10,(this.save.plantLevels?.[g.char]||1)-1)*0.7;this.projectiles.push({x:g.x,y:g.y,row:g.row,target:e.id,speed:180,damage:base*(starBoost?2:1),type:'stormcloud',owner:g.id,life:4.2,hitIds:[],nextStrike:this.t+.25,radius:starBoost?110:72,purple:starBoost,starBoosted:starBoost});this.pushEffect({kind:'stormCloud',x:e.x,y:e.y,life:.55,max:.55});}
          g.atk=atkSpeed;this.characterVfx(g,'freidjor');
        }
      }else if(d.type==='premium_tank'){
        if(g.atk<=0){
          const e=this.enemiesLive.filter(e=>!e.dead&&!e.flying&&e.row===g.row&&e.x>g.x&&e.x-g.x<=224).sort((a,b)=>a.x-b.x)[0];
          if(e){this.hit(e,dmg,'potato');this.characterVfx(g,'skubzik',e);}
          g.atk=atkSpeed;
        }
      }else if(d.type==='premium_skinshot'){
        const e=this.findTarget(g,d.range);
        if(e&&g.atk<=0){this.projectiles.push({x:g.x+20,y:g.y-7,row:g.row,target:e.id,speed:680,damage:dmg,type:'potato',owner:g.id,life:1.7,hitIds:[],stun:.05});this.characterVfx(g,'shkurka',e);g.atk=atkSpeed;}
      }else if(d.type==='premium_snow'){
        const e=this.findTarget(g,d.range);
        if(e&&g.atk<=0){this.projectiles.push({x:g.x+15,y:g.y-8,row:g.row,target:e.id,speed:330,damage:dmg,type:'ice',owner:g.id,life:3.2,hitIds:[],curve:true,age:0,curveAmp:95+Math.random()*45,curveFreq:1.8+Math.random()*2.2,curveAmp2:24+Math.random()*32,curveFreq2:3.3+Math.random()*2.5,curvePhase:Math.random()*Math.PI*2,curvePhase2:Math.random()*Math.PI*2});this.characterVfx(g,'hiyoriyo',e);g.atk=atkSpeed;}
      }else if(d.type==='premium_freeze'){
        /* Соляново создаётся как одноразовая зона непосредственно при установке. */
      }
      else{
        if(g.atk<=0){const e=this.findTarget(g,d.range);if(e){if(d.type==='chain'){this.chainHit(e,dmg*abilityMult,g);this.characterVfx(g,'freidhor',e);}else if(d.type==='boomerang'){this.throwBoomerang(g,e,dmg*abilityMult);this.characterVfx(g,'hammer',e);}else{this.characterVfx(g,'dimasik',e);}if(d.type!=='chain'&&d.type!=='boomerang')this.projectiles.push({x:g.x+28,y:g.y-8,row:g.row,target:e.id,speed:470,damage:dmg*abilityMult,type:d.damageType||d.type,owner:g.id,life:3,hitIds:[]});g.atk=atkSpeed;}}
      }
    }
    this.currentAttacker=null;
  }


  characterVfx(g, kind, target=null, meta={}){
    if(!g||g.dead)return;
    const x=target?.x??g.x, y=target?.y??g.y;
    const defs={
      dimasik:{kind:'footballLaunch',x:g.x+24,y:g.y-8,life:.36,max:.36},
      kirieshka:{kind:'kirieSlash',x,y,life:.44,max:.44},
      freidhor:{kind:'freidhorArc',x,y,life:.4,max:.4},
      kovsh:{kind:'kovshDrop',x:g.x,y:g.y-4,life:.58,max:.58},
      sol:{kind:'solCharm',x,y,life:.82,max:.82},
      hammer:{kind:'hammerWindup',x:g.x+18,y:g.y-8,life:.4,max:.4},
      skullik:{kind:'shieldBash',x,y,life:.4,max:.4},
      dich:{kind:'dichProduce',x:g.x,y:g.y-5,life:.66,max:.66},
      misha:{kind:'mishaSpikes',x:g.x,y:g.y+12,life:.44,max:.44},
      lev:{kind:'charge',x:g.x,y:g.y,life:.66,max:.66,tint:'orange'},
      esp32:{kind:'mineFlash',x:g.x,y:g.y,life:.66,max:.66},
      syrnik:{kind:'linkBurst',x,y,life:.36,max:.36},
      denis:{kind:'denisPeek',x,y,life:.4,max:.4},
      daniil:{kind:'daniilTrail',x:g.x,y:g.y,life:.48,max:.48},
      catgrush:{kind:'charge',x:g.x,y:g.y,life:.84,max:.84,tint:'doom'},
      zhimasik:{kind:'multiShot',x:g.x,y:g.y,life:.62,max:.62},sukhar:{kind:'crossBurst',x:g.x,y:g.y,life:.46,max:.46},hellhammer:{kind:'hellHammer',x:g.x,y:g.y,life:.52,max:.52},freidjor:{kind:'stormCast',x:g.x,y:g.y,life:.7,max:.7},skubzik:{kind:'skubGuard',x:g.x,y:g.y,life:.45,max:.45},shkurka:{kind:'skinShot',x:g.x,y:g.y,life:.35,max:.35},hiyoriyo:{kind:'snowCurve',x:g.x,y:g.y,life:.48,max:.48},snedzhik:{kind:'snedzhikFeline',x:g.x,y:g.y,tx:target?.x,ty:target?.y,life:.68,max:.68},kolobot:{kind:'kolobotReflect',x:g.x,y:g.y,tx:x,ty:y,life:.62,max:.62},brotacho:{kind:'brotachoHybrid',x:g.x,y:g.y,tx:x,ty:y,life:.58,max:.58},kuronaranz:{kind:'kuronaGalaxy',x:g.x,y:g.y,tx:x,ty:y,life:.86,max:.86},mitya_genshing:{kind:'mityaCosmic',x:g.x,y:g.y,tx:x,ty:y,life:.82,max:.82},vozduhan_1000:{kind:'airUltra',x:g.x,y:g.y,tx:x,ty:y,life:.72,max:.72}
    };
    this.pushEffect({...({kind:'hit',x,y,life:.22,max:.22}),...(defs[g.char]||{}),...(meta||{})});
    // Strong universal attack cue: visible launch line + target marker for every character.
    this.pushEffect({kind:'readableAttack',x:g.x,y:g.y,tx:x,ty:y,style:g.char,attackType:(this.characters.find(q=>q.id===g.char)||{}).type,life:.34,max:.34,seed:(g.row*17+g.col*31)%11});
    const skinId=this.save.settings?.skinsEnabled!==false?this.save.shop?.equippedSkins?.[g.char]:null;
    const accentLife=(g.char==='sol'||g.char==='catgrush') ? .56 : .5;
    this.pushEffect({kind:'vfxAccent',x:g.x,y:g.y,tx:x,ty:y,style:g.char,skinId,life:accentLife,max:accentLife,seed:(g.row*17+g.col*31)%11});
    this.pushEffect({kind:'vfxImpact',x,y,style:g.char,skinId,life:.38,max:.38,seed:(g.row*13+g.col*19)%7});
  }

  drawVfxDetail(c,fx){
    const a=clamp(fx.life/Math.max(.001,fx.max),0,1),p=1-a;
    const pulse=(Math.sin(this.t*22+(fx.seed||0)*1.7)+1)/2;
    const cfg={
      dimasik:{c1:'#ffd166',c2:'#fff3b0'},kirieshka:{c1:'#ff718c',c2:'#ffe0e7'},freidhor:{c1:'#59f4ff',c2:'#d9ffff'},
      kovsh:{c1:'#ffd166',c2:'#fff0a6'},sol:{c1:'#d987ff',c2:'#f1c9ff'},hammer:{c1:'#ffd34d',c2:'#fff1a0'},
      skullik:{c1:'#7dcfff',c2:'#dff8ff'},dich:{c1:'#79e4a1',c2:'#ffe15c'},misha:{c1:'#71e77e',c2:'#d7ffd8'},
      lev:{c1:'#ff8a45',c2:'#ffe1a8'},esp32:{c1:'#69ddff',c2:'#dffaff'},syrnik:{c1:'#6ceaff',c2:'#e6ffff'},
      denis:{c1:'#cbd6e4',c2:'#ffffff'},daniil:{c1:'#ff8a42',c2:'#ffd36e'},catgrush:{c1:'#dd4c78',c2:'#f6a5bd'},
      yarik:{c1:'#43ff83',c2:'#c8ffd9'},vietnam:{c1:'#ffd16a',c2:'#dff0a0'},megakopilka:{c1:'#ffe05a',c2:'#fff2a8'},glavglav:{c1:'#b77cff',c2:'#e6cfff'},samsa:{c1:'#f6b64b',c2:'#fff0a6'},letopis:{c1:'#c8b08a',c2:'#fff4cf'},trikmobile:{c1:'#ff6b3d',c2:'#ffd09a'},kirpich:{c1:'#ffcc71',c2:'#fff2bd'},glovefreid:{c1:'#77d7ff',c2:'#ddf7ff'},zavod:{c1:'#ffc85b',c2:'#fff0b0'},ice_lulya:{c1:'#69dcff',c2:'#e8fcff'},prostrel:{c1:'#ff8ad8',c2:'#fff0fb'},saharoza:{c1:'#9cff63',c2:'#e7ffc9'},smololaz:{c1:'#5e3a57',c2:'#dca1ff'},griboed:{c1:'#a8ff66',c2:'#efffc7'},michaelkaiser:{c1:'#ff6c9d',c2:'#ffe0ec'},brotacho:{c1:'#d6a45a',c2:'#fff0bf'},snedzhik:{c1:'#b8f4ff',c2:'#f3fdff'},kolobot:{c1:'#8fd4ff',c2:'#e6f8ff'},kuronaranz:{c1:'#ff79d5',c2:'#d0fbff'},hologram:{c1:'#a891ff',c2:'#e4ddff'},igorround:{c1:'#ffab52',c2:'#fff0bd'},zhimasik:{c1:'#64eaff',c2:'#f4ffff'},sukhar:{c1:'#ffb0bc',c2:'#fff2f5'},hellhammer:{c1:'#ffd45a',c2:'#fff6b0'},freidjor:{c1:'#65f7ff',c2:'#efffff'},skubzik:{c1:'#79c8ff',c2:'#e8f7ff'},mne_normal:{c1:'#c59cff',c2:'#f0ddff'},shkurka:{c1:'#ffdc78',c2:'#fff4bf'},hiyoriyo:{c1:'#9fefff',c2:'#f1fdff'},solyanovo:{c1:'#ffffff',c2:'#dffcff'},flauery:{c1:'#ffcb5f',c2:'#fff2b0'},marmeladny:{c1:'#9dff55',c2:'#eaffc9'},gaster_green:{c1:'#50f0a3',c2:'#dcfff0'},tivi_man:{c1:'#d89bff',c2:'#f1e1ff'},mitya_genshing:{c1:'#a97aff',c2:'#eadcff'},vozduhan_1000:{c1:'#dffcff',c2:'#ffffff'}
    }[fx.style]||{c1:'#fff',c2:'#fff'};
    let c1=cfg.c1,c2=cfg.c2;
    if(false && ['freidhor','syrnik'].includes(fx.style)){c1='#c06cff';c2='#f1c6ff';}
    if(fx.skinId==='dimasik_fiery'){c1='#ff6b27';c2='#ffd08a'}
    else if(fx.skinId==='freidhor_neon'){c1='#35ffff';c2='#9a7cff'}
    else if(fx.skinId==='hammer_gold'){c1='#ffd43b';c2='#fff6a6'}
    else if(fx.skinId==='kirieshka_ice'){c1='#7de8ff';c2='#e7fbff'}
    else if(fx.skinId==='dich_lemon'){c1='#dfff47';c2='#fff4a0'}
    else if(fx.skinId==='sol_sea'){c1='#39c8ff';c2='#b4f2ff'}
    else if(fx.skinId==='kovsh_rain'){c1='#74c9ff';c2='#e7f7ff'}
    const x=fx.x,y=fx.y;
    c.save();c.lineCap='round';c.lineJoin='round';
    if(fx.kind==='multiShot'||fx.kind==='crossBurst'||fx.kind==='hellHammer'||fx.kind==='stormCast'||fx.kind==='skubGuard'||fx.kind==='skinShot'||fx.kind==='snowCurve'){
      c.globalAlpha=.96*a;c.strokeStyle=c1;c.fillStyle=c2;c.lineWidth=3;
      const r=18+p*30;
      if(fx.kind==='multiShot'){for(let i=0;i<4;i++){const ang=-.55+i*.37;c.beginPath();c.moveTo(x+Math.cos(ang)*8,y+Math.sin(ang)*8);c.lineTo(x+Math.cos(ang)*(40+p*25),y+Math.sin(ang)*(40+p*25));c.stroke();c.beginPath();c.arc(x+Math.cos(ang)*(44+p*25),y+Math.sin(ang)*(44+p*25),4,0,Math.PI*2);c.fill();}}
      else if(fx.kind==='crossBurst'){for(const ang of [0,Math.PI/2,Math.PI,Math.PI*1.5]){c.beginPath();c.moveTo(x+Math.cos(ang)*8,y+Math.sin(ang)*8);c.lineTo(x+Math.cos(ang)*(42+p*18),y+Math.sin(ang)*(42+p*18));c.stroke();}}
      else if(fx.kind==='hellHammer'){c.strokeStyle=c1;c.lineWidth=7;c.beginPath();c.arc(x,y,r,-1.4,.9);c.stroke();c.lineWidth=2;c.beginPath();c.arc(x,y,r+8,-1.2,.72);c.stroke();}
      else if(fx.kind==='stormCast'){for(let i=0;i<3;i++){const ox=(i-1)*18;c.beginPath();c.arc(x+ox,y-24-i*3,12,Math.PI,0);c.stroke();c.beginPath();c.moveTo(x+ox,y-12),c.lineTo(x+ox-5,y+1),c.lineTo(x+ox+6,y+1),c.stroke();}}
      else if(fx.kind==='skubGuard'){c.beginPath();c.arc(x,y,32+p*12,0,Math.PI*2);c.stroke();c.beginPath();c.arc(x,y,23+p*8,Math.PI*.2,Math.PI*.8);c.stroke();}
      else if(fx.kind==='skinShot'){for(let i=0;i<4;i++){c.beginPath();c.moveTo(x+12,y-15+i*10);c.lineTo(x+54+p*24,y-15+i*10);c.stroke();}}
      else if(fx.kind==='snowCurve'){for(let i=0;i<5;i++){c.beginPath();c.arc(x+(i-2)*10,y+Math.sin(this.t*3+i)*12,4,0,Math.PI*2);c.fill();}}
      c.restore();return;
    }
    if(fx.kind==='snedzhikFeline'||fx.kind==='kolobotReflect'||fx.kind==='brotachoHybrid'||fx.kind==='kuronaGalaxy'||fx.kind==='mityaCosmic'||fx.kind==='airUltra'||fx.kind==='mityaSuperNova'||fx.kind==='airShockwave'){
      const tx=fx.tx??fx.x,ty=fx.ty??fx.y;
      const angTo=Math.atan2(ty-fx.y,tx-fx.x);
      if(fx.kind==='snedzhikFeline'){
        // Снеджик: скрывающийся хищник + резкий рывок/ледяной след.
        c.globalAlpha=.98*a;
        const base=34+58*p;
        c.strokeStyle='#d9fff3';c.lineWidth=5;c.shadowBlur=20;c.shadowColor='#8effc8';
        c.beginPath();c.arc(fx.x,fx.y,base,0,Math.PI*2);c.stroke();c.shadowBlur=0;
        c.strokeStyle='#8fffae';c.lineWidth=2.5;c.setLineDash([7,6]);c.beginPath();c.arc(fx.x,fx.y,base+11,0,Math.PI*2);c.stroke();c.setLineDash([]);
        for(let i=0;i<16;i++){
          const q=i*Math.PI*2/16+this.t*2.7,rr=base+8+8*Math.sin(this.t*5+i);
          c.fillStyle=i%2?'#f5ffff':'#8effbf';c.beginPath();c.arc(fx.x+Math.cos(q)*rr,fx.y+Math.sin(q)*rr,2.4+(i%3),0,Math.PI*2);c.fill();
        }
        c.strokeStyle='#f0ffff';c.lineWidth=6;c.beginPath();c.moveTo(fx.x,fx.y);c.quadraticCurveTo((fx.x+tx)/2,fx.y-75,tx,ty);c.stroke();
        c.strokeStyle='#7fffd4';c.lineWidth=2;c.beginPath();c.moveTo(fx.x,fx.y);c.quadraticCurveTo((fx.x+tx)/2,fx.y-38,tx,ty);c.stroke();
        // лапы/глазная вспышка у цели
        const pr=20+36*p;c.strokeStyle='#dcffff';c.lineWidth=4;for(let i=0;i<4;i++){const q=angTo+Math.PI*.72*(i/3-.5);c.beginPath();c.moveTo(tx+Math.cos(q)*pr,ty+Math.sin(q)*pr);c.lineTo(tx+Math.cos(q)*(pr+18),ty+Math.sin(q)*(pr+18));c.stroke();}
        c.font='28px system-ui';c.textAlign='center';c.fillText(fx.level>=15?'❄️':'🐾',fx.x+24,fx.y-24);
        if(fx.level>=15){c.strokeStyle='#d8fbff';c.lineWidth=4;for(let i=0;i<6;i++){const q=i*Math.PI/3+this.t*1.9,rr=36+22*p;c.beginPath();c.moveTo(tx+Math.cos(q)*12,ty+Math.sin(q)*12);c.lineTo(tx+Math.cos(q)*rr,ty+Math.sin(q)*rr);c.stroke();}}
      }else if(fx.kind==='kolobotReflect'){
        // Колобот: удар приходит в щит, сжимается и возвращается назад.
        const R=46+42*p;c.globalAlpha=.98*a;c.shadowBlur=24;c.shadowColor='#75cfff';
        c.strokeStyle='#bff3ff';c.lineWidth=8;c.beginPath();c.arc(fx.x,fx.y,R,0,Math.PI*2);c.stroke();c.shadowBlur=0;
        c.strokeStyle='#5dbfff';c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,R+12,0,Math.PI*2);c.stroke();
        c.setLineDash([10,7]);c.strokeStyle='#e6fbff';c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,R-10,-1.2+this.t,1.2+this.t);c.stroke();c.setLineDash([]);
        const dx=tx-fx.x,dy=ty-fx.y,len=Math.hypot(dx,dy)||1;
        c.strokeStyle='#9fe9ff';c.lineWidth=11;c.globalAlpha=.45*a;c.beginPath();c.moveTo(fx.x+dx/len*18,fx.y+dy/len*18);c.lineTo(tx-dx/len*22,ty-dy/len*22);c.stroke();
        c.globalAlpha=.98*a;c.strokeStyle='#ffffff';c.lineWidth=4;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(tx-dx/len*28,ty-dy/len*28);c.stroke();
        for(let i=0;i<12;i++){const q=i*Math.PI*2/12+this.t*3.1,rr=R+4+10*Math.sin(this.t*7+i);c.fillStyle=i%2?'#d8f8ff':'#68cfff';c.beginPath();c.arc(fx.x+Math.cos(q)*rr,fx.y+Math.sin(q)*rr,3,0,Math.PI*2);c.fill();}
        c.font='18px system-ui';c.textAlign='center';c.fillText(`${Math.round(fx.reflected||0)}`,fx.x,fx.y+6);
        burst('#c8f4ff',72,16);
        // обратный импульс вокруг цели
        c.strokeStyle='#73d8ff';c.lineWidth=5;c.beginPath();c.arc(tx,ty,22+36*p,0,Math.PI*2);c.stroke();
      }else if(fx.kind==='brotachoHybrid'){
        // Бротачо: визуально отличаем ближний картофельный удар от дальнего выстрела.
        const close=fx.mode==='potato';c.globalAlpha=.98*a;
        if(close){
          c.strokeStyle='#d9a24f';c.lineWidth=9;c.shadowBlur=18;c.shadowColor='#ffbd5e';c.beginPath();c.arc(tx,ty,22+46*p,0,Math.PI*2);c.stroke();c.shadowBlur=0;
          c.strokeStyle='#fff0bf';c.lineWidth=3;c.beginPath();c.moveTo(fx.x,fx.y);c.quadraticCurveTo((fx.x+tx)/2,fx.y-70,tx,ty);c.stroke();
          c.font='34px system-ui';c.textAlign='center';c.fillText('🥔',fx.x+18,fx.y-28);
          for(let i=0;i<14;i++){const q=i*Math.PI*2/14+this.t*2,rr=28+30*p;c.fillStyle=i%2?'#fff1b5':'#d99340';c.beginPath();c.arc(tx+Math.cos(q)*rr,ty+Math.sin(q)*rr,3+(i%3),0,Math.PI*2);c.fill();}
          c.strokeStyle='#ffcb71';c.lineWidth=5;c.beginPath();c.arc(tx,ty,54+15*p,-.9,1.7);c.stroke();
        }else{
          const dx=tx-fx.x,dy=ty-fx.y; c.strokeStyle='#ffe2a0';c.lineWidth=4;c.shadowBlur=16;c.shadowColor='#ffb94e';c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(tx,ty);c.stroke();c.shadowBlur=0;
          c.strokeStyle='#fff7df';c.lineWidth=2;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(tx,ty);c.stroke();
          for(let i=0;i<9;i++){const q=i*.55+this.t*5,rr=12+i*6;c.fillStyle=i%2?'#ffd47a':'#fff2c2';c.beginPath();c.arc(fx.x+Math.cos(angTo+q-.4)*rr,fx.y+Math.sin(angTo+q-.4)*rr,2.2,0,Math.PI*2);c.fill();}
          c.strokeStyle='#ffc35f';c.lineWidth=5;c.beginPath();c.arc(tx,ty,18+34*p,0,Math.PI*2);c.stroke();
        }
        burst('#fff0bc',58,12);
      }else if(fx.kind==='kuronaGalaxy'){
        // Курона Ранзе: большая галактическая аура + орбиты баффа + акулий разряд.
        const R=52+44*p;c.globalAlpha=.98*a;c.shadowBlur=26;c.shadowColor='#ff56d8';
        for(let k=0;k<4;k++){c.strokeStyle=k%2?'#baf7ff':'#ff71dc';c.lineWidth=k===0?7:2.7;c.beginPath();c.ellipse(fx.x,fx.y,R+k*16,Math.max(16,R*.46-k*2),this.t*(.7+k*.16)+k,0,Math.PI*2);c.stroke();}c.shadowBlur=0;
        const buffed=Math.max(0,Math.min(8,fx.buffed||0));
        for(let i=0;i<Math.max(3,buffed+2);i++){const q=i*Math.PI*2/Math.max(3,buffed+2)+this.t*1.35,rr=78+12*(i%3);c.strokeStyle=i<buffed?'#8dffcf':'#ff9de8';c.lineWidth=i<buffed?5:2;c.beginPath();c.arc(fx.x+Math.cos(q)*rr*.72,fx.y+Math.sin(q)*rr*.35,9+4*(i%2),0,Math.PI*2);c.stroke();}
        for(let i=0;i<28;i++){const q=i*Math.PI*2/28+this.t*.5,rr=R+20+20*Math.sin(this.t*2+i);c.fillStyle=i%4?'#d7f6ff':'#ff7be0';c.beginPath();c.arc(fx.x+Math.cos(q)*rr,fx.y+Math.sin(q)*rr,2+(i%4)*.7,0,Math.PI*2);c.fill();}
        if(fx.shark){c.strokeStyle='#ffffff';c.lineWidth=4;c.beginPath();c.moveTo(fx.x,fx.y);c.quadraticCurveTo((fx.x+tx)/2,fx.y-95,tx,ty);c.stroke();c.font='36px system-ui';c.textAlign='center';c.fillText('🦈',tx+8,ty-28);c.strokeStyle='#ff75df';c.lineWidth=4;c.beginPath();c.arc(tx,ty,26+38*p,0,Math.PI*2);c.stroke();}
        c.font='26px system-ui';c.textAlign='center';c.fillText('✦',fx.x,fx.y+9);
      }else if(fx.kind==='mityaCosmic'){
        // Митя: книга -> энергетическая геометрия -> фиолетовый сверхпроводник.
        const stacks=Math.max(1,Math.min(5,fx.stacks||1));const R=34+16*stacks+20*p;
        c.globalAlpha=.98*a;c.shadowBlur=24;c.shadowColor='#b579ff';c.strokeStyle='#c893ff';c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,R,0,Math.PI*2);c.stroke();c.shadowBlur=0;
        for(let i=0;i<stacks;i++){const q=i*Math.PI*2/5-this.t*.8,rr=R+12;c.fillStyle='#f5dcff';c.beginPath();c.arc(fx.x+Math.cos(q)*rr,fx.y+Math.sin(q)*rr,5,0,Math.PI*2);c.fill();c.strokeStyle='#a96dff';c.lineWidth=2;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(fx.x+Math.cos(q)*rr,fx.y+Math.sin(q)*rr);c.stroke();}
        const dx=tx-fx.x,dy=ty-fx.y;c.strokeStyle='#d7b1ff';c.lineWidth=7;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(tx,ty);c.stroke();c.strokeStyle='#fff1ff';c.lineWidth=2;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(tx,ty);c.stroke();
        for(let i=0;i<12;i++){const q=i*Math.PI/6+this.t*2.2,rr=R*.75;c.fillStyle=i%2?'#e9d2ff':'#8c57ff';c.beginPath();c.arc(fx.x+Math.cos(q)*rr,fx.y+Math.sin(q)*rr,3,0,Math.PI*2);c.fill();}
        c.font='24px system-ui';c.textAlign='center';c.fillText(stacks>=5?'⚡':'📖',fx.x,fx.y+8);burst('#c99cff',Math.max(70,R+20),stacks>=5?18:12);
      }else if(fx.kind==='mityaSuperNova'){
        const R=34+88*p;c.globalAlpha=.96*a;c.shadowBlur=30;c.shadowColor='#bb66ff';c.strokeStyle='#f0d4ff';c.lineWidth=7;c.beginPath();c.arc(fx.x,fx.y,R,0,Math.PI*2);c.stroke();c.shadowBlur=0;
        for(let i=0;i<24;i++){const q=i*Math.PI*2/24+this.t*(i%2?1.4:-1.7),rr=20+R*(.4+.5*a);c.strokeStyle=i%3?'#b06cff':'#f6e5ff';c.lineWidth=2.5;c.beginPath();c.moveTo(fx.x+Math.cos(q)*rr,fx.y+Math.sin(q)*rr);c.lineTo(fx.x+Math.cos(q)*(rr+18),fx.y+Math.sin(q)*(rr+18));c.stroke();}
        c.strokeStyle='#c478ff';c.lineWidth=5;c.beginPath();c.moveTo(fx.x-70,fx.y);c.lineTo(fx.x+70,fx.y);c.moveTo(fx.x,fx.y-70);c.lineTo(fx.x,fx.y+70);c.stroke();
        c.font='34px system-ui';c.textAlign='center';c.fillText('⚡',fx.x,fx.y+11);burst('#d39aff',100,24);
      }else if(fx.kind==='airUltra'){
        // Воздухан 1000: крупная ударная волна, которая визуально проходит через всё поле.
        c.globalAlpha=.98*a;const maxX=1235;
        c.strokeStyle='#efffff';c.lineWidth=12;c.shadowBlur=26;c.shadowColor='#8fefff';c.beginPath();c.moveTo(fx.x+22,fx.y);c.bezierCurveTo(fx.x+190,fx.y-65,780,fx.y+55,maxX,fx.y);c.stroke();c.shadowBlur=0;
        c.strokeStyle='#a9edff';c.lineWidth=4;c.beginPath();c.moveTo(fx.x+15,fx.y-7);c.bezierCurveTo(fx.x+220,fx.y-92,790,fx.y+85,maxX,fx.y+4);c.stroke();
        for(let k=0;k<4;k++){const q=Math.sin(this.t*6+k)*.22;const yoff=(k-1.5)*17;c.strokeStyle=k%2?'#ffffff':'#b7f5ff';c.lineWidth=3;c.beginPath();c.moveTo(fx.x+35,fx.y+yoff);c.bezierCurveTo(350,fx.y+yoff-70*q,850,fx.y+yoff+70*q,maxX,fx.y+yoff);c.stroke();}
        for(let i=0;i<34;i++){const rr=35+i*24*p,q=this.t*2+i*.31;c.fillStyle=i%3?'#e6ffff':'#9befff';c.beginPath();c.arc(fx.x+rr,fx.y+Math.sin(q)*28,2+(i%4),0,Math.PI*2);c.fill();}
        c.font='38px system-ui';c.textAlign='center';c.fillText('🌪️',fx.x+44,fx.y-15);burst('#dcffff',90,20);
      }else if(fx.kind==='airShockwave'){
        const tx2=fx.tx??fx.x+300,ty2=fx.ty??fx.y;const R=28+60*p;c.globalAlpha=.9*a;c.strokeStyle='#e9ffff';c.lineWidth=6;c.beginPath();c.arc(tx2,ty2,R,0,Math.PI*2);c.stroke();c.strokeStyle='#9defff';c.lineWidth=2;c.beginPath();c.arc(tx2,ty2,R+15,0,Math.PI*2);c.stroke();for(let i=0;i<12;i++){const q=i*Math.PI*2/12+this.t*2.4;c.beginPath();c.moveTo(tx2+Math.cos(q)*10,ty2+Math.sin(q)*10);c.lineTo(tx2+Math.cos(q)*(R+8),ty2+Math.sin(q)*(R+8));c.stroke();}}
      c.restore();return;
    }
    if(fx.kind==='readableAttack'){
      const tx=fx.tx??fx.x,ty=fx.ty??fx.y;
      const cfg={
        yarik:['#43ff83','#c8ffd9'],vietnam:['#ffd16a','#dff0a0'],megakopilka:['#ffe05a','#fff2a8'],glavglav:['#b77cff','#e6cfff'],samsa:['#f6b64b','#fff0a6'],letopis:['#c8b08a','#fff4cf'],trikmobile:['#ff6b3d','#ffd09a'],kirpich:['#ffcc71','#fff2bd'],glovefreid:['#77d7ff','#ddf7ff'],zavod:['#ffc85b','#fff0b0'],ice_lulya:['#69dcff','#e8fcff'],prostrel:['#ff8ad8','#fff0fb'],saharoza:['#9cff63','#e7ffc9'],smololaz:['#5e3a57','#dca1ff'],griboed:['#a8ff66','#efffc7'],michaelkaiser:['#ff6c9d','#ffe0ec'],brotacho:['#d6a45a','#fff0bf'],snedzhik:['#b8f4ff','#f3fdff'],kolobot:['#8fd4ff','#e6f8ff'],kuronaranz:['#ff79d5','#d0fbff'],hologram:['#a891ff','#e4ddff'],igorround:['#ffab52','#fff0bd'],zhimasik:['#64eaff','#f4ffff'],sukhar:['#ffb0bc','#fff2f5'],hellhammer:['#ffd45a','#fff6b0'],freidjor:['#65f7ff','#efffff'],skubzik:['#79c8ff','#e8f7ff'],mne_normal:['#c59cff','#f0ddff'],shkurka:['#ffdc78','#fff4bf'],hiyoriyo:['#9fefff','#f1fdff'],solyanovo:['#ffffff','#dffcff'],flauery:['#ffcb5f','#fff2b0'],marmeladny:['#9dff55','#eaffc9'],gaster_green:['#50f0a3','#dcfff0'],tivi_man:['#d89bff','#f1e1ff'],mitya_genshing:['#a97aff','#eadcff'],vozduhan_1000:['#dffcff','#ffffff']}[fx.style]||['#ffffff','#ffffff'];
      const c1=cfg[0],c2=cfg[1],dx=tx-fx.x,dy=ty-fx.y,len=Math.hypot(dx,dy)||1;
      c.globalAlpha=.82*a;c.strokeStyle=c1;c.lineWidth=5;c.shadowBlur=14;c.shadowColor=c1;
      c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(tx,ty);c.stroke();c.shadowBlur=0;
      c.globalAlpha=.9*a;c.strokeStyle=c2;c.lineWidth=2;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(tx,ty);c.stroke();
      const head=14+16*p;c.globalAlpha=.95*a;c.fillStyle=c1;c.beginPath();c.arc(fx.x,fx.y,7+4*p,0,Math.PI*2);c.fill();
      c.strokeStyle=c2;c.lineWidth=3;c.beginPath();c.arc(tx,ty,head,0,Math.PI*2);c.stroke();
      for(let i=0;i<6;i++){const ang=i*Math.PI/3+this.t*2.2;const rr=head+5+4*Math.sin(this.t*6+i);c.fillStyle=i%2?c2:c1;c.beginPath();c.arc(tx+Math.cos(ang)*rr,ty+Math.sin(ang)*rr,2.5,0,Math.PI*2);c.fill();}
      c.restore();return;
    }else if(fx.kind==='readableImpact'){
      const cfg={electric:['#c77cff','#f1d7ff'],ice:['#79eaff','#effdff'],potato:['#ffc966','#fff0b7'],heal:['#78ffb0','#e0ffe9'],portal:['#58ff9a','#dcffea'],devour:['#b4ff61','#efffc9'],normal:['#ffffff','#d9e8ff']}[fx.type]||['#ffffff','#d9e8ff'];
      const r=18+46*p;c.globalAlpha=.9*a;c.strokeStyle=cfg[0];c.lineWidth=5;c.shadowBlur=18;c.shadowColor=cfg[0];c.beginPath();c.arc(fx.x,fx.y,r,0,Math.PI*2);c.stroke();c.shadowBlur=0;
      c.strokeStyle=cfg[1];c.lineWidth=2;for(let i=0;i<10;i++){const ang=i*Math.PI/5;const r1=8+p*18,r2=r1+10+8*a;c.beginPath();c.moveTo(fx.x+Math.cos(ang)*r1,fx.y+Math.sin(ang)*r1);c.lineTo(fx.x+Math.cos(ang)*r2,fx.y+Math.sin(ang)*r2);c.stroke();}
      c.globalAlpha=.9*a;c.fillStyle=cfg[1];c.beginPath();c.arc(fx.x,fx.y,4+5*p,0,Math.PI*2);c.fill();c.restore();return;
    }else if(fx.kind==='vfxImpact'){
      c.globalAlpha=.96*a;
      const rings=3;
      for(let i=0;i<rings;i++){
        const r=8+p*(28+i*12)+pulse*(2+i*1.5);
        c.globalAlpha=(.74-i*.16)*a;c.strokeStyle=i===0?c2:c1;c.lineWidth=i===0?4:2.5;
        c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
      }
      c.globalAlpha=.88*a;c.strokeStyle=c2;c.lineWidth=2.2;
      const n=(fx.style==='freidhor'||fx.style==='syrnik')?12:10;
      for(let i=0;i<n;i++){
        const ang=Math.PI*2*i/n+(fx.seed||0)*.17;
        const r=10+p*24,len=9+8*a;
        c.beginPath();c.moveTo(x+Math.cos(ang)*r,y+Math.sin(ang)*r);c.lineTo(x+Math.cos(ang)*(r+len),y+Math.sin(ang)*(r+len));c.stroke();
      }
      c.fillStyle=c2;c.globalAlpha=.85*a;c.beginPath();c.arc(x,y,4+5*p,0,Math.PI*2);c.fill();
      c.restore();return;
    }
    if(fx.kind==='vfxAccent'){
      c.globalAlpha=.9*a;
      const tx=fx.tx??x,ty=fx.ty??y;
      const ring=34+p*19+pulse*4;
      c.strokeStyle=c1;c.lineWidth=3.5;c.beginPath();c.arc(x,y,ring,0,Math.PI*2);c.stroke();
      c.globalAlpha=.52*a;c.strokeStyle=c2;c.lineWidth=1.7;c.beginPath();c.arc(x,y,ring+8,0,Math.PI*2);c.stroke();
      c.globalAlpha=.95*a;
      const sparks=(fx.style==='freidhor'||fx.style==='dich'||fx.style==='syrnik'||fx.style==='catgrush')?14:11;
      for(let i=0;i<sparks;i++){
        const ang=Math.PI*2*i/sparks+this.t*(fx.style==='denis'?.85:fx.style==='freidhor'?1.9:.5)+(fx.seed||0);
        const radius=ring+5+Math.sin(this.t*5+i)*3;
        const len=6+(i%3)*3;
        const sx=x+Math.cos(ang)*radius,sy=y+Math.sin(ang)*radius;
        c.fillStyle=i%2?c2:c1;c.save();c.translate(sx,sy);c.rotate(ang);c.beginPath();c.moveTo(0,-len);c.lineTo(len*.62,0);c.lineTo(0,len);c.lineTo(-len*.62,0);c.closePath();c.fill();c.restore();
      }
      c.globalAlpha=.88*a;c.strokeStyle=c2;c.lineWidth=2.7;
      if(fx.style==='dimasik'){
        c.beginPath();c.arc(x+18,y,10,-1.1,.9);c.stroke();c.beginPath();c.moveTo(x+22,y-9);c.lineTo(x+36,y);c.lineTo(x+22,y+9);c.stroke();
      }else if(fx.style==='kirieshka'){
        for(let i=0;i<3;i++){c.beginPath();c.arc(tx,ty,22+i*9,-1.25+i*.12,.36+i*.16);c.stroke();}
      }else if(fx.style==='freidhor'||fx.style==='syrnik'){
        for(let k=0;k<3;k++){c.beginPath();c.moveTo(x-30,y-14+k*14);c.lineTo(x-11,y+9-k*10);c.lineTo(x+4,y-14+k*7);c.lineTo(x+30,y+7-k*8);c.stroke();}
      }else if(fx.style==='kovsh'||fx.style==='dich'){
        for(let i=0;i<4;i++){const ox=(i-1.5)*12,oy=-10-i*5-p*30;c.fillStyle=i%2?c2:c1;c.beginPath();c.arc(x+ox,y+oy,4.2,0,Math.PI*2);c.fill();}
      }else if(fx.style==='sol'){
        c.beginPath();for(let i=0;i<=34;i++){const q=i/34*Math.PI*3.1,r=7+q*4.8*p;c.lineTo(x+Math.cos(q)*r,y+Math.sin(q)*r);}c.stroke();c.beginPath();c.arc(tx,ty-20,9+4*p,0,Math.PI*2);c.stroke();
      }else if(fx.style==='hammer'){
        c.beginPath();c.arc(x,y,30+13*p,-1.7,.95);c.stroke();c.beginPath();c.arc(x,y,42+15*p,-1.35,.6);c.stroke();c.beginPath();c.moveTo(x-22,y+17);c.lineTo(x+22,y-17);c.stroke();
      }else if(fx.style==='skullik'){
        c.beginPath();c.arc(x,y,28+14*p,Math.PI*.12,Math.PI*.88);c.stroke();c.beginPath();c.moveTo(x-28,y+9);c.quadraticCurveTo(x,y-13,x+28,y+9);c.stroke();
      }else if(fx.style==='misha'){
        for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(x+i*9,y+16);c.lineTo(x+i*7+7,y-18-p*10);c.stroke();}
      }else if(fx.style==='lev'||fx.style==='esp32'||fx.style==='catgrush'){
        c.beginPath();c.arc(x,y,22+40*p,0,Math.PI*2);c.stroke();c.beginPath();c.moveTo(x-20,y-20);c.lineTo(x+20,y+20);c.moveTo(x+20,y-20);c.lineTo(x-20,y+20);c.stroke();
      }else if(fx.style==='denis'){
        c.setLineDash([4,5]);c.beginPath();c.arc(x,y,28+15*p,0,Math.PI*2);c.stroke();c.setLineDash([]);
      }else if(fx.style==='daniil'){
        for(let i=0;i<5;i++){const yy=y-20+i*10;c.beginPath();c.moveTo(x-56+p*24,yy);c.lineTo(x-5+p*10,yy);c.stroke();}
      }
      // A compact luminous core keeps each attack readable even in a busy wave.
      c.globalAlpha=.95*a;c.fillStyle=c1;c.shadowBlur=16;c.shadowColor=c1;c.beginPath();c.arc(x,y,5+2.5*p,0,Math.PI*2);c.fill();c.shadowBlur=0;
    }
    c.restore();
  }

  findTarget(g,range){
    const bossReady=new Set(['vietnam','kirpich','ice_lulya','prostrel','michaelkaiser','brotacho','snedzhik','kolobot','kuronaranz','hologram','igorround']);
    return this.enemiesLive.filter(e=>{
      if(e.dead||e.row!==g.row||e.x<=g.x)return false;
      if(e.boss&&!bossReady.has(g.char))return e.bossDef?.id==='disco_ball_event';
      return e.x-g.x<=range;
    }).sort((a,b)=>(Number(b.capturedGuy)-Number(a.capturedGuy))||a.x-b.x)[0];
  }
  findMeleeTargetThroughOne(g,range){
    const enemies=this.enemiesLive.filter(e=>!e.dead&&e.row===g.row&&!e.flying&&e.x>g.x&&e.x-g.x<=range).sort((a,b)=>a.x-b.x);
    for(const e of enemies){
      const blockers=this.guys.filter(o=>!o.dead&&o.row===g.row&&o.id!==g.id&&o.x>g.x&&o.x<e.x).length;
      if(blockers<=1)return e;
      break;
    }
    return null;
  }
  updateLink(g,dmg,abilityMult=1){
    const other=this.guys.find(o=>o.char==='syrnik'&&o.id!==g.id&&!o.dead&&(o.row===g.row||o.col===g.col));if(!other)return;
    const horizontal=g.row===other.row;if((horizontal&&g.x>other.x)||(!horizontal&&g.y>other.y))return;if(this.t<(g.linkAt||0))return;g.linkAt=this.t+.18;
    const xMin=Math.min(g.x,other.x),xMax=Math.max(g.x,other.x),yMin=Math.min(g.y,other.y),yMax=Math.max(g.y,other.y);let zapped=0;const attackMeta={};
    for(const e of this.enemiesLive){if(e.dead)continue;const inLine=horizontal?(e.row===g.row&&e.x>xMin-18&&e.x<xMax+18&&Math.abs(e.y-g.y)<42):(Math.abs(e.x-g.x)<46&&e.y>yMin-18&&e.y<yMax+18);if(inLine&&this.t>=(e.syrnikHitAt||0)){this.hit(e,dmg*.14*abilityMult,'electric',true,g,attackMeta);e.syrnikHitAt=this.t+.24;this.pushEffect({kind:'linkZap',x:e.x,y:e.y,x1:g.x,y1:g.y,x2:other.x,y2:other.y,life:.18,max:.18});zapped++;}}
    this.pushEffect({kind:'link',x1:g.x,y1:g.y,x2:other.x,y2:other.y,life:.16,max:.16,zapped});
  }
  throwBoomerang(g,e,damage){const reach=Math.min(650,Math.max(280,Number(this.characters.find(x=>x.id===g.char)?.range)||650));this.projectiles.push({x:g.x+18,y:g.y-10,row:g.row,target:null,speed:480,damage, type:'boomerang',owner:g.id,life:4.2,returning:false,startX:g.x+18,maxX:g.x+18+reach,hitOut:new Set(),hitBack:new Set()});}
  chainHit(first,damage,owner=null){let current=first,seen=new Set(),hits=0,attackMeta={};while(current&&hits<5&&!seen.has(current.id)){seen.add(current.id);this.hit(current,damage*(1-hits*.13),'electric',true,owner,attackMeta);this.pushEffect({kind:'zap',x:current.x,y:current.y,life:.22,max:.22});hits++;current=this.enemiesLive.find(e=>!e.dead&&!seen.has(e.id)&&dist(e,current)<170);}}
  updateProjectiles(dt){
    for(const p of this.projectiles){
      if(p.startAt&&this.t<p.startAt)continue;
      if(p.type==='hellhammer'){
        const owner=this.guys.find(g=>g.id===p.owner);p.life-=dt;p.x+=(p.returning?-1:1)*p.speed*dt;const rows=new Set((p.rows||[p.row]).filter(r=>r>=0&&r<this.lanes));const hitSet=p.returning?p.hitBack:p.hitOut;const width=Number(p.radius)||168;
        for(const e of this.enemiesLive){if(e.dead||!rows.has(e.row)||hitSet.has(e.id))continue;if(Math.abs(e.x-p.x)<=width&&Math.abs(e.row-p.row)<=1){this.hit(e,30,'potato',true,owner,{skipMitya:true});hitSet.add(e.id);this.pushEffect({kind:'hellhammerHit',x:e.x,y:e.y,life:.28,max:.28});}}
        if(!p.returning&&p.x>=p.maxX){p.x=p.maxX;p.returning=true;this.pushEffect({kind:'hellhammerTurn',x:p.x,y:p.y,life:.5,max:.5});}
        if(p.returning&&p.x<=p.startX){p.x=p.startX;p.life=0;if(owner){owner.hammerActive=false;owner.atk=3;this.pushEffect({kind:'hellhammerReturn',x:p.x,y:p.y,life:.5,max:.5});}}continue;
      }
      if(p.type==='stormcloud'){
        p.life-=dt;const owner=this.guys.find(g=>g.id===p.owner);const e=this.enemiesLive.find(x=>x.id===p.target&&!x.dead);if(!e){p.life=0;continue;}const dx=e.x-p.x,dy=e.y-p.y,len=Math.hypot(dx,dy)||1;p.x+=dx/len*p.speed*dt;p.y+=dy/len*p.speed*dt;
        if(this.t>=(p.nextStrike||0)){const radius=Math.max(72,Number(p.radius)||72),attackMeta={mityaNoMultiplier:!!p.starBoosted};for(const near of this.enemiesLive){if(!near.dead&&Math.hypot(near.x-e.x,near.y-e.y)<=radius)this.hit(near,p.damage,'electric',true,owner,attackMeta);}p.nextStrike=this.t+.72;this.pushEffect({kind:'stormStrike',x:e.x,y:e.y,life:.3,max:.3,radius,purple:!!p.purple});}continue;
      }
      if(p.type==='granite'){
        p.life-=dt;
        p.age=(p.age||0)+dt;
        p.turnPhase=(p.turnPhase||0)+dt*(p.turnRate||3.5);
        const turn=Math.sin(p.turnPhase)*1.55;
        const base=Math.atan2(p.vy||0,p.vx||1);
        const ang=base+turn*dt*4.0;
        p.vx=Math.cos(ang);p.vy=Math.sin(ang);
        p.x+=p.vx*p.speed*dt;p.y+=p.vy*p.speed*dt;
        if(p.x<92||p.x>1188)p.vx*=-1;
        if(p.y<126||p.y>688)p.vy*=-1;
        const e=this.enemiesLive.find(x=>!x.dead&&Math.hypot(x.x-p.x,x.y-p.y)<24);
        if(e){this.areaHit(p.x,p.y,p.damage,p.radius||30,'potato');this.pushEffect({kind:'graniteBoom',x:p.x,y:p.y,life:.42,max:.42});p.life=0;}
        continue;
      }

      if(p.type==='shrapnel'){p.life-=dt;p.vx=p.vx||0;p.vy=p.vy||0;p.x+=p.vx*p.speed*dt;p.y+=p.vy*p.speed*dt;const l=this.lanes*100+120;if(p.x<90||p.x>1190){p.vx*=-1;p.bounce=(p.bounce||0)+1;}if(p.y<125||p.y>690){p.vy*=-1;p.bounce=(p.bounce||0)+1;}for(const e of this.enemiesLive){if(e.dead||p.hitIds.includes(e.id))continue;if(Math.hypot(e.x-p.x,e.y-p.y)<Math.max(22,Number(e.hitRadius)||22)){this.hit(e,p.damage,'normal',true,this.guys.find(g=>g.id===p.owner));p.hitIds.push(e.id);p.bounce=(p.bounce||0)+1;if(p.bounce>=3)p.life=0;}}continue;}
      if(p.type==='bounce'){
        p.life-=dt;
        const e=this.enemiesLive.find(x=>x.id===p.target&&!x.dead);
        if(!e){p.life=0;continue;}
        const dx=e.x-p.x,dy=e.y-p.y,len=Math.hypot(dx,dy)||1;
        p.x+=dx/len*p.speed*dt;p.y+=dy/len*p.speed*dt;
        if(Math.hypot(e.x-p.x,e.y-p.y)<(Number(e.hitRadius)||28)){
          if(!p.hitIds.includes(e.id)){this.hit(e,p.damage,'normal',true,this.guys.find(g=>g.id===p.owner));p.hitIds.push(e.id);}
          if((p.bounces||0)>0){
            const next=this.enemiesLive.filter(x=>!x.dead&&!x.boss&&!p.hitIds.includes(x.id)&&Math.hypot(x.x-e.x,x.y-e.y)<260).sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y))[0];
            if(next){p.target=next.id;p.row=next.row;p.damage*=.72;p.speed=560;p.bounces--;p.x=e.x;p.y=e.y;this.pushEffect({kind:'bounceJump',x:e.x,y:e.y,tx:next.x,ty:next.y,life:.26,max:.26});continue;}
          }
          p.life=0;
        }
        continue;
      }
      if(p.type==='boomerang'){
        const dir=p.returning?-1:1; p.x+=p.speed*dir*dt; p.life-=dt;
        const hitSet=p.returning?p.hitBack:p.hitOut;
        for(const e of this.enemiesLive){if(e.dead||e.row!==p.row||hitSet.has(e.id))continue;if(Math.abs(e.x-p.x)<Math.max(30,Number(e.hitRadius)||30)){this.hit(e,p.damage,'normal');hitSet.add(e.id);}}
        if(!p.returning&&p.x>=p.maxX){p.returning=true;}
        if(p.returning&&p.x<=p.startX)p.life=0;
        continue;
      }
      if(!p.target){
        p.life-=dt;
        p.x+=p.speed*dt;
        if(p.curve){p.age=(p.age||0)+dt;p.baseY=p.baseY??p.y;p.y=p.baseY+Math.sin((p.age*(p.curveFreq||3.5))+(p.curvePhase||0))*p.curveAmp;}
        p.hitIds=p.hitIds||[];

        // Boss projectiles can hit plants; forward plant projectiles (including Zhimasik)
        // must collide with enemies on their lane as they cross them.
        if(p.hitGuys){
          for(const g of this.guys){
            if(g.dead||g.invulnerable||p.hitIds.includes(g.id))continue;
            if(Math.hypot(g.x-p.x,g.y-p.y)<30){
              this.damageGuy(g,p.damage);
              p.hitIds.push(g.id);
              this.pushEffect({kind:'bossCurveHit',x:g.x,y:g.y,life:.22,max:.22});
            }
          }
        }else if(Number.isFinite(p.row)){
          const hitType=p.type==='electric'?'electric':p.type==='ice'?'ice':p.type==='potato'?'potato':'normal';
          for(const e of this.enemiesLive){
            if(e.dead||((e.boss)&&!['uv','electric'].includes(p.type))||e.row!==p.row||p.hitIds.includes(e.id))continue;
            if(Math.abs(e.x-p.x)<Math.max(26,Number(e.hitRadius)||26)){
              this.hit(e,p.damage,hitType,true,this.guys.find(g=>g.id===p.owner));
              p.hitIds.push(e.id);
              this.pushEffect({kind:'multiShotHit',x:e.x,y:e.y,life:.18,max:.18,type:hitType});
              const hitOwner=this.guys.find(g=>g.id===p.owner);
              this.pushEffect({kind:'readableImpact',x:e.x,y:e.y,style:hitOwner?.char||'generic',type:hitType,life:.34,max:.34});
            }
          }
        }
        if(p.returning&&p.startX!==undefined&&p.x<=p.startX)p.life=0;
        continue;
      }
      const e=this.enemiesLive.find(x=>x.id===p.target&&!x.dead);if(!e){p.life-=dt;continue}
      if(p.curve){
        p.curveAge=(p.curveAge||0)+dt;
        const dx=e.x-p.x,dy=e.y-p.y,l=Math.hypot(dx,dy)||1;
        const nx=-dy/l,ny=dx/l;
        const wobble=Math.sin(p.curveAge*(p.curveFreq||3.2)+(p.curvePhase||0))*(p.curveAmp||82)+Math.sin(p.curveAge*(p.curveFreq2||5.1)+(p.curvePhase2||1.4))*(p.curveAmp2||24);
        const tx=e.x+nx*wobble,ty=e.y+ny*wobble;
        const cdx=tx-p.x,cdy=ty-p.y,cl=Math.hypot(cdx,cdy)||1;
        p.x+=cdx/cl*p.speed*dt;p.y+=cdy/cl*p.speed*dt;
        if(Math.hypot(e.x-p.x,e.y-p.y)<(Number(e.hitRadius)||32)){
          if(!p.hitIds.includes(e.id)){
            const hitType=p.type==='electric'?'electric':p.type==='ice'?'ice':p.type==='potato'?'potato':'normal';
            this.hit(e,p.damage,hitType);
            if(p.type==='ice'){e.slowUntil=Math.max(e.slowUntil||0,this.t+7);e.slowFactor=0.18;}
            if(p.stun)e.stunUntil=Math.max(e.stunUntil||0,this.t+p.stun);
            this.pushEffect({kind:'readableImpact',x:e.x,y:e.y,style:this.guys.find(g=>g.id===p.owner)?.char||'generic',type:hitType,life:.34,max:.34});
            p.hitIds.push(e.id);
          }
          p.life=0;
        }
      }else{
        const dx=e.x-p.x,dy=e.y-p.y,l=Math.hypot(dx,dy)||1;p.x+=dx/l*p.speed*dt;p.y+=dy/l*p.speed*dt;
        if(Math.hypot(e.x-p.x,e.y-p.y)<(Number(e.hitRadius)||24)){if(!p.hitIds.includes(e.id)){const hitType=p.type==='electric'?'electric':p.type==='ice'?'ice':p.type==='potato'?'potato':'normal';this.hit(e,p.damage,hitType,true,this.guys.find(g=>g.id===p.owner));if(p.stun)e.stunUntil=Math.max(e.stunUntil||0,this.t+p.stun);this.pushEffect({kind:'readableImpact',x:e.x,y:e.y,style:this.guys.find(g=>g.id===p.owner)?.char||'generic',type:hitType,life:.34,max:.34});p.hitIds.push(e.id);}p.life=0;}
      }
      p.life-=dt;
    }
  }

  updateEnemies(dt){
    for(const e of this.enemiesLive){
      if(e.dead)continue;
      if(e.verityMichael){
        if(e.hp<=0){e.dead=true;continue;}
        e.x+=35*dt;e.y=205+e.row*100;
        if(e.x>=1125){
          const boss=this.enemiesLive.find(x=>x.boss&&x.bossDef?.id==='verity'&&!x.dead);
          if(boss){boss.verityHatUntil=this.t+3;for(const foe of this.enemiesLive)if(!foe.dead&&!foe.boss)foe.boost=Math.max(foe.boost||1,1.65);this.pushText({x:640,y:112,text:'🎩 ВЕРИТИ НАДЕВАЕТ ШЛЯПУ · БОРОВЫ УСКОРЕНЫ!',life:1.3,max:1.3});this.pushEffect({kind:'bossFun',variant:'verityHat',x:boss.x,y:boss.y,life:1.3,max:1.3});}
          e.dead=true;continue;
        }
        continue;
      }
      if(e.discoHunter){
        if(e.hp<=0){e.dead=true;continue;}
        if(e.stunUntil>this.t){continue;}
        const ballX=Number(e.discoBallX)||860;
        if(e.x>ballX+8){
          e.x-=35*dt;
          e.y=205+e.row*100;
          continue;
        }
        const ball=this.enemiesLive.find(x=>x.boss&&x.id===e.discoBossId&&!x.dead);
        if(ball){
          for(const g of this.guys)if(!g.dead&&g.row===e.row&&!g.invulnerable)g.stunUntil=Math.max(g.stunUntil||0,this.t+3);
          this.pushEffect({kind:'bossFun',variant:'discoLineStun',x:e.x,y:e.y,row:e.row,life:1.5,max:1.5});
          this.pushText({x:640,y:114,text:`💥 ДИСКО-ВСПЫШКА: ЛИНИЯ ${e.row+1} ОГЛУШЕНА НА 3с`,life:1.4,max:1.4});
          for(const fx of this.effects)if(fx.kind==='discoSmallBall'&&fx.id===e.discoBallId)fx.life=0;
        }
        e.dead=true;
        continue;
      }
      if(e.gasterWave){e.x+=e.speed*dt;e.life-=dt;if(e.life<=0||e.x>1230){e.dead=true;continue;}for(const foe of this.enemiesLive){if(foe.dead||foe.boss||foe.gasterWave||e.hitIds.includes(foe.id))continue;if(Math.abs(foe.x-e.x)<40&&foe.row===e.row){e.hitIds.push(foe.id);if(Math.random()<.38){foe.x=Math.min(1200,foe.x+92);this.pushEffect({kind:'bossFun',variant:'gasterPush',x:foe.x,y:foe.y,life:.35,max:.35});}}}continue;}
      if(e.capturedGuy){
        if(e.hp<=0){e.dead=true;continue;}
        if(e.stunUntil>this.t){this.pushEffect({kind:'stunPulse',x:e.x,y:e.y,life:.05,max:.05});continue;}
        const boss=this.enemiesLive.find(x=>x.boss&&x.id===e.bossId&&!x.dead);
        if(boss&&e.x>=1132){
          const heal=Math.round(boss.maxHp*.10);
          boss.hp=Math.min(boss.maxHp,boss.hp+heal);
          e.dead=true;
          this.pushText({x:boss.x,y:boss.y-76,text:'+10% HP · ПОГЛОЩЕНО',life:1.5,max:1.5});
          this.pushEffect({kind:'bossFun',variant:'c137Absorb',x:e.x,y:e.y,bossX:boss.x,bossY:boss.y,life:1.1,max:1.1});
          continue;
        }
        const plant=this.guys.filter(g=>!g.dead&&!g.temp&&!g.anchorId&&g.row===e.row&&g.x>e.x+44&&g.x<1140).sort((a,b)=>a.x-b.x)[0];
        if(plant){
          const stopX=Math.max(e.x,plant.x-58);
          if(e.x<stopX){
            e.x=Math.min(stopX,e.x+20*dt);
            e.y=205+e.row*100;
            e.eatTargetId=null;
            continue;
          }
          e.x=stopX;
          e.eatTargetId=plant.id;
          e.eatCooldownAt=Number(e.eatCooldownAt)||0;
          if(this.t>=e.eatCooldownAt){
            const dealt=this.damageGuy(plant,Math.max(12,Number(e.eatDamage)||20));
            e.eatCooldownAt=this.t+.75;
            this.pushEffect({kind:'bossFun',variant:'c137Eat',x:plant.x,y:plant.y,life:.32,max:.32});
            if(dealt>0)this.pushText({x:plant.x,y:plant.y-34,text:`-${Math.round(dealt)}`,life:.42,max:.42});
          }
          continue;
        }
        e.eatTargetId=null;
        e.x+=20*dt;e.y=205+e.row*100;
        continue;
      }
      if(e.thrownGuy){e.life-=dt;if(e.life<=this.t){e.dead=true;this.pushEffect({kind:'bossFun',variant:'herculesDrop',x:e.x,y:e.y,life:.5,max:.5});}continue;}
      if(e.packCopy){e.x-=35*dt;if(e.x<120)e.dead=true;else{const g=this.guys.filter(x=>!x.dead&&x.row===e.row&&Math.abs(x.x-e.x)<48)[0];if(g)this.damageGuy(g,12*dt);}continue;}
      if(e.dottoreClone){e.atk-=dt;if(e.atk<=0){e.atk=.95;const g=this.guys.filter(x=>!x.dead&&x.row===e.row).sort((a,b)=>b.x-a.x)[0];if(g)this.damageGuy(g,e.damage);this.pushEffect({kind:'bossFun',variant:'dottoreCloneShot',x:e.x,y:e.y,tx:g?.x,ty:g?.y,life:.35,max:.35});}continue;}
      if(e.radioactive&&e.radioUntil>this.t&&this.t>=(e.radioTickAt||0)){e.radioTickAt=this.t+.55;e.hp-=Math.max(5,e.maxHp*.012);this.pushEffect({kind:'radiationTick',x:e.x,y:e.y,life:.18,max:.18});if(e.hp<=0&&!e.dead){this.killEnemy(e);continue;}}
      const poisonZone=this.marmeladPoisonCells.find(z=>z.until>this.t&&z.row===e.row&&z.col===clamp(Math.floor((e.x-105)/112),0,this.cols-1));if(poisonZone){if(this.t>=(e.poisonTickAt||0)){e.poisonTickAt=this.t+.55;e.hp-=poisonZone.damage;this.pushEffect({kind:'bossFun',variant:'marmeladTick',x:e.x,y:e.y,life:.18,max:.18});if(e.hp<=0&&!e.dead){this.killEnemy(e);continue;}}}
      const d=e.boss?e.bossDef:this.enemies.find(x=>x.id===e.type);
      if(!d)continue;

      if(this.global.fireUntil>this.t){
        e.burnUntil=this.global.fireUntil;
        const burnDps=e.boss?9:22;
        e.hp-=burnDps*dt;
        if(Math.random()<dt*1.35)this.pushEffect({kind:'fire',x:e.x,y:e.y,life:.25,max:.25});
        if(e.hp<=0&&!e.dead){this.killEnemy(e);continue;}
      }

      if(e.boss){this.updateBoss(e,dt);continue;}
      if(d.robot&&e.disabledUntil>this.t){e.atk=0;continue;}
      const salt=this.saltZones.find(z=>z.until>this.t&&z.row===e.row&&Math.abs(e.x-(161+z.col*112))<56);
      if(salt){if(salt.trapArmed&&!e.charmed&&!e.boss){e.charmed=true;e.charmUntil=this.t+7;e.dir=-1;this.pushEffect({kind:'saltTrapConvert',x:e.x,y:e.y,life:.6,max:.6});}if(!e.charmed){e.stunUntil=this.t+.12;this.pushEffect({kind:'saltLock',x:e.x,y:e.y,life:.06,max:.06});continue;}}
      if(e.stunUntil>this.t){this.pushEffect({kind:'stunPulse',x:e.x,y:e.y,life:.05,max:.05});continue;}
      if(d.teleport){e.teleportAt=e.teleportAt||this.t+Number(d.teleportEvery||4);if(this.t>=e.teleportAt){e.teleportAt=this.t+Number(d.teleportEvery||4);e.row=Math.floor(Math.random()*this.lanes);e.y=205+e.row*100;this.pushEffect({kind:'enemyTeleport',x:e.x,y:e.y,life:.45,max:.45});}}
      if(d.spawner==='chicken'){e.spawnAt=e.spawnAt||this.t+3.5;if(this.t>=e.spawnAt){e.spawnAt=this.t+5.5;this.spawnEnemy('chicken',e.row,1);}}
      if(d.piano){e.pianoAt=e.pianoAt||this.t+4.5;if(this.t>=e.pianoAt){e.pianoAt=this.t+5.5;const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols),g=this.cells[r]?.[c];if(g&&!g.dead&&!g.invulnerable)this.damageGuy(g,32);this.pushEffect({kind:'piano',x:159+c*112,y:205+r*100,life:.6,max:.6});}}
      if(d.shield&&e.shield<=0){e.shield=Math.min(Number(d.shield)*1.15,Math.max(45,e.maxHp*.22));}
      if(d.rage&&e.hp/e.maxHp<.45)e.boost=Math.max(e.boost||1,1+Number(d.rage));
      if(d.fear&&Math.random()<dt*.05){const tg=this.guys.filter(g=>!g.dead&&!g.invulnerable);const g=tg[Math.floor(Math.random()*tg.length)];if(g){g.hiddenUntil=this.t+.9;this.pushEffect({kind:'fear',x:g.x,y:g.y,life:.45,max:.45});}}
      if(d.poison){const target=this.cells[e.row]?.find?.(g=>g&&!g.dead&&Math.abs(g.x-e.x)<55);if(target&&e.atk<=0){target.poisonUntil=this.t+5;}}
      if(d.disco&&this.discoRaveUntil>this.t){if(d.disco==='dance')e.boost=Math.max(e.boost||1,1.55);if(d.disco==='shieldTrail')e.auraUntil=this.t+.4;if(d.disco==='sing'&&e.atk<=0&&Math.random()<.18){const gs=this.guys.filter(g=>!g.dead);const g=gs[Math.floor(Math.random()*gs.length)];if(g)g.stunUntil=this.t+1.6;}if(d.disco==='mic'){}}
      if(d.boombox&&e.atk<=0&&Math.random()<dt*.05){this.discoRaveUntil=this.t+10;this.pushText({x:640,y:135,text:'🪩 РЕЙВ! БОРОВЫ ПОЛУЧИЛИ БАФФЫ',life:2.2,max:2.2});this.pushEffect({kind:'rave',x:640,y:360,life:1.4,max:1.4});this.audio.sfx('rave');}
      if(d.jump&&e.x>650&&Math.random()<dt*.08){e.x=Math.min(1160,e.x-120);this.pushEffect({kind:'enemyJump',x:e.x,y:e.y,life:.35,max:.35});}
      if(d.hanging){e.hangingUntil=e.hangingUntil||this.t+2.5;if(this.t<e.hangingUntil)continue;e.hanging=false;e.baseSpeed=Math.max(18,d.speed);}
      if(d.wizard&&Math.random()<dt*.035){const pool=this.guys.filter(g=>!g.dead&&!g.temp);if(pool.length>=2){const a=pool[Math.floor(Math.random()*pool.length)],b=pool.find(x=>x!==a);if(a&&b){const rx=a.row,cy=a.col,ax=a.x,ay=a.y;a.row=b.row;a.col=b.col;a.x=b.x;a.y=b.y;b.row=rx;b.col=cy;b.x=ax;b.y=ay;this.cells[a.row][a.col]=a;this.cells[b.row][b.col]=b;this.pushEffect({kind:'enemyWizard',x:e.x,y:e.y,life:.6,max:.6});}}}
      if(d.hazard==='meat'){const c=clamp(Math.floor((e.x-105)/112),0,this.cols-1);this.blockedUntil[e.row][c]=Math.max(this.blockedUntil[e.row][c],this.t+.6);}

      if(d.teleportOnce&&!e.teleportedOnce&&e.x<900){e.teleportedOnce=true;e.x=1180;this.pushEffect({kind:'enemyTeleport',x:e.x,y:e.y,life:.5,max:.5});}
      if(d.fatAura){for(const o of this.enemiesLive)if(o!==e&&!o.dead&&dist(o,e)<150)o.boost=Math.max(o.boost||1,1.15);}
      if(d.splitter&&e.hp<e.maxHp*.5&&!e.splitDone){e.splitDone=true;this.spawnEnemy('chicken',e.row,1);this.spawnEnemy('chicken',e.row,1);}
      if(d.propane&&e.hp<e.maxHp*.35&&!e.propaneArmed){e.propaneArmed=true;e.explodeAt=this.t+3;this.pushEffect({kind:'mineFlash',x:e.x,y:e.y,life:.7,max:.7});}
      if(d.slam&&e.atk<=0&&e.x<760){const r=e.row;for(const g of this.guys)if(!g.dead&&Math.abs(g.row-r)<=1&&Math.abs(g.x-e.x)<220&&!g.invulnerable)this.damageGuy(g,18);e.atk=4;this.pushEffect({kind:'bossQuake',x:e.x,y:e.y,life:.65,max:.65});}
      if(d.magic&&!e.magicUsed&&e.x<850){e.magicUsed=true;for(const foe of this.enemiesLive)if(!foe.dead&&!foe.boss&&Math.abs(foe.row-e.row)<=1)foe.boost=Math.max(foe.boost||1,1.2);this.pushEffect({kind:'bossEcho',x:e.x,y:e.y,life:.6,max:.6});}
      if(d.rollerImmunity&&this.discoRaveUntil>this.t){for(const foe of this.enemiesLive)if(!foe.dead&&foe!==e&&foe.row===e.row&&foe.x<e.x)foe.auraUntil=this.t+.3;}
      if(d.micAttack&&this.discoRaveUntil>this.t&&e.atk<=0){const targets=this.guys.filter(g=>!g.dead&&!g.invulnerable);const g=targets[Math.floor(Math.random()*Math.max(1,targets.length))];if(g){const q=Math.max(.35,1-Math.abs(g.x-e.x)/600);this.damageGuy(g,Math.round(10+26*q));this.pushEffect({kind:'soundWave',x:e.x,y:e.y,tx:g.x,ty:g.y,life:.45,max:.45});}e.atk=2.8;}
      if(d.poisonPool&&Math.random()<dt*.12){const c=clamp(Math.floor((e.x-105)/112),0,this.cols-1);this.blockedUntil[e.row][c]=Math.max(this.blockedUntil[e.row][c],this.t+2.4);}
      if(d.antReveal)e.revealed=e.revealed||e.x<161+4*112;
      if(d.onlyPotatoCounter&&e.stunUntil>this.t)e.armor=0;
      if(d.healer){for(const o of this.enemiesLive){if(o!==e&&!o.dead&&dist(o,e)<(d.healRange||110))o.hp=Math.min(o.maxHp,o.hp+(d.heal||8)*dt);}}
      if(e.charmed){
        const target=this.enemiesLive.filter(o=>o!==e&&!o.dead&&!o.charmed&&!o.boss&&o.row===e.row&&o.x<e.x-10&&o.x>e.x-180).sort((a,b)=>b.x-a.x)[0];
        e.atk-=dt;if(target&&e.atk<=0){const friendlyDamage=Math.max(10,Math.min(32,Math.round((d.damage||20)*0.7)));this.hit(target,friendlyDamage,'charm',false);e.atk=d.attackCooldown||1.05;this.pushEffect({kind:'charmHit',x:target.x,y:target.y,life:.2,max:.2});}
        e.x-=e.baseSpeed*.82*dt;if(this.t>e.charmUntil||e.x<45){e.charmed=false;e.dir=-1;}continue;
      }
      e.atk-=dt;
      if(e.boost>1&&this.level.hazard!=='neonPulse'&&this.level.hazard!=='stadiumRush')e.boost=1;
      if((this.level.hazard==='neonPulse'||this.level.hazard==='stadiumRush')&&this.t>this.hazardFlashUntil)e.boost=1;
      const g=this.cells[e.row]?.reduce((best,x)=>{if(!x||x.dead)return best;const gd=this.characters.find(c=>c.id===x.char);if(gd?.nonBlocking)return best;return x.x<e.x+18?x:best;},null);
      let rangedAttack=false;
      if(d.ranged){
        const target=this.enemiesLiveToGuy(e);
        const inRange=!!target&&Math.abs(e.x-target.x)<=Math.min(d.range||250,250);
        rangedAttack=inRange;
        if(inRange&&e.atk<=0){
          const rangedDamage=Math.max(1,Math.min(10,d.damage));
          this.damageGuy(target,rangedDamage);
          target.hitFlashUntil=this.t+.08;
          this.audio.sfx('gunshot');
          this.pushEffect({kind:'shot',x:e.x,y:e.y,tx:target.x,ty:target.y,life:.16,max:.16});
          e.atk=d.attackCooldown||2.4;
        }
      }
      if(!rangedAttack&&g&&!d.flying&&Math.abs(e.x-g.x)<55){
        if(g.char==='megakopilka'&&!g.dead){const reward=Math.min(500,Math.max(0,Math.round(g.storedPills||0)));this.pills+=reward;this.pop(g.x,g.y-34,`+${reward} 💊`);this.pushEffect({kind:'bankOpen',x:g.x,y:g.y,life:.8,max:.8});g.dead=true;this.cells[g.row][g.col]=null;continue;}
        if(e.atk<=0){let dmg=e.damage;if(d.burn)dmg*=1.1;this.damageGuy(g,dmg);e.atk=d.attackCooldown||1;if(d.burn)g.burnUntil=this.t+2;this.audio.sfx(`enemy_${e.type}`);}
      }else if(!rangedAttack){
        const slow=(this.global.iceUntil>this.t||e.slowUntil>this.t)?(e.slowFactor||0.38):1;const oilZone=this.oilCells.filter(o=>o.until>this.t&&o.row===e.row&&o.col===clamp(Math.floor((e.x-105)/112),0,this.cols-1)).sort((a,b)=>Number(a.slowFactor||.52)-Number(b.slowFactor||.52))[0];const oilSlow=oilZone?Number(oilZone.slowFactor||.52):1;e.x-=e.baseSpeed*(e.boost||1)*slow*oilSlow*dt;
      }
      if(d.chaos&&Math.random()<dt*.05){e.row=clamp(e.row+(Math.random()<.5?-1:1),0,this.lanes-1);e.y=205+e.row*100;}
      if(d.steal&&e.x<120){const steal=Math.min(40,this.pills);this.pills-=steal;if(steal>0)this.pop(e.x,e.y-30,`-${steal}`);}
      if(d.explode&&this.t>e.explodeAt&&!e.dead){this.areaHit(e.x,e.y,d.explodeDamage,160,'explosion');e.dead=true;}
    }
  }
  updateLateBossFun(e){
    if(!e||e.dead)return;
    const world=Number(e.bossDef?.world||0);
    if(world<5||world===6||world===7)return;
    const gap1=Math.max(10.5,13.5-e.phase*.8), gap2=Math.max(12,15.5-e.phase*.9);
    if(!Number.isFinite(e.funAttackAt))e.funAttackAt=this.t+8.5;
    if(!Number.isFinite(e.funAttack2At))e.funAttack2At=this.t+14.5;
    if(this.t>=e.funAttackAt){
      e.funAttackAt=this.t+gap1;
      this.bossFunAttack(e,0);
    }
    if(e.phase>=2&&this.t>=e.funAttack2At){
      e.funAttack2At=this.t+gap2;
      this.bossFunAttack(e,1);
    }
  }
  bossFunAttack(e,slot){
    const world=Number(e.bossDef?.world||0), phase=e.phase||1;
    const cell=(r,c)=>({x:159+c*112,y:205+r*100});
    const nearest=(r)=>this.guys.filter(g=>!g.dead&&!g.invulnerable&&g.row===r).sort((a,b)=>b.x-a.x)[0];
    const randomRC=()=>[Math.floor(Math.random()*this.lanes),Math.floor(Math.random()*this.cols)];
    const pts=[]; const hitCell=(r,c,dmg)=>{const g=this.cells[r]?.[c];if(g&&!g.dead&&!g.invulnerable)this.damageGuy(g,dmg);};
    const screenPulse=()=>this.pushEffect({kind:'bossPulse',x:e.x,y:e.y,life:.42,max:.42});
    if(world===5){
      if(slot===0){
        for(let i=0;i<4;i++){const [r,c]=randomRC();pts.push({...cell(r,c),row:r,col:c});this.blockedUntil[r][c]=this.t+3.2;hitCell(r,c,28+phase*5);}
        this.pushEffect({kind:'bossFun',variant:'queenFeast',points:pts,life:1.15,max:1.15});
        this.pushText({x:640,y:115,text:'🍰 КОРОЛЕВСКИЙ ПИР! ВСЁ ЛИПНЕТ!',life:1.25,max:1.25});screenPulse();
      }else{
        const r=Math.floor(Math.random()*this.lanes),g=nearest(r);if(g){this.damageGuy(g,46+phase*8);g.slowUntil=Math.max(g.slowUntil||0,this.t+2.6);}
        this.pushEffect({kind:'bossFun',variant:'queenRoll',x:1160,y:205+r*100,row:r,life:1.15,max:1.15});
      }
    }else if(world===6){
      if(slot===0){
        for(let i=0;i<5;i++){const [r,c]=randomRC();pts.push({...cell(r,c),row:r,col:c});this.blockedUntil[r][c]=this.t+3.1;hitCell(r,c,25+phase*5);}
        this.pushEffect({kind:'bossFun',variant:'cubeRain',points:pts,life:1.15,max:1.15});
        this.pushText({x:640,y:115,text:'🧊 КУБИЧЕСКИЙ ДОЖДЬ! ПАДЕНИЕ НАЧАЛОСЬ!',life:1.25,max:1.25});screenPulse();
      }else{
        const col=Math.floor(Math.random()*this.cols),rows=[];for(let i=0;i<3;i++){const r=(Math.floor(Math.random()*this.lanes)+i)%this.lanes;rows.push(r);const g=nearest(r);if(g)this.damageGuy(g,38+phase*7);}
        for(let r=0;r<this.lanes;r++)this.blockedUntil[r][col]=this.t+2.6;
        this.pushEffect({kind:'bossFun',variant:'cubeLaser',x:159+col*112,col,rows,life:1.05,max:1.05});screenPulse();
      }
    }else if(world===8){
      if(slot===0){
        const pool=this.guys.filter(g=>!g.dead&&!g.temp);const chosen=pool.sort(()=>Math.random()-.5).slice(0,Math.min(4,pool.length));
        for(const g of chosen){g.hiddenUntil=this.t+1.6;this.damageGuy(g,24+phase*5);pts.push({x:g.x,y:g.y});}
        this.pushEffect({kind:'bossFun',variant:'verityPopup',points:pts,life:1.25,max:1.25});
        this.pushText({x:640,y:115,text:'🙂 ВЕРИТИ: «ПОЛЕ ИСПРАВЛЕНО!» — НЕПРАВДА',life:1.3,max:1.3});screenPulse();
      }else{
        const pool=this.guys.filter(g=>!g.dead&&!g.temp);const chosen=pool.sort(()=>Math.random()-.5).slice(0,Math.min(2,1+phase%2));
        for(const g of chosen){g.hiddenUntil=this.t+1.05;this.damageGuy(g,36+phase*6);pts.push({x:g.x,y:g.y});}
        this.pushEffect({kind:'bossFun',variant:'verityUndo',points:pts,life:1.15,max:1.15});
      }
    }else if(world===9){
      if(slot===0){
        for(let i=0;i<4;i++){const r=(Math.floor(Math.random()*this.lanes)+i)%this.lanes;this.projectiles.push({x:1205,y:205+r*100,row:r,speed:-600,damage:30+phase*6,type:'bossGhost',life:3.0,hitIds:[],hitGuys:true});pts.push({x:1205,y:205+r*100});}
        this.pushEffect({kind:'bossFun',variant:'pacGhosts',points:pts,life:1.1,max:1.1});screenPulse();
      }else{
        const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols),g=nearest(r);if(g)this.damageGuy(g,42+phase*7);this.blockedUntil[r][c]=this.t+2.4;
        this.pushEffect({kind:'bossFun',variant:'pacMunch',x:159+c*112,y:205+r*100,row:r,col:c,life:1.1,max:1.1});
      }
    }else if(world===10){
      if(slot===0){
        for(let i=0;i<4;i++){const [r,c]=randomRC();pts.push({...cell(r,c),row:r,col:c});this.blockedUntil[r][c]=this.t+3.1;hitCell(r,c,30+phase*6);}
        this.pushEffect({kind:'bossFun',variant:'acidFirework',points:pts,life:1.15,max:1.15});
        this.pushText({x:640,y:115,text:'☢ КИСЛОТНЫЙ ФЕЙЕРВЕРК!',life:1.25,max:1.25});screenPulse();
      }else{
        const r=Math.floor(Math.random()*this.lanes),g=nearest(r);if(g)this.damageGuy(g,48+phase*8);
        for(const other of this.guys.filter(x=>!x.dead&&!x.invulnerable&&x.row===r).slice(0,2))this.damageGuy(other,18+phase*3);
        this.pushEffect({kind:'bossFun',variant:'beetleLeap',x:700,y:205+r*100,row:r,life:1.15,max:1.15});
      }
    }else if(world===11){
      if(slot===0){
        const rows=[...new Set([Math.floor(Math.random()*this.lanes),Math.floor(Math.random()*this.lanes),Math.floor(Math.random()*this.lanes),Math.floor(Math.random()*this.lanes)])];
        for(const r of rows){const g=nearest(r);if(g)this.damageGuy(g,34+phase*7);pts.push({x:1160,y:205+r*100,row:r});}
        this.pushEffect({kind:'bossFun',variant:'dragonFan',points:pts,life:1.15,max:1.15});
        this.pushText({x:640,y:115,text:'🔥 ДРАКОН: ВЕЕР ИЗ ПЛАМЕНИ!',life:1.25,max:1.25});screenPulse();
      }else{
        for(let i=0;i<3;i++){const [r,c]=randomRC();this.blockedUntil[r][c]=this.t+3.0;hitCell(r,c,24+phase*5);pts.push({...cell(r,c),row:r,col:c});}
        this.pushEffect({kind:'bossFun',variant:'portalRing',points:pts,life:1.15,max:1.15});
      }
    }else if(world===12){
      if(slot===0){
        for(let i=0;i<4;i++){const [r,c]=randomRC();const g=this.cells[r][c];if(g&&!g.dead&&!g.invulnerable)this.damageGuy(g,28+phase*5);pts.push({...cell(r,c),row:r,col:c});}
        this.pushEffect({kind:'bossFun',variant:'labMix',points:pts,life:1.15,max:1.15});
        this.pushText({x:640,y:115,text:'🧪 Дотторе: ЛАБОРАТОРНЫЙ МИКС!',life:1.25,max:1.25});screenPulse();
      }else{
        const active=this.enemiesLive.filter(x=>!x.dead&&!x.boss);const samples=active.sort(()=>Math.random()-.5).slice(0,Math.min(2,active.length));
        for(const sample of samples){this.spawnEnemy(sample.type,clamp(sample.row,0,this.lanes-1),1.18+phase*.05);sample.hp=Math.min(sample.maxHp,sample.hp+160);sample.boost=Math.max(sample.boost||1,1.55+phase*.08);pts.push({x:sample.x,y:sample.y});}
        this.pushEffect({kind:'bossFun',variant:'labClone',x:e.x,y:e.y,points:pts,life:1.15,max:1.15});
      }
    }else if(world===13){
      if(slot===0){
        const rows=[Math.floor(Math.random()*this.lanes),(Math.floor(Math.random()*this.lanes)+2)%this.lanes,(Math.floor(Math.random()*this.lanes)+4)%this.lanes];
        for(const r of [...new Set(rows)]){const g=nearest(r);if(g)this.damageGuy(g,30+phase*6);pts.push({x:180,y:205+r*100,row:r});}
        this.pushEffect({kind:'bossFun',variant:'antSwarm',points:pts,life:1.15,max:1.15});
        this.pushText({x:640,y:115,text:'🐜 МУРАВЬИНЫЙ РОЙ: АТАКА!',life:1.2,max:1.2});screenPulse();
      }else{
        for(let i=0;i<4;i++){const [r,c]=randomRC();pts.push({...cell(r,c),row:r,col:c});this.blockedUntil[r][c]=this.t+2.7;hitCell(r,c,24+phase*5);}
        this.pushEffect({kind:'bossFun',variant:'researchScan',points:pts,life:1.15,max:1.15});
      }
    }else if(world===14){
      const id=e.bossDef?.id;
      if(id==='kubert'){
        for(let i=0;i<4;i++){const [r,c]=randomRC();pts.push({...cell(r,c),row:r,col:c});this.blockedUntil[r][c]=this.t+2.8;hitCell(r,c,28+phase*5);}
        this.pushEffect({kind:'bossFun',variant:'kubertBounce',points:pts,life:1.1,max:1.1});screenPulse();
      }else if(id==='nubar'){
        const r=Math.floor(Math.random()*this.lanes),g=nearest(r);if(g)this.damageGuy(g,55+phase*9);
        for(const other of this.guys.filter(x=>!x.dead&&!x.invulnerable&&x.row===r).slice(0,2))this.damageGuy(other,20+phase*4);
        this.pushEffect({kind:'bossFun',variant:'nubarPunch',x:1160,y:205+r*100,row:r,life:1.0,max:1.0});screenPulse();
      }else if(id==='artem'){
        const pool=this.guys.filter(g=>!g.dead&&!g.temp),chosen=pool.sort(()=>Math.random()-.5).slice(0,Math.min(3,pool.length));for(const g of chosen){g.hiddenUntil=this.t+1.1;this.damageGuy(g,35+phase*6);}
        const foe=this.enemiesLive.find(x=>!x.dead&&!x.boss);if(foe)foe.boost=Math.max(foe.boost||1,1.42);
        this.pushEffect({kind:'bossFun',variant:'artemFlash',points:chosen.map(g=>({x:g.x,y:g.y})),life:1.0,max:1.0});
      }else if(id==='khach'){
        for(let i=0;i<4;i++){const [r,c]=randomRC();pts.push({...cell(r,c),row:r,col:c});const g=this.cells[r][c];if(g&&!g.dead&&!g.invulnerable)this.damageGuy(g,26+phase*4);this.blockedUntil[r][c]=this.t+2.4;}
        this.pushEffect({kind:'bossFun',variant:'khachFirework',points:pts,life:1.15,max:1.15});screenPulse();
      }else{
        for(let i=0;i<6;i++){const [r,c]=randomRC();pts.push({...cell(r,c),row:r,col:c});const g=this.cells[r][c];if(g&&!g.dead&&!g.invulnerable)this.damageGuy(g,36+phase*6);}
        this.pushEffect({kind:'bossFun',variant:'fourthWall',points:pts,life:1.25,max:1.25});
        for(let i=0;i<2;i++){const [r,c]=randomRC();this.blockedUntil[r][c]=this.t+3;}
        this.pushText({x:640,y:115,text:'🧨 ЧЕТВЁРТАЯ СТЕНА РАЗЛЕТАЕТСЯ!',life:1.3,max:1.3});screenPulse();
      }
    }
  }
  updateBoss(e,dt){
    if(!e||e.dead)return;
    const ratio=e.hp/e.maxHp;
    let newPhase=ratio>.78?1:ratio>.55?2:ratio>.30?3:4;
    const world=Number(e.bossDef?.world||0);
    if(world===6)newPhase=Math.max(e.phase||1,newPhase);
    if(newPhase!==e.phase){
      e.phase=newPhase;
      const buff=Number(e.bossDef.phaseBuff?.[newPhase-1]||1);
      e.phaseBuff=buff;
      this.pushText({x:640,y:135,text:e.bossDef.phaseNames?.[newPhase-1]||`ФАЗА ${newPhase}`,life:2.2,max:2.2});
      this.pushEffect({kind:'bossPhase',x:e.x,y:e.y,life:1.0,max:1.0,phase:newPhase});
      this.audio.sfx('boom');
      e.abilityAt=this.t+1.4;
      if(world===6&&newPhase>1){
        // В каждой новой фазе запускаем отдельный одноразовый Тессеракт.
        e.c137TesseractAt=this.t+6.0;
      }
      if(world===8){e.veritySpawnAt=this.t+2;e.verityStringsAt=this.t+5;e.verityAdAt=this.t+8;e.verityGlitchAt=this.t+11;}
      if(world===9){e.pacmanFreeAt=this.t+1.5;e.pacmanBreathAt=this.t+3.5;e.pacmanCopyAt=this.t+5.5;e.pacmanMazeAt=this.t+8;}
      if(world===10){e.herculesJawAt=this.t+3.5;e.herculesThrowAt=this.t+7;e.herculesAcidWaveAt=this.t+10;}
      if(world===11){e.dragonMeteorAt=this.t+3.5;e.dragonPortalAt=this.t+7;e.dragonDiveAt=this.t+11;}
      if(world===12){e.dottoreRiftAt=this.t+3;e.dottoreCutAt=this.t+5;e.dottoreShieldAt=this.t+8;e.dottoreCloneAt=this.t+11;}
      if(world===13){e.antScanAt=this.t+3;e.antMutationAt=this.t+6;e.antSwarmAt=this.t+10;}
      if(world===14&&e.bossDef?.id==='robert_great'){e.robertSideAt=this.t+6;e.robertRewindAt=this.t+9;e.robertEpicAt=this.t+13;e.robertDestructiveFireAt=this.t+5;e.robertFrostAt=this.t+11;e.robertElectroAt=this.t+16;e.robertCollisionAt=this.t+21;e.robertShadowsAt=this.t+27;e.robertAuthorityAt=this.t+34;}
      if(world===7){
        // Новый этап начинает свежий визуальный ритм без накопления мгновенных атак.
        e.discoSpotlightAt=this.t+3.8;
        e.discoHuntersAt=this.t+6.8;
        e.discoSoundAt=this.t+9.2;
        e.discoBassAt=this.t+11.5;
        e.discoStrobeAt=this.t+14.5;
        e.discoFinalAt=this.t+18;
        e.discoBoarSpawnAt=this.t+5;
      }
    }
    this.updateLateBossFun(e);
    if(e.bossDef.miniBoss){
      const id=e.bossDef.id;
      if(id==='kubert'&&this.t>=e.newBossAt){e.newBossAt=this.t+Math.max(5,9-e.phase);const c=Math.floor(Math.random()*this.cols);for(let r=0;r<this.lanes;r++)this.blockedUntil[r][c]=this.t+3;this.pushEffect({kind:'bossCube',x:159+c*112,y:405,life:.8,max:.8});}
      else if(id==='nubar'&&this.t>=e.newBossAt){e.newBossAt=this.t+Math.max(4.8,8-e.phase*.5);const r=Math.floor(Math.random()*this.lanes);for(let i=0;i<2;i++)this.spawnEnemy(i?'boarfast':'furyboar',(r+i)%this.lanes,1.15+e.phase*.08);this.pushEffect({kind:'bossRush',x:900,y:205+r*100,life:.8,max:.8,row:r});}
      else if(id==='artem'&&this.t>=e.newBossAt){e.newBossAt=this.t+Math.max(5.5,9-e.phase*.5);const pool=this.enemiesLive.filter(x=>!x.dead&&!x.boss);for(const foe of pool.slice(0,Math.min(3,pool.length)))foe.boost=Math.max(foe.boost||1,1.35);this.pushEffect({kind:'bossEcho',x:e.x,y:e.y,life:.8,max:.8});}
      else if(id==='khach'&&this.t>=e.newBossAt){e.newBossAt=this.t+Math.max(4.2,7.5-e.phase*.5);for(let i=0;i<1+e.phase;i++)this.spawnEnemy(['demonboar','darkknight','wizardboar'][i%3],Math.floor(Math.random()*this.lanes),1.1+e.phase*.08);this.pushEffect({kind:'bossPortal',x:e.x,y:e.y,life:.8,max:.8});}
      else if(id==='garden_dreams'&&this.t>=e.newBossAt){e.newBossAt=this.t+([8.5,7,5.6][e.phase-1]||6);const pts=[];for(let i=0;i<e.phase+1;i++){const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols),g=this.cells[r]?.[c];if(g&&!g.dead&&!g.invulnerable)this.damageGuy(g,18+e.phase*7);pts.push({x:161+c*112,y:205+r*100,row:r,col:c});}if(e.phase>=2)this.spawnEnemy(e.phase===4?'boarfast':'boar',Math.floor(Math.random()*this.lanes),1.08+e.phase*.08);this.pushEffect({kind:'bossFun',variant:'gardenPulse',points:pts,life:1.1,max:1.1});this.pushText({x:640,y:112,text:'🌳 САД МЕЧТАНИЙ: ВСПЛЕСК!',life:1.1,max:1.1});}
      e.baseSpeed=e.bossDef.speed*Number(e.bossDef.speedScale||1)*(1+((e.phase-1)*.08));
      if(e.phase>=4&&this.t>this.bossFlashUntil){this.bossFlashUntil=this.t+.8;this.pushEffect({kind:'bossPulse',x:e.x,y:e.y,life:.35,max:.35});}
      return;
    }
    if(world===6){
      // КУБИК C-137 — отдельный фазовый набор: без старых generic cube attacks.
      e.abilityAt=Infinity;
      const p=e.phase||1;
      if(!e.c137TesseractUsed?.[p-1]&&this.t>=Number(e.c137TesseractAt||Infinity))this.restoreC137StartState(e);
      if(this.t>=e.c137RainAt){e.c137RainAt=this.t+(p===1?11.5:p===2?10.0:p===3?8.8:7.2);this.c137CubeRain(e);}
      if(p>=2&&this.t>=e.c137LaserAt){const fired=this.c137LaserAttack(e);e.c137LaserAt=this.t+(fired?(p===2?12.5:p===3?10.2:8.4):1.8);}
      if(p>=2&&this.t>=e.c137CaptureAt){e.c137CaptureAt=this.t+(p===2?18.5:p===3?15.2:12.8);this.c137CaptureAttack(e);}
      if(p>=3&&this.t>=e.c137PrismAt){e.c137PrismAt=this.t+(p===3?20:15.5);this.c137PrismAttack(e);}
      if(p>=4&&this.t>=e.c137ExtraBurstAt){
        e.c137ExtraBurstAt=this.t+17;const rows=this.c137ChooseRows(2,false,e),pts=[];
        for(const r of rows){for(const g of this.guys.filter(x=>!x.dead&&!x.temp&&!x.anchorId&&x.row===r).sort((a,b)=>b.x-a.x).slice(0,2)){this.damageGuy(g,34);pts.push({x:g.x,y:g.y,row:r});}}
        this.pushEffect({kind:'bossFun',variant:'c137NullWave',points:pts,life:1.35,max:1.35});
        this.pushText({x:640,y:116,text:'⬛ НУЛЕВАЯ ГРАНЬ: ПОЛЕ ДЁРГАЕТСЯ!',life:1.2,max:1.2});
      }
    }else if(world===7){
      // ШАР ДИСКОТЕКИ — полноценный босс Диско мира.
      const p=e.phase||1;
      // Начиная со второй фазы каждые 5 секунд появляются ровно два диско-боровых.
      if(p>=2&&this.t>=e.discoBoarSpawnAt){
        e.discoBoarSpawnAt=this.t+5;
        const discoTypes=['rollerboar','makanboar','micboar','dancerboar','boomboxboar'];
        const rows=[Math.floor(Math.random()*this.lanes),Math.floor(Math.random()*this.lanes)];
        for(const r of rows){
          const type=discoTypes[Math.floor(Math.random()*discoTypes.length)];
          this.spawnEnemy(type,r,1.05+Math.min(.22,(p-2)*.05));
        }
        this.pushEffect({kind:'bossFun',variant:'discoBoarSpawn',rows,life:1.05,max:1.05,phase:p});
        this.pushText({x:640,y:114,text:'🪩 +2 ДИСКО-БОРОВЫЕ! РЕЙВ ПРОДОЛЖАЕТСЯ',life:1.0,max:1.0});
      }
      if(this.t>=e.discoSpotlightAt){
        const gap=[10.5,9.2,7.8,6.4][p-1]||8;
        e.discoSpotlightAt=this.t+gap;
        const count=Math.min(this.cols*this.lanes,[3,4,5,6][p-1]||3);
        const chosen=[];
        const occupied=this.guys.filter(g=>!g.dead&&!g.temp);
        const shuffled=[...occupied].sort(()=>Math.random()-.5);
        const keys=new Set();
        for(const g of shuffled){if(chosen.length>=Math.ceil(count*.65))break;const k=`${g.row}:${g.col}`;if(keys.has(k))continue;keys.add(k);chosen.push([g.row,g.col]);}
        let tries=0;
        while(chosen.length<count&&tries++<80){const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols),k=`${r}:${c}`;if(keys.has(k))continue;keys.add(k);chosen.push([r,c]);}
        const dur=3.4+(p-1)*.25;
        for(const [r,c] of chosen){this.discoLitUntil[r][c]=this.t+dur;this.blockedUntil[r][c]=Math.max(this.blockedUntil[r][c],this.t+dur);}
        this.pushEffect({kind:'bossFun',variant:'discoLight',cells:chosen,life:dur,max:dur,phase:p});
        this.pushText({x:640,y:114,text:`🪩 ПРОЖЕКТОРЫ: ${chosen.length} КЛЕТОК В РЕЖИМЕ «НЕ РАБОТАТЬ»`,life:1.35,max:1.35});
      }
      if(p>=2&&this.t>=e.discoHuntersAt){
        e.discoHuntersAt=this.t+([99,19,15.5,12.5][p-1]||14);
        const rows=[...Array(this.lanes).keys()].sort(()=>Math.random()-.5).slice(0,2);
        for(const r of rows){
          const target=this.guys.filter(g=>!g.dead&&!g.temp&&g.row===r).sort((a,b)=>b.x-a.x)[0];
          const ballX=760+Math.random()*110;
          const ballId=`db-${++e.discoHunterSerial}-${Date.now()}`;
          e.discoSmallBalls.push({id:ballId,row:r,x:ballX,y:205+r*100,active:true});
          this.pushEffect({kind:'bossFun',variant:'discoBallLaunch',x1:e.x,y1:e.y,x:ballX,y:205+r*100,life:.9,max:.9});
          this.pushEffect({kind:'discoSmallBall',id:ballId,x:ballX,y:205+r*100,life:12,max:12,row:r});
          if(target){
            const idx=this.guys.indexOf(target);
            if(idx>=0)this.guys.splice(idx,1);
            if(this.cells[target.row]?.[target.col]===target)this.cells[target.row][target.col]=null;
            const captured={id:uid(),type:'disco_naughty',discoHunter:true,sourceChar:target.char,row:r,col:target.col,x:Math.min(1110,target.x+40),y:205+r*100,hp:Math.max(40,Number(target.hp)||40),maxHp:Math.max(40,Number(target.maxHp)||40),baseSpeed:35,damage:0,atk:0,boost:1,dead:false,invulnerable:false,stunUntil:0,discoBallId:ballId,discoBallX:ballX,discoBallY:205+r*100,discoBossId:e.id};
            this.enemiesLive.push(captured);
            this.pushEffect({kind:'bossFun',variant:'discoCapture',x:captured.x,y:captured.y,tx:ballX,ty:captured.y,life:1.2,max:1.2});
          }
        }
        this.pushText({x:640,y:114,text:'🪩 ДВА ШАРА! ШАЛУНЛИВЫЕ БОРОВЫ ТАНЦУЮТ К НИМ!',life:1.5,max:1.5});
      }
      if(this.t>=e.discoSoundAt){
        e.discoSoundAt=this.t+([13.5,11.5,9.6,7.8][p-1]||10);
        const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols),pts=[];
        for(let d=-3;d<=3;d++){const cc=c+d;if(cc>=0&&cc<this.cols)pts.push([r,cc]);}
        for(let d=1;d<=3;d++){if(r-d>=0)pts.push([r-d,c]);if(r+d<this.lanes)pts.push([r+d,c]);}
        const seen=new Set();
        const finalPts=pts.filter(([rr,cc])=>{const k=`${rr}:${cc}`;if(seen.has(k))return false;seen.add(k);return true;});
        const dmg=32+p*8;
        for(const [rr,cc] of finalPts){const g=this.cells[rr]?.[cc];if(g&&!g.dead&&!g.invulnerable)this.damageGuy(g,dmg);}
        this.pushEffect({kind:'bossFun',variant:'discoSoundPlus',row:r,col:c,points:finalPts,life:1.35,max:1.35,phase:p});
        this.pushText({x:640,y:114,text:'🔊 ЗВУКОВОЙ ПЛЮС!',life:1.0,max:1.0});
      }
      if(p>=2&&this.t>=e.discoBassAt){
        e.discoBassAt=this.t+([99,17.5,13.5,10.5][p-1]||12);
        const rows=[...Array(this.lanes).keys()].sort(()=>Math.random()-.5).slice(0,2),pts=[];
        for(const r of rows){for(const g of this.guys.filter(x=>!x.dead&&x.row===r&&!x.invulnerable))this.damageGuy(g,24+p*7);pts.push({x:640,y:205+r*100,row:r});}
        for(const foe of this.enemiesLive)if(!foe.dead&&!foe.boss)foe.boost=Math.max(foe.boost||1,1.18+p*.05);
        this.pushEffect({kind:'bossFun',variant:'discoBass',rows,points:pts,life:1.2,max:1.2,phase:p});
        this.pushText({x:640,y:114,text:'🔊 БАСОВЫЙ DROP! ДВЕ ЛИНИИ КАЧАЕТ',life:1.1,max:1.1});
      }
      if(p>=3&&this.t>=e.discoStrobeAt){
        e.discoStrobeAt=this.t+([99,99,15,10.5][p-1]||12);
        const cols=[...Array(this.cols).keys()].sort(()=>Math.random()-.5).slice(0,p===4?4:3);
        for(const col of cols)for(let r=0;r<this.lanes;r++){
          this.blockedUntil[r][col]=Math.max(this.blockedUntil[r][col],this.t+2.2);
          this.discoLitUntil[r][col]=Math.max(this.discoLitUntil[r][col],this.t+2.2);
        }
        this.pushEffect({kind:'bossFun',variant:'discoStrobe',cols,life:2.15,max:2.15,phase:p});
        this.pushText({x:640,y:114,text:'✨ СТРОБОСКОП: ТАНЦПОЛ МЕНЯЕТСЯ!',life:1.1,max:1.1});
      }
      if(p>=4&&!e.discoFinalDone&&this.t>=e.discoFinalAt){
        e.discoFinalDone=true;
        for(let r=0;r<this.lanes;r++)for(const g of this.guys.filter(x=>!x.dead&&x.row===r&&!x.invulnerable))this.damageGuy(g,50);
        for(const foe of this.enemiesLive)if(!foe.dead&&!foe.boss)foe.boost=Math.max(foe.boost||1,1.55);
        for(let r=0;r<this.lanes;r++)for(const g of this.guys.filter(x=>!x.dead&&x.row===r))g.stunUntil=Math.max(g.stunUntil||0,this.t+.8);
        this.discoRaveUntil=this.t+6;
        this.pushEffect({kind:'bossFun',variant:'discoFinal',x:e.x,y:e.y,life:2.5,max:2.5,phase:p});
        this.pushText({x:640,y:114,text:'🪩 ФИНАЛЬНЫЙ DROP!!! ВЕСЬ ТАНЦПОЛ В РЕЖИМЕ RAVE',life:2.2,max:2.2});
        this.audio.sfx('rave');
      }
    }else if(world===0){
      if(e.phase>=2&&this.t>=e.forestRootsAt){
        e.forestRootsAt=this.t-(0)+Math.max(9,13-e.phase);
        for(let i=0;i<2;i++){const r=Math.floor(Math.random()*this.lanes),col=Math.floor(Math.random()*this.cols),g=this.cells[r]?.[col];if(g&&!g.dead&&!g.invulnerable)this.damageGuy(g,Math.round(28+10*e.phase));this.blockedUntil[r][col]=this.t+Math.max(3.5,5.5-e.phase*.45);this.pushEffect({kind:'bossRoots',x:159+col*112,y:205+r*100,life:.9,max:.9,row:r,col});}
        this.pushText({x:640,y:110,text:'🌿 КОРНИ РОЩИ',life:1.0,max:1.0});
      }
      if(e.phase>=3&&this.t>=e.forestRushAt){
        e.forestRushAt=this.t+Math.max(8,13-e.phase);const r=Math.floor(Math.random()*this.lanes);this.spawnEnemy('boarfast',r,1.08+e.phase*.04);this.spawnEnemy('boarfast',(r+1)%this.lanes,1.05+e.phase*.04);if(e.phase>=4)this.spawnEnemy('armored',(r+2)%this.lanes,1.08);this.pushEffect({kind:'bossRush',x:980,y:205+r*100,life:.8,max:.8,row:r});
      }
      if(e.phase>=4&&this.t>=e.forestQuakeAt){
        e.forestQuakeAt=this.t+8;const r=Math.floor(Math.random()*this.lanes);for(const g of this.guys)if(!g.dead&&g.row===r&&!g.invulnerable)this.damageGuy(g,Math.round(42+e.phase*10));this.pushEffect({kind:'bossQuake',x:640,y:205+r*100,life:.9,max:.9,row:r});
      }
    }else if(world===2){
      if(e.phase>=3&&this.t>=e.glebEchoAt){
        e.glebEchoAt=this.t+Math.max(5.5,9.5-e.phase);const r=Math.floor(Math.random()*this.lanes);this.spawnEnemy('pillboar',r,1.12);if(e.phase>=4)this.spawnEnemy('balloon',(r+2)%this.lanes,1.08);for(const foe of this.enemiesLive)if(!foe.dead&&!foe.boss&&foe.row===r)foe.x=Math.min(1180,foe.x+40);this.pushEffect({kind:'bossEcho',x:760,y:205+r*100,life:.9,max:.9,row:r});
      }
    }else if(world===3){
      if(e.phase>=2&&this.t>=e.saeOffsideAt){
        e.saeOffsideAt=this.t+Math.max(8,13-e.phase);const col=Math.floor(Math.random()*this.cols);for(let r=0;r<this.lanes;r++)this.blockedUntil[r][col]=this.t+4.5+e.phase*.45;this.pushEffect({kind:'bossOffside',x:159+col*112,y:405,life:1,max:1,col});this.pushText({x:640,y:110,text:'⚽ ОФСАЙД: КОЛОННА ЗАКРЫТА',life:1.1,max:1.1});
      }
      if(e.phase>=3&&this.t>=e.saeCurveAt){
        e.saeCurveAt=this.t+Math.max(7,11-e.phase);for(let i=0;i<3;i++){const row=(e.row+i)%this.lanes;this.projectiles.push({x:e.x-20,y:205+row*100,baseY:205+row*100,row,speed:-470-e.phase*30,damage:Math.round(28+e.phase*10),type:'footballBoss',life:3.2,hitIds:[],hitGuys:true,curve:true,age:0,curveAmp:38+e.phase*7,curveFreq:3.5});}this.pushEffect({kind:'bossCurve',x:e.x,y:e.y,life:.8,max:.8});
      }
      if(e.phase>=4&&this.t>=e.saeKickAt){
        e.saeKickAt=this.t+7;const r=e.row;for(const foe of this.enemiesLive)if(!foe.dead&&!foe.boss&&Math.abs(foe.row-r)<=1){foe.boost=Math.max(foe.boost||1,1.65);foe.boostUntil=this.t+4.5;}this.pushEffect({kind:'bossKick',x:640,y:205+r*100,life:.9,max:.9,row:r});
      }
    }else if(world===4){
      if(e.phase>=2&&this.t>=e.luciPortalAt){
        e.luciPortalAt=this.t+Math.max(7,12-e.phase);const r=Math.floor(Math.random()*this.lanes),r2=(r+2+Math.floor(Math.random()*2))%this.lanes;this.spawnEnemy('boarfast',r,1.15+e.phase*.05);this.spawnEnemy('boarfast',r2,1.15+e.phase*.05);this.pushEffect({kind:'bossPortal',x:159,y:205+r*100,life:.75,max:.75,row:r,phase:e.phase});this.pushEffect({kind:'bossPortal',x:159,y:205+r2*100,life:.75,max:.75,row:r2,phase:e.phase});
      }
      if(e.phase>=3&&this.t>=e.luciRainAt){
        e.luciRainAt=this.t+Math.max(6,11-e.phase);
        const rows=e.phase>=4
          ? new Set([Math.floor(Math.random()*this.lanes),Math.floor(Math.random()*this.lanes)])
          : new Set([Math.floor(Math.random()*this.lanes)]);
        // ЛЮЦИФРАУД давит поле, но не должен сносить защиту несколькими попаданиями.
        // Один и тот же ребятёнок получает не более одного дождевого удара
        // за короткое окно, а урон заметно снижен относительно старой версии.
        for(const r of rows){
          const target=this.guys.filter(g=>!g.dead&&!g.invulnerable&&g.row===r).sort((a,b)=>b.x-a.x)[0];
          if(target){
            const recentUntil=Number(target.luciRainHitUntil||0);
            if(this.t>=recentUntil){
              const rainDamage=Math.round(14+e.phase*5);
              this.damageGuy(target,rainDamage);
              target.luciRainHitUntil=this.t+2.6;
            }
          }
        }
        for(const r of rows){
          const target=this.guys.filter(g=>!g.dead&&g.row===r).sort((a,b)=>b.x-a.x)[0];
          this.pushEffect({kind:'bossRain',x:target?.x??640,y:205+r*100,life:1,max:1,row:r,phase:e.phase});
        }
      }
      if(e.phase>=4&&this.t>=e.luciSealAt){
        e.luciSealAt=this.t+8;for(let i=0;i<2;i++){const r=Math.floor(Math.random()*this.lanes),col=Math.floor(Math.random()*this.cols);this.blockedUntil[r][col]=this.t+5.5;this.pushEffect({kind:'bossSeal',x:159+col*112,y:205+r*100,life:.95,max:.95,row:r,col});}for(const foe of this.enemiesLive)if(!foe.dead&&!foe.boss&&foe.x<920)foe.boost=Math.max(foe.boost||1,1.35);
      }
    }
    if(world===2&&e.phase===4){
      if(this.t>=e.glebReflectCheckAt){
        e.glebReflectCheckAt=this.t+2;
        if(Math.random()<0.20){
          e.glebReflectUntil=this.t+0.62;
          this.pushEffect({kind:'bossReflect',x:e.x,y:e.y,life:.72,max:.72});
          this.pushText({x:640,y:110,text:'🪞 ГЛЕБ ОТРАЖАЕТ АТАКИ',life:.9,max:.9});
        }
      }
      if(this.t>=e.glebSwapAt){
        e.glebSwapAt=this.t+7;
        const pool=this.guys.filter(g=>!g.dead);
        if(pool.length>=2){
          const a=pool[Math.floor(Math.random()*pool.length)];
          const b=pool.find(g=>g!==a);
          if(a&&b){
            const ar=a.row, ac=a.col, ax=a.x, ay=a.y;
            a.row=b.row; a.col=b.col; a.x=b.x; a.y=b.y;
            b.row=ar; b.col=ac; b.x=ax; b.y=ay;
            this.cells[a.row][a.col]=a;
            this.cells[b.row][b.col]=b;
            this.pushEffect({kind:'bossSwap',x:e.x,y:e.y,life:.7,max:.7});
            this.pushText({x:640,y:110,text:'🪞 ГЛЕБ МЕНЯЕТ РЕБЯТ МЕСТАМИ',life:1.1,max:1.1});
          }
        }
      }
    }
    // Late-phase boss mechanics: distinct, telegraphed and progressively stronger.
    if(world===5&&e.phase>=3&&this.t>=e.phaseAbilityAt){e.phaseAbilityAt=this.t+(e.phase===4?4.8:6.5);for(let i=0;i<e.phase-1;i++)this.spawnEnemy(i%2?'fatboar':'demonboar',(e.row+i)%this.lanes,1.12+e.phase*.06);this.pushEffect({kind:'bossGrease',x:e.x,y:e.y,life:.9,max:.9});}
    if(world===8){
      const p=e.phase||1;
      if(this.t>=e.veritySpawnAt){
        e.veritySpawnAt=this.t+([5,3,4,6][p-1]||5);e.veritySpawnCount=(e.veritySpawnCount||0)+1;
        // All living guys shift one cell toward Verity; the first freed cell on two random rows receives a Michael clone.
        for(let r=0;r<this.lanes;r++){
          const rowGuys=this.guys.filter(g=>!g.dead&&!g.temp&&g.row===r).sort((a,b)=>a.col-b.col);
          for(const g of rowGuys){const nc=Math.min(this.cols-1,g.col+1);if(nc!==g.col&&!this.cells[r][nc]){this.cells[r][g.col]=null;g.col=nc;g.x=161+nc*112;this.cells[r][nc]=g;}}
        }
        const rows=[...Array(this.lanes).keys()].sort(()=>Math.random()-.5).filter(r=>!this.cells[r][0]).slice(0,2);
        for(const r of rows){const m={id:uid(),type:'verity_michael',row:r,x:161,y:205+r*100,hp:360,maxHp:360,baseSpeed:35,damage:0,atk:0,dead:false,boost:1,verityMichael:true};this.enemiesLive.push(m);this.pushEffect({kind:'bossFun',variant:'michaelSpawn',x:m.x,y:m.y,life:.7,max:.7});}
        this.pushText({x:640,y:112,text:'🕺 ВЕРИТИ: ТАНЦУЮЩИЕ ДЖЕКСОНЫ!',life:1.05,max:1.05});
      }
      if(this.t>=e.verityStringsAt){
        e.verityStringsAt=this.t+(p===4?12:15);const pool=this.guys.filter(g=>!g.dead&&!g.temp);e.verityStringTargets=pool.sort(()=>Math.random()-.5).slice(0,Math.min(5,pool.length));e.verityStringUntil=this.t+5;
        this.pushEffect({kind:'bossFun',variant:'verityStrings',points:e.verityStringTargets.map(g=>({x:g.x,y:g.y})),life:5,max:5});this.pushText({x:640,y:112,text:'🧵 НИТИ МИРОЗДАНИЯ: РЕБЯТА АТАКУЮТ СВОИХ!',life:1.4,max:1.4});
      }
      if(e.verityStringUntil>this.t){for(const g of (e.verityStringTargets||[])){if(!g||g.dead)continue;g.veritySelfDamageAt=g.veritySelfDamageAt||this.t;if(this.t>=g.veritySelfDamageAt){g.veritySelfDamageAt=this.t+.85;const victim=this.guys.filter(x=>!x.dead&&x!==g&&Math.abs(x.row-g.row)<=1).sort(()=>Math.random()-.5)[0];if(victim){this.damageGuy(victim,16+p*4);this.pushEffect({kind:'bossFun',variant:'verityStringHit',x:g.x,y:g.y,tx:victim.x,ty:victim.y,life:.35,max:.35});}else{this.damageGuy(g,10+p*2);}}}}
      if(this.t>=e.verityAdAt){
        e.verityAdAt=this.t+([18,15,12,10][p-1]||12);e.verityAdUntil=this.t+8;
        this.pushEffect({kind:'bossFun',variant:'verityAd',x:640,y:640,life:8,max:8});this.pushText({x:640,y:112,text:'📺 РЕКЛАМА: «ВАШ БОЙ ПОКА ПОДОЖДЁТ»',life:1.3,max:1.3});
      }
      if(this.t>=e.verityGlitchAt){
        e.verityGlitchAt=this.t+(p===4?7:10);const count=Math.min(3+p, this.guys.filter(g=>!g.dead).length);for(let i=0;i<count;i++){const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols);this.blockedUntil[r][c]=this.t+2.3;this.pushEffect({kind:'bossFun',variant:'verityGlitch',x:161+c*112,y:205+r*100,life:2.3,max:2.3});}
      }
    }
    if(world===9){
      const p=e.phase||1;
      if(this.t>=e.pacmanFreeAt){
        e.pacmanFreeAt=this.t+Math.max(2.0,3.0-p*.18);const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols);const g=this.cells[r]?.[c];if(g&&!g.dead&&!g.invulnerable)this.damageGuy(g,28+p*8);this.blockedUntil[r][c]=this.t+2.0;this.pushEffect({kind:'bossFun',variant:'pacFreeCell',x:161+c*112,y:205+r*100,row:r,col:c,life:1.2,max:1.2});
      }
      if(this.t>=e.pacmanBreathAt){
        e.pacmanBreathAt=this.t+(p===4?8:11);const r=Math.floor(Math.random()*this.lanes);for(let c=0;c<this.cols;c++){const g=this.cells[r]?.[c];if(g&&!g.dead&&!g.invulnerable)this.damageGuy(g,22+p*6);}this.pushEffect({kind:'bossFun',variant:'pacBreath',row:r,life:1.5,max:1.5});this.pushText({x:640,y:112,text:'🟡 ПАКМАН: ВОЗДУХ СЪЕДАЕТ ЛИНИЮ!',life:1.2,max:1.2});
      }
      if(this.t>=e.pacmanCopyAt){
        e.pacmanCopyAt=this.t+(p===4?9:13);for(let i=0;i<p;i++){const r=Math.floor(Math.random()*this.lanes);const copy={id:uid(),type:'pacman_copy',row:r,x:1160,y:205+r*100,hp:600,maxHp:600,baseSpeed:35,damage:22,atk:0,dead:false,boost:1,packCopy:true};this.enemiesLive.push(copy);}this.pushEffect({kind:'bossFun',variant:'pacCopies',x:e.x,y:e.y,life:1.1,max:1.1});
      }
      if(p>=2&&this.t>=e.pacmanMazeAt){e.pacmanMazeAt=this.t+(p===4?12:16);for(let i=0;i<2+p;i++){const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols);this.blockedUntil[r][c]=this.t+3.2;this.pushEffect({kind:'bossFun',variant:'pacMaze',x:161+c*112,y:205+r*100,life:3.2,max:3.2});}}
      if(p>=2&&this.t>=e.pacmanGhostDefAt){e.pacmanGhostDefAt=this.t+20;this.pushText({x:640,y:112,text:'👻 ПРИЗРАКИ НА ПОСТУ: СТАВЬ ЦВЕТНОГО ЗАЩИТНИКА',life:1.4,max:1.4});}
    }
    if(world===10){
      if(this.t>=e.herculesJawAt){e.herculesJawAt=this.t+(e.phase===4?6:9);const pool=this.guys.filter(g=>!g.dead&&!g.temp);const g=pool.sort((a,b)=>b.x-a.x)[0];if(g){g.dead=true;if(this.cells[g.row]?.[g.col]===g)this.cells[g.row][g.col]=null;const nr=clamp(g.row+([ -1,1][Math.floor(Math.random()*2)]||1),0,this.lanes-1);const nc=clamp(g.col+1,0,this.cols-1);const foe={id:uid(),type:'thrownGuy',row:nr,x:Math.min(1110,161+nc*112),y:205+nr*100,hp:Math.max(1,g.hp),maxHp:Math.max(1,g.maxHp),baseSpeed:0,damage:0,atk:0,dead:false,boost:1,thrownGuy:true,sourceChar:g.char,sourceHp:g.hp,life:this.t+2.2};this.enemiesLive.push(foe);this.pushEffect({kind:'bossFun',variant:'herculesGrab',x:e.x,y:e.y,tx:foe.x,ty:foe.y,life:1.1,max:1.1});this.pushText({x:640,y:112,text:'🪲 ЖУК ХВАТАЕТ РЕБЯТЁНКА ЧЕЛЮСТЯМИ!',life:1.1,max:1.1});}}
      if(this.t>=e.herculesThrowAt){e.herculesThrowAt=this.t+(e.phase===4?10:15);const r=Math.floor(Math.random()*this.lanes);for(const g of this.guys.filter(x=>!x.dead&&x.row===r&&!x.invulnerable).slice(0,2))this.damageGuy(g,38+e.phase*6);this.pushEffect({kind:'bossFun',variant:'herculesBiteWave',row:r,life:1.15,max:1.15});}
      if(this.t>=e.herculesAcidWaveAt){e.herculesAcidWaveAt=this.t+(e.phase===4?9:14);for(let c=0;c<this.cols;c++){if(Math.random()<.45){for(let r=0;r<this.lanes;r++)this.blockedUntil[r][c]=this.t+2.2;this.pushEffect({kind:'bossFun',variant:'acidColumn',x:161+c*112,y:405,life:2.2,max:2.2,col:c});}}}
    }
    if(world===11){
      const p=e.phase||1;
      if(this.t>=e.dragonMeteorAt){e.dragonMeteorAt=this.t+(p===4?8:12);const count=2+p;const points=[];for(let i=0;i<count;i++){const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols);const g=this.cells[r]?.[c];if(g&&!g.dead&&!g.invulnerable)this.damageGuy(g,34+p*7);points.push({x:161+c*112,y:205+r*100,row:r,col:c});}this.pushEffect({kind:'bossFun',variant:'dragonMeteor',points,life:1.25,max:1.25});this.pushText({x:640,y:112,text:'🐉 НЕБЕСНЫЙ ОГОНЬ: МЕТЕОРЫ!',life:1.2,max:1.2});}
      if(this.t>=e.dragonPortalAt){e.dragonPortalAt=this.t+(p===4?10:15);const rows=[...Array(this.lanes).keys()].sort(()=>Math.random()-.5).slice(0,p>=3?3:2);for(const r of rows){this.blockedUntil[r][this.cols-1]=this.t+4;this.spawnEnemy('littledragon',r,1.2+p*.05);}this.pushEffect({kind:'bossFun',variant:'dragonPortals',rows,life:1.3,max:1.3});}
      if(p>=3&&this.t>=e.dragonDiveAt){e.dragonDiveAt=this.t+(p===4?12:17);const r=Math.floor(Math.random()*this.lanes);for(const g of this.guys.filter(x=>!x.dead&&Math.abs(x.row-r)<=1&&!x.invulnerable))this.damageGuy(g,28+p*8);this.pushEffect({kind:'bossFun',variant:'dragonDive',row:r,life:1.25,max:1.25});this.pushText({x:640,y:112,text:'🔥 ДРАКОН ПАДАЕТ С НЕБА!',life:1.1,max:1.1});}
    }
    if(world===12){
      const p=e.phase||1;
      if(this.t>=e.dottoreRiftAt){e.dottoreRiftAt=this.t+(p===4?11:15);const rows=[...Array(this.lanes).keys()].sort(()=>Math.random()-.5).slice(0,Math.min(3,this.lanes));for(const r of rows){for(const g of this.guys.filter(x=>!x.dead&&x.row===r))g.riftStoredUntil=this.t+7;for(const g of this.guys.filter(x=>!x.dead&&x.row===r)){g.hiddenUntil=this.t+7;}}this.pushEffect({kind:'bossFun',variant:'dottoreRift',rows,life:7,max:7});this.pushText({x:640,y:112,text:'🧪 РАЗРЕЗ ПРОСТРАНСТВА: 3 ЛИНИИ ИСЧЕЗАЮТ НА 7с',life:1.5,max:1.5});}
      if(this.t>=e.dottoreShieldAt){e.dottoreShieldAt=this.t+(p===4?22:28);if(!e.dottoreShieldUsed[p-1]){e.dottoreShieldUsed[p-1]=true;e.shield=Math.round(e.maxHp*(.12+.03*p));e.dottoreShieldUntil=this.t+8;this.pushEffect({kind:'bossFun',variant:'dottoreShield',x:e.x,y:e.y,life:1.5,max:1.5});this.pushText({x:640,y:112,text:'🧪 ЭНЕРГЕТИЧЕСКИЙ БАРЬЕР! ЛОМАЙТЕ ЩИТ!',life:1.3,max:1.3});}}
      if(this.t>=e.dottoreCutAt){e.dottoreCutAt=this.t+(p===4?14:19);const r=Math.floor(Math.random()*this.lanes);let gained=0;for(const g of this.guys.filter(x=>!x.dead&&x.row===r)){this.damageGuy(g,15);gained+=15;}if(gained>0){const clone={id:uid(),type:'dottore_clone',row:r,x:1050,y:205+r*100,hp:200,maxHp:200,baseSpeed:0,damage:15,atk:0,dead:false,boost:1,dottoreClone:true,cloneBossId:e.id,cloneAt:this.t};this.enemiesLive.push(clone);}this.pushEffect({kind:'bossFun',variant:'dottoreCut',row:r,life:1.2,max:1.2});}
      if(p>=3&&this.t>=e.dottoreCloneAt){e.dottoreCloneAt=this.t+24;const active=this.enemiesLive.filter(x=>x.dottoreClone&&!x.dead);if(active.length<2){const r=Math.floor(Math.random()*this.lanes);this.enemiesLive.push({id:uid(),type:'dottore_clone',row:r,x:1040,y:205+r*100,hp:200,maxHp:200,baseSpeed:0,damage:12,atk:0,dead:false,boost:1,dottoreClone:true,cloneBossId:e.id,cloneAt:this.t});this.pushEffect({kind:'bossFun',variant:'dottoreClone',x:1040,y:205+r*100,life:1,max:1});}}
    }
    if(world===13){
      const p=e.phase||1;
      if(this.t>=e.antScanAt){e.antScanAt=this.t+(p===4?8:12);const targets=this.guys.filter(g=>!g.dead).sort(()=>Math.random()-.5).slice(0,3+p);for(const g of targets){g.antMarkedUntil=this.t+5;this.pushEffect({kind:'bossFun',variant:'antMark',x:g.x,y:g.y,life:5,max:5});}this.pushText({x:640,y:112,text:'🐜 СКАНИРОВАНИЕ: ЦЕЛИ ПОМЕЧЕНЫ',life:1.1,max:1.1});}
      if(this.t>=e.antMutationAt){e.antMutationAt=this.t+(p===4?9:14);const foes=this.enemiesLive.filter(x=>!x.dead&&!x.boss&&x.type!=='antboar').sort(()=>Math.random()-.5).slice(0,2+p);for(const foe of foes){foe.boost=Math.max(foe.boost||1,1.55+p*.08);foe.shield=Math.max(foe.shield||0,35+p*10);foe.antMutation=true;}this.pushEffect({kind:'bossFun',variant:'antMutation',x:e.x,y:e.y,life:1.2,max:1.2});}
      if(this.t>=e.antSwarmAt){e.antSwarmAt=this.t+(p===4?10:16);for(let i=0;i<p+1;i++){const r=(i+Math.floor(Math.random()*this.lanes))%this.lanes;this.spawnEnemy(['antboar','scientistboar','boar303','notfoundboar'][i%4],r,1.25+p*.06);}this.pushEffect({kind:'bossFun',variant:'antColony',x:e.x,y:e.y,life:1.2,max:1.2});}
    }
    if(world===14&&e.bossDef?.id==='robert_great'){
      const p=e.phase||1;
      this.updateRobertAI(e);
      if(!e.robertHistoryAt||this.t>=e.robertHistoryAt){e.robertHistoryAt=this.t+1;this.robertCaptureHistory();}
      if(this.t>=e.robertSideAt){e.robertSideAt=this.t+(p===4?16:22);e.robertSideViewUntil=this.t+8;this.robertSideViewUntil=this.t+8;this.robertCameraX=0;this.pushEffect({kind:'bossFun',variant:'robertSideView',x:640,y:380,life:8,max:8});this.pushText({x:640,y:112,text:'↔ РОБЕРТ ПОВЕРНУЛ ПОЛЕ БОКОМ — ТЯНИ МЫШЬ, ЧТОБЫ СМОТРЕТЬ ЛИНИИ',life:2.3,max:2.3});}
      if(this.t>=e.robertRewindAt){e.robertRewindAt=this.t+(p===4?13:19);this.robertRewind(4.5,e);}
      if(this.t>=e.robertEpicAt){e.robertEpicAt=this.t+(p===4?12:18);const rows=[...Array(this.lanes).keys()].sort(()=>Math.random()-.5).slice(0,p>=3?3:2);for(const r of rows){for(const g of this.guys.filter(x=>!x.dead&&x.row===r&&!x.invulnerable))this.damageGuy(g,30+p*8);this.pushEffect({kind:'bossFun',variant:'robertLaserRow',row:r,life:1.2,max:1.2});}this.pushText({x:640,y:112,text:'🌌 РОБЕРТ: КРАСНЫЙ СИСТЕМНЫЙ РАЗРЫВ!',life:1.4,max:1.4});}
      this.updateRobertSpecialAttacks(e);
    }
    if(world===14&&e.bossDef?.id==='robert_great'&&e.phase>=2&&this.t>=e.robertFractureAt){e.robertFractureAt=this.t+(e.phase===4?2.8:4.8);const count=e.phase+1;for(let i=0;i<count;i++){const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols);this.blockedUntil[r][c]=this.t+3.5;e.row=r;e.y=205+r*100;this.pushEffect({kind:'realityFracture',x:159+c*112,y:e.y,life:.8,max:.8});}if(e.phase>=4){this.discoRaveUntil=this.t+5;for(const foe of this.enemiesLive)if(!foe.dead&&!foe.boss)foe.boost=Math.max(foe.boost||1,1.55);}}
    const cadence=(e.bossDef.abilityCadence?.[Math.max(0,e.phase-1)]||6)/Math.max(1,e.phaseBuff||1);
    if(this.t>=e.abilityAt&&!e.dead){
      this.pushEffect({kind:'bossTelegraph',x:e.x,y:e.y,life:.65,max:.65,row:e.row,phase:e.phase});
      this.bossTelegraphUntil=this.t+.6;
      if(world===0){
        this.spawnEnemy(e.phase>=3?'boarfast':'boar',Math.floor(Math.random()*this.lanes),1+e.phase*.05);
        if(e.phase>=2)this.destroyGuyAt(Math.floor(Math.random()*this.cols));
        if(e.phase>=3){const r=(e.row+1+Math.floor(Math.random()*2))%this.lanes;e.row=r;e.y=205+r*100;this.pushEffect({kind:'bossStrike',x:640,y:e.y,life:.5,max:.5,row:r});}
      }else if(world===1){
        const r=Math.floor(Math.random()*this.lanes);
        for(let c=0;c<this.cols;c++){const g=this.cells[r][c];if(g&&!g.dead)this.damageGuy(g,Math.round((55+e.phase*18)*e.phaseBuff));}
        this.spawnEnemy('gunboar',r,1+e.phase*.06);
        if(e.phase>=3)this.spawnEnemy('muborov',(r+2)%this.lanes,1.1);
        this.pushEffect({kind:'bossSweep',x:640,y:205+r*100,life:.55,max:.55,row:r});
      }else if(world===2){
        const r=Math.floor(Math.random()*this.lanes);e.row=r;e.y=205+r*100;
        this.spawnEnemy('pillboar',(r+2)%this.lanes,1+e.phase*.05);
        if(e.phase>=2)this.spawnEnemy('balloon',(r+3)%this.lanes,1.05);
        if(e.phase>=3){for(let i=0;i<Math.min(2,e.phase-1);i++)this.spawnEnemy('boarfast',(r+i+1)%this.lanes,1.1);}
        this.pushEffect({kind:'bossMirror',x:e.x,y:e.y,life:.65,max:.65});
      }else if(world===3){
        const volleys=Math.min(5,1+e.phase);
        for(let i=0;i<volleys;i++)this.projectiles.push({x:e.x-20,y:205+(i%this.lanes)*100,target:null,speed:-420-(e.phase*35),damage:Math.round((45+e.phase*12)*e.phaseBuff),type:'footballBoss',life:3.4,hitIds:[],hitGuys:true});
        const r=Math.floor(Math.random()*this.lanes);e.row=r;e.y=205+r*100;
        if(e.phase>=3)this.spawnEnemy('boarfast',(r+1)%this.lanes,1.12);
        this.pushEffect({kind:'bossVolley',x:e.x,y:e.y,life:.7,max:.7});
      }else if(world>=5){
        const m=e.bossDef.mechanics||[];
        if(world===5){
          if(this.t>=e.newBossAt){
            e.newBossAt=this.t+(e.phase>=3?5.2:7.5);
            const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols);
            this.blockedUntil[r][c]=this.t+5+e.phase*.5;
            this.pushEffect({kind:'bossGrease',x:159+c*112,y:205+r*100,life:.8,max:.8});
            this.spawnEnemy(e.phase>=3?'fatboar':'boar',r,1.1+e.phase*.08);
            if(e.phase>=3)for(let i=0;i<2;i++)this.spawnEnemy('demonboar',(r+i+1)%this.lanes,1.1);
          }
        }else if(world===6){
          if(this.t>=e.newBossAt){
            e.newBossAt=this.t+(e.phase>=3?5.5:8);
            const col=Math.floor(Math.random()*this.cols);
            for(let r=0;r<this.lanes;r++)this.blockedUntil[r][col]=this.t+3.5+e.phase*.5;
            this.pushEffect({kind:'bossCube',x:159+col*112,y:405,life:.8,max:.8});
            if(e.phase>=3){const r=Math.floor(Math.random()*this.lanes);this.spawnEnemy('cubeboar',r,1.2);}
          }
        }else if(world===7){
          if(this.t>=e.newBossAt){
            e.newBossAt=this.t+7;
            this.discoRaveUntil=this.t+12;
            for(const foe of this.enemiesLive)if(!foe.dead&&!foe.boss)foe.boost=Math.max(foe.boost||1,1.25+e.phase*.12);
            this.pushEffect({kind:'rave',x:640,y:360,life:1.2,max:1.2});
            this.pushText({x:640,y:110,text:'🪩 ФИНАЛЬНЫЙ РЕЙВ!',life:1.2,max:1.2});
          }
        }else if(world===8){
          if(this.t>=e.newBossAt){
            e.newBossAt=this.t+(e.phase>=3?5.5:8.5);
            const pool=this.guys.filter(g=>!g.dead&&!g.temp);
            if(pool.length>=2){const a=pool[Math.floor(Math.random()*pool.length)],b=pool.find(x=>x!==a);if(a&&b){const ax=a.x,ay=a.y,ar=a.row,ac=a.col;a.x=b.x;a.y=b.y;a.row=b.row;a.col=b.col;b.x=ax;b.y=ay;b.row=ar;b.col=ac;this.cells[a.row][a.col]=a;this.cells[b.row][b.col]=b;}}
            this.pushEffect({kind:'verity',x:e.x,y:e.y,life:.8,max:.8});
          }
        }else if(world===9){
          if(this.t>=e.newBossAt){
            e.newBossAt=this.t+(e.phase>=3?5:8);
            const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols);
            this.blockedUntil[r][c]=this.t+4;
            this.spawnEnemy('jokerboar',r,1.2);
            this.pushEffect({kind:'bossMaze',x:159+c*112,y:205+r*100,life:.8,max:.8});
          }
        }else if(world===10){
          if(this.t>=e.newBossAt){
            e.newBossAt=this.t+(e.phase>=3?4.6:7);
            const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols);
            this.blockedUntil[r][c]=this.t+6;
            this.pushEffect({kind:'acid',x:159+c*112,y:205+r*100,life:.9,max:.9});
            e.row=r;e.y=205+r*100;e.x=1160-Math.random()*700;
            if(e.phase>=3)this.spawnEnemy('mutantbeetle',r,1.2);
          }
        }else if(world===11){
          if(this.t>=e.newBossAt){
            e.newBossAt=this.t+(e.phase>=3?4.5:7);
            const rows=[e.row,(e.row+1)%this.lanes];
            for(const r of rows)for(let c=0;c<this.cols;c++){const g=this.cells[r][c];if(g&&!g.dead)this.damageGuy(g,24+e.phase*10);}
            this.pushEffect({kind:'dragonFire',x:e.x,y:e.y,life:.8,max:.8});
            if(e.phase>=3)this.spawnEnemy('littledragon',Math.floor(Math.random()*this.lanes),1.2);
          }
        }else if(world===12){
          if(this.t>=e.newBossAt){
            e.newBossAt=this.t+(e.phase>=3?4.8:7);
            const active=this.enemiesLive.filter(x=>!x.dead&&!x.boss);
            const sample=active.length?active[Math.floor(Math.random()*active.length)]:null;
            if(sample){sample.boost=Math.max(sample.boost||1,1.45+e.phase*.1);sample.hp=Math.min(sample.maxHp,sample.hp+120);this.pushEffect({kind:'labBeam',x:sample.x,y:sample.y,life:.8,max:.8});}
            if(e.phase>=3)this.spawnEnemy('chickenherd',Math.floor(Math.random()*this.lanes),1.15);
          }
        }else if(world===13){
          if(this.t>=e.newBossAt){
            e.newBossAt=this.t+(e.phase>=3?4.2:6.8);
            const antIds=['scientistboar','antboar','boar303','entityboar','smile303','aintboar','notfoundboar','scaryboar'];
            for(let i=0;i<1+Math.min(3,e.phase-1);i++)this.spawnEnemy(antIds[Math.floor(Math.random()*antIds.length)],Math.floor(Math.random()*this.lanes),1.15+e.phase*.05);
            this.pushEffect({kind:'antColony',x:e.x,y:e.y,life:.9,max:.9});
          }
        }else{
          if(this.t>=e.newBossAt){
            e.newBossAt=this.t+(e.phase>=3?3.6:6.2);
            const r=Math.floor(Math.random()*this.lanes),c=Math.floor(Math.random()*this.cols);
            this.blockedUntil[r][c]=this.t+4.5;
            this.spawnEnemy(['boar','gunboar','armored','muborov','saefag'][Math.floor(Math.random()*5)],r,1.25+e.phase*.12);
            this.pushEffect({kind:'robertStorm',x:159+c*112,y:205+r*100,life:.8,max:.8});
            if(e.phase>=3){this.discoRaveUntil=this.t+6;for(const foe of this.enemiesLive)if(!foe.dead&&!foe.boss)foe.boost=Math.max(foe.boost||1,1.4);}
          }
        }
      }else{
        // ЛЮЦИФРАУД вызывает Саэфагов Боровых в 5 раз реже:
        // полноценная пачка появляется только на каждом пятом цикле способности.
        e.luciSaefagSummonCount=(e.luciSaefagSummonCount||0)+1;
        if(e.luciSaefagSummonCount%5===0){
          const count=Math.min(4,1+e.phase);
          for(let i=0;i<count;i++)this.spawnEnemy('saefag',Math.floor(Math.random()*this.lanes),1+e.phase*.08);
        }
        const r=Math.floor(Math.random()*this.lanes);
        for(let c=0;c<this.cols;c++){const g=this.cells[r][c];if(g&&!g.dead)this.damageGuy(g,Math.round((60+e.phase*20)*e.phaseBuff));}
        if(e.phase>=3){for(let c=0;c<this.cols;c++){const g=this.cells[(r+2)%this.lanes][c];if(g&&!g.dead)this.damageGuy(g,Math.round(35*e.phaseBuff));}}
        this.pushEffect({kind:'bossPortal',x:960,y:205+r*100,life:.7,max:.7,row:r,phase:e.phase});
      }
      e.abilityAt=this.t+cadence;
    }
    const speedBoost=1+((e.phase-1)*0.08);
    e.baseSpeed=e.bossDef.speed*Number(e.bossDef.speedScale||1)*speedBoost;
    if(e.phase>=4&&this.t>this.bossFlashUntil){
      this.bossFlashUntil=this.t+0.8;
      this.pushEffect({kind:'bossPulse',x:e.x,y:e.y,life:.35,max:.35});
    }
  }

  updateRobertSpecialAttacks(e){
    if(!e||e.dead)return;
    const p=e.phase||1;
    const next=(base,high)=>this.t+(p===4?high:base);
    if(!Number.isFinite(e.robertDestructiveFireAt))e.robertDestructiveFireAt=this.t+7;
    if(!Number.isFinite(e.robertFrostAt))e.robertFrostAt=this.t+12;
    if(!Number.isFinite(e.robertElectroAt))e.robertElectroAt=this.t+18;
    if(!Number.isFinite(e.robertCollisionAt))e.robertCollisionAt=this.t+24;
    if(!Number.isFinite(e.robertShadowsAt))e.robertShadowsAt=this.t+32;
    if(!Number.isFinite(e.robertAuthorityAt))e.robertAuthorityAt=this.t+40;
    if(this.t>=e.robertDestructiveFireAt){e.robertDestructiveFireAt=next(34,18);for(const g of this.guys.filter(g=>!g.dead&&!g.invulnerable))this.damageGuy(g,100);this.global.fireUntil=Math.max(this.global.fireUntil||0,this.t+1.4);this.pushEffect({kind:'bossFun',variant:'robertDestructiveFire',x:1280,y:360,life:1.6,max:1.6});this.pushEffect({kind:'bossPulse',x:640,y:360,life:.7,max:.7});this.pushText({x:640,y:112,text:'🔥 РАЗРУШИТЕЛЬНЫЙ ОГОНЬ · 100 УРОНА ВСЕМ',life:1.55,max:1.55});this.audio.sfx('boom');}
    if(this.t>=e.robertFrostAt){e.robertFrostAt=next(44,24);this.robertFrostUntil=this.t+20;for(const g of this.guys.filter(g=>!g.dead&&!g.invulnerable)){g.robertFrostFloatingUntil=this.t+20;g.robertFrozenUntil=this.t+20;const gd=this.characters.find(x=>x.id===g.char)||{};if((gd.type==='bomb'||gd.type==='doom')&&Number(g.aux||0)>this.t&&Number(g.aux)<=this.t+20){g.robertFrostDetonateAt=Number(g.aux);g.robertFrostAbilityDamage=this.stat(g.char,'damage',gd.damage||0)*this.stat(g.char,'abilityMultiplier',1);g.robertFrostRadius=Number(gd.range)||200;}}this.pushEffect({kind:'bossFun',variant:'robertFrostStorm',x:640,y:360,life:20,max:20});this.pushText({x:640,y:112,text:'❄ МОРОЗНАЯ СТУЖА · 20 СЕКУНД',life:1.45,max:1.45});this.audio.sfx('boom');}
    if(p>=2&&this.t>=e.robertElectroAt){e.robertElectroAt=next(48,26);this.robertElectroUntil=this.t+10;for(const g of this.guys)g.robertElectroTickAt=this.t;this.pushEffect({kind:'bossFun',variant:'robertElectroCataclysm',x:640,y:300,life:10,max:10});this.pushText({x:640,y:112,text:'⚡ ЭЛЕКТРО-КАТАКЛИЗМ · 10 СЕКУНД',life:1.45,max:1.45});this.audio.sfx('boom');}
    if(p>=2&&this.t>=e.robertCollisionAt){e.robertCollisionAt=next(56,32);const free=[];for(let r=0;r<this.lanes;r++)for(let c=0;c<this.cols;c++)if(!this.cells[r][c]&&!this.robertMountainBlocked.has(`${r},${c}`)&&this.blockedUntil[r][c]<=this.t)free.push([r,c]);if(free.length>=2){let a=free[Math.floor(Math.random()*free.length)],b=free[Math.floor(Math.random()*free.length)];if(a[0]===b[0]&&a[1]===b[1])b=free.find(q=>q[0]!==a[0]||q[1]!==a[1]);if(b){const ka=`${a[0]},${a[1]}`,kb=`${b[0]},${b[1]}`;this.robertMountainBlocked.add(ka);this.robertMountainBlocked.add(kb);this.robertMountainMain.add(ka);const pair={main:{row:a[0],col:a[1]},second:{row:b[0],col:b[1]},createdAt:this.t};this.robertMountainPairs.push(pair);if(this.robertMountainPairs.length>5){const old=this.robertMountainPairs.shift(),oa=`${old.main.row},${old.main.col}`,ob=`${old.second.row},${old.second.col}`;this.robertMountainBlocked.delete(oa);this.robertMountainBlocked.delete(ob);this.robertMountainMain.delete(oa);}this.pushEffect({kind:'bossFun',variant:'robertCollision',a:{x:159+a[1]*112,y:205+a[0]*100,row:a[0],col:a[1]},b:{x:159+b[1]*112,y:205+b[0]*100,row:b[0],col:b[1]},life:1.8,max:1.8});this.pushText({x:640,y:112,text:'⛰ РАЗРУШИТЕЛЬНАЯ КОЛИЗИЯ · 2 КЛЕТКИ СЛИЯЮТСЯ',life:1.45,max:1.45});}}}
    if(p>=3&&this.t>=e.robertShadowsAt){e.robertShadowsAt=next(78,46);const pool=this.guys.filter(g=>!g.dead&&!g.invulnerable&&!g.temp),max=pool.length,count=max?1+Math.floor(Math.random()*max):0;const victims=pool.sort(()=>Math.random()-.5).slice(0,count).map(g=>({id:g.id,char:g.char,row:g.row,col:g.col,x:g.x,y:g.y,hp:g.hp,maxHp:g.maxHp}));for(const v of victims){const g=this.guys.find(x=>x.id===v.id);if(g){g.dead=true;if(this.cells[g.row]?.[g.col]===g)this.cells[g.row][g.col]=null;}}const row=Math.floor(Math.random()*this.lanes),col=Math.floor(Math.random()*this.cols);this.robertShadowState={until:this.t+15,victims,spawn:{x:159+col*112,y:205+row*100},hitAt:this.t+2};this.pushEffect({kind:'bossFun',variant:'robertFourShadows',x:159+col*112,y:205+row*100,life:15,max:15,victims:count});this.pushText({x:640,y:112,text:`☯ СИЛА ЧЕТЫРЁХ ТЕНЕЙ · УНИЧТОЖЕНО ${count}`,life:1.55,max:1.55});this.audio.sfx('boss');}
    if(this.robertShadowState){const st=this.robertShadowState;if(this.t>=st.hitAt&&this.t<st.until){st.hitAt+=2;for(const enemy of this.enemiesLive.filter(x=>!x.dead&&!x.boss&&!x.capturedGuy))this.hit(enemy,1000,'shadowNature');const robert=this.enemiesLive.find(x=>x.boss&&x.bossDef?.id==='robert_great'&&!x.dead);if(robert)this.hit(robert,1000,'shadowNature');this.pushEffect({kind:'bossFun',variant:'robertNatureStrike',x:st.spawn.x,y:st.spawn.y,life:.75,max:.75});}if(this.t>=st.until){for(const v of st.victims){let row=clamp(v.row,0,this.lanes-1),col=clamp(v.col,0,this.cols-1);if(this.cells[row]?.[col]||this.robertMountainBlocked.has(`${row},${col}`)){const free=[];for(let r=0;r<this.lanes;r++)for(let c=0;c<this.cols;c++)if(!this.cells[r][c]&&!this.robertMountainBlocked.has(`${r},${c}`))free.push([r,c]);if(free.length)[row,col]=free[0];}v.row=row;v.col=col;v.x=161+col*112;v.y=205+row*100;const ng={...v,dead:false,hidden:false,hiddenUntil:0,atk:.2,aux:0,flaueryStacks:0};this.guys.push(ng);this.cells[row][col]=ng;}this.pushEffect({kind:'bossFun',variant:'robertShadowRebirth',x:st.spawn.x,y:st.spawn.y,life:1.25,max:1.25});this.pushText({x:640,y:112,text:'☀ ВСЕ ПОГИБШИЕ ВОЗВРАЩЕНЫ',life:1.45,max:1.45});this.robertShadowState=null;}}
    if(p>=4&&this.t>=e.robertAuthorityAt&&(!this.robertAuthorityState||this.robertAuthorityState.until<=this.t)){e.robertAuthorityAt=this.t+72;const cols=[];for(let c=0;c<this.cols;c++)if(this.guys.some(g=>!g.dead&&!g.temp&&g.col===c))cols.push(c);if(cols.length){const col=cols[Math.floor(Math.random()*cols.length)],chosen=this.guys.filter(g=>!g.dead&&!g.temp&&g.col===col).map(g=>({g,old:{row:g.row,col:g.col,x:g.x,y:g.y}}));if(chosen.length){this.robertAuthorityState={until:this.t+7,chosen};for(const z of chosen){z.g.robertAuthorityUntil=this.t+7;z.g.robertAuthorityOld=z.old;if(this.cells[z.g.row]?.[z.g.col]===z.g)this.cells[z.g.row][z.g.col]=null;z.g.x=e.x-75;z.g.y=205+z.g.row*100;}this.pushEffect({kind:'bossFun',variant:'robertAuthority',x:e.x,y:e.y,life:7,max:7,targets:chosen.map(z=>({x:z.old.x,y:z.old.y}))});this.pushText({x:640,y:112,text:'👁 ВЛАСТЬ РОБЕРТА · СТОЛБЕЦ ПОДЧИНЁН',life:1.5,max:1.5});this.audio.sfx('boss');}}}
    if(this.robertAuthorityState&&this.t>=this.robertAuthorityState.until){const free=[];for(let r=0;r<this.lanes;r++)for(let c=0;c<this.cols;c++)if(!this.cells[r][c]&&!this.robertMountainBlocked.has(`${r},${c}`)&&this.blockedUntil[r][c]<=this.t)free.push([r,c]);for(const z of this.robertAuthorityState.chosen){const g=z.g;if(!g||g.dead)continue;const pos=(!this.cells[z.old.row]?.[z.old.col]&&!this.robertMountainBlocked.has(`${z.old.row},${z.old.col}`))?[z.old.row,z.old.col]:(free.shift()||[z.old.row,z.old.col]);g.row=pos[0];g.col=pos[1];g.x=161+g.col*112;g.y=205+g.row*100;g.robertAuthorityUntil=0;g.robertAuthorityOld=null;this.cells[g.row][g.col]=g;}this.pushEffect({kind:'bossFun',variant:'robertAuthorityReturn',x:e.x,y:e.y,life:.9,max:.9});this.robertAuthorityState=null;}
  }
  triggerRobertSpecialAttack(e,key){
    const keys=['robertDestructiveFireAt','robertFrostAt','robertElectroAt','robertCollisionAt','robertShadowsAt','robertAuthorityAt'];
    if(!e||e.dead||e.bossDef?.id!=='robert_great'||!keys.includes(key))return false;
    const backup={};
    for(const k of keys){backup[k]=e[k];if(k!==key)e[k]=Infinity;}
    e[key]=this.t;
    this.updateRobertSpecialAttacks(e);
    for(const k of keys){if(k!==key)e[k]=backup[k];}
    return true;
  }
  buildRobertAIState(e){
    const guys=this.guys.filter(g=>!g.dead&&!g.temp).map((g,i)=>({i,id:g.id,char:g.char,hp:Math.round(g.hp),maxHp:Math.round(g.maxHp),row:g.row,col:g.col,x:Math.round(g.x),role:this.characters.find(c=>c.id===g.char)?.type||'unknown'}));
    const enemies=this.enemiesLive.filter(x=>!x.dead&&!x.boss&&!x.capturedGuy).map((x,i)=>({i,id:x.id,type:x.type,hp:Math.round(x.hp),maxHp:Math.round(x.maxHp),row:x.row,x:Math.round(x.x),boost:Number((x.boost||1).toFixed(2))}));
    const blocked=[];for(let r=0;r<this.lanes;r++)for(let c=0;c<this.cols;c++)if(this.blockedUntil[r][c]>this.t)blocked.push({row:r,col:c,remaining:+(this.blockedUntil[r][c]-this.t).toFixed(1)});
    return {phase:e.phase,hp:Math.round(e.hp),maxHp:Math.round(e.maxHp),hpRatio:+(e.hp/e.maxHp).toFixed(3),time:+this.t.toFixed(1),pills:Math.round(this.pills),guys,enemies,blocked,recent:e.robertAIHistory||[]};
  }
  applyRobertAIDecision(e,decision){
    if(!decision||typeof decision!=='object'||e.dead)return false;
    const phase=e.phase||1,cell=(r,c)=>({x:159+c*112,y:205+r*100});
    const validRow=r=>Number.isInteger(r)&&r>=0&&r<this.lanes;
    const say=typeof decision.message==='string'?decision.message.slice(0,70):'';
    if(decision.action==='row_barrage'){
      const rows=[...(Array.isArray(decision.rows)?decision.rows:[])].filter(validRow).slice(0,3);if(!rows.length)return false;
      let hits=0;for(const r of rows){for(const g of this.guys.filter(x=>!x.dead&&!x.invulnerable&&x.row===r)){this.damageGuy(g,24+phase*8);hits++;}this.pushEffect({kind:'bossFun',variant:'robertLaserRow',row:r,life:1.05,max:1.05});}
      this.pushText({x:640,y:112,text:say||'РОБЕРТ: ЛОКАЛЬНЫЙ СИСТЕМНЫЙ УДАР',life:1.1,max:1.1});return hits>0;
    }
    if(decision.action==='focus_fire'){
      const raw=Array.isArray(decision.targets)?decision.targets:[];const live=this.guys.filter(g=>!g.dead&&!g.invulnerable);const chosen=[];
      for(const idx of raw.slice(0,3)){const g=live[idx];if(g&&!chosen.includes(g))chosen.push(g);}
      if(!chosen.length)return false;for(const g of chosen){this.damageGuy(g,44+phase*12);this.pushEffect({kind:'bossFun',variant:'robertLaserTarget',x:g.x,y:g.y,life:.55,max:.55});}
      this.pushText({x:640,y:112,text:say||'РОБЕРТ: ПРИОРИТЕТНАЯ ЦЕЛЬ',life:1.0,max:1.0});return true;
    }
    if(decision.action==='fracture'){
      const cells=Array.isArray(decision.cells)?decision.cells:[];let count=0;
      for(const pos of cells.slice(0,6)){const r=Number(pos?.row),c=Number(pos?.col);if(!validRow(r)||!Number.isInteger(c)||c<0||c>=this.cols)continue;this.blockedUntil[r][c]=Math.max(this.blockedUntil[r][c],this.t+3.5);const g=this.cells[r]?.[c];if(g&&!g.dead&&!g.invulnerable)this.damageGuy(g,20+phase*6);this.pushEffect({kind:'realityFracture',x:cell(r,c).x,y:cell(r,c).y,life:.8,max:.8});count++;}
      if(count)this.pushText({x:640,y:112,text:say||'РОБЕРТ: РАЗЛОМ РЕАЛЬНОСТИ',life:1.05,max:1.05});return count>0;
    }
    if(decision.action==='spawn_pressure'){
      const rows=(Array.isArray(decision.spawnRows)?decision.spawnRows:[]).filter(validRow).slice(0,4);const types=new Set(['boar','boarfast','gunboar','armored','muborov','saefag']);let count=0;
      const spawnTypes=Array.isArray(decision.spawnTypes)?decision.spawnTypes:[];
      for(let i=0;i<Math.min(4,Math.max(rows.length,spawnTypes.length));i++){const r=rows[i%Math.max(1,rows.length)]??Math.floor(Math.random()*this.lanes);const type=types.has(spawnTypes[i])?spawnTypes[i]:['boar','boarfast','gunboar','armored'][i%4];this.spawnEnemy(type,r,1.16+phase*.08);count++;}
      if(count)this.pushText({x:640,y:112,text:say||'РОБЕРТ: ПОРТАЛЬНЫЙ ШТУРМ',life:1.0,max:1.0});return count>0;
    }
    if(decision.action==='rewind'){this.robertRewind(4.5,e);return true;}
    if(decision.action==='side_view'){this.robertSideViewUntil=this.t+8;e.robertSideViewUntil=this.t+8;e.robertCameraX=0;e.robertCameraRow=Math.floor(this.lanes/2);this.pushEffect({kind:'bossFun',variant:'robertSideView',x:640,y:380,life:8,max:8});this.pushText({x:640,y:112,text:say||'РОБЕРТ: ПОСМОТРИ НА ИЗМЕРЕНИЕ ИНАЧЕ',life:1.3,max:1.3});return true;}
    if(decision.action==='destructive_fire')return this.triggerRobertSpecialAttack(e,'robertDestructiveFireAt');
    if(decision.action==='frost_storm')return this.triggerRobertSpecialAttack(e,'robertFrostAt');
    if(decision.action==='electro_cataclysm')return this.triggerRobertSpecialAttack(e,'robertElectroAt');
    if(decision.action==='collision')return this.triggerRobertSpecialAttack(e,'robertCollisionAt');
    if(decision.action==='four_shadows')return this.triggerRobertSpecialAttack(e,'robertShadowsAt');
    if(decision.action==='robert_authority')return this.triggerRobertSpecialAttack(e,'robertAuthorityAt');
    if(decision.action==='rave'){this.discoRaveUntil=this.t+6;for(const foe of this.enemiesLive)if(!foe.dead&&!foe.boss)foe.boost=Math.max(foe.boost||1,1.45+phase*.04);this.pushEffect({kind:'rave',x:640,y:360,life:1.2,max:1.2});this.pushText({x:640,y:112,text:say||'РОБЕРТ: РЕЖИМ RAVE',life:1.0,max:1.0});return true;}
    return false;
  }
  updateRobertAI(e){
    if(!window.RobertAI?.getConfig||!window.RobertAI?.decide)return;
    const cfg=window.RobertAI.getConfig();if(!cfg.enabled||!cfg.apiKey)return;
    if(!Number.isFinite(e.robertAIAt))e.robertAIAt=this.t+10;
    if(e.robertAIBusy||this.t<e.robertAIAt)return;
    e.robertAIAt=this.t+10+Math.min(5,(e.phase||1)*.8);e.robertAIBusy=true;
    const snapshot=this.buildRobertAIState(e);
    window.RobertAI.decide(snapshot).then(result=>{
      if(!result?.ok||!result.decision)return;
      const applied=this.applyRobertAIDecision(e,result.decision);
      if(applied){
        const h=e.robertAIHistory||[];h.push({t:+this.t.toFixed(1),phase:e.phase,action:result.decision.action});e.robertAIHistory=h.slice(-5);
      }
    }).catch(err=>console.warn('Robert AI decision failed',err)).finally(()=>{e.robertAIBusy=false;});
  }
  robertCaptureHistory(){
    if(this.level.world!==14)return;
    const snap={t:this.t,guys:this.guys.filter(g=>!g.dead).map(g=>({id:g.id,char:g.char,row:g.row,col:g.col,x:g.x,y:g.y,hp:g.hp,maxHp:g.maxHp})),enemies:this.enemiesLive.filter(e=>!e.dead&&!e.boss).map(e=>({id:e.id,type:e.type,row:e.row,x:e.x,y:e.y,hp:e.hp,maxHp:e.maxHp})),pills:this.pills};
    this.robertRewindHistory.push(snap);if(this.robertRewindHistory.length>7)this.robertRewindHistory.shift();
  }
  robertRewind(seconds,e){
    const hist=this.robertRewindHistory||[];const target=hist.find(s=>s.t<=this.t-seconds)||hist[0];if(!target)return;
    for(const g of this.guys){const old=target.guys.find(x=>x.id===g.id);if(old){g.row=old.row;g.col=old.col;g.x=old.x;g.y=old.y;g.hp=Math.min(g.maxHp,old.hp);}}
    for(const en of this.enemiesLive){if(en.dead||en.boss)continue;const old=target.enemies.find(x=>x.id===en.id);if(old){en.row=old.row;en.x=old.x;en.y=old.y;en.hp=Math.min(en.maxHp,old.hp);}}
    this.pills=Math.max(0,Math.min(this.pills+90,target.pills));
    this.pushEffect({kind:'bossFun',variant:'robertRewind',x:640,y:360,life:1.6,max:1.6});this.pushText({x:640,y:112,text:'⏪ РОБЕРТ ПЕРЕМОТАЛ ВРЕМЯ НА 4.5с!',life:1.4,max:1.4});
  }
  enemiesLiveToGuy(e){return this.guys.filter(g=>!g.dead&&!g.invulnerable&&g.row===e.row&&Math.abs(g.x-e.x)<280).sort((a,b)=>b.x-a.x)[0];}
  destroyGuyAt(col){for(let r=0;r<this.lanes;r++)if(this.cells[r][col]&&!this.cells[r][col].invulnerable){this.cells[r][col].hp=0;this.cells[r][col].dead=true;this.cells[r][col]=null;break;}}
  damageGuy(g,damage){
    if(!g||g.dead||g.invulnerable)return 0;let remaining=Math.max(0,Number(damage)||0);if(!remaining)return 0;
    const root=this.getChemicalRoot(g);
    if(root&&root.chemicalPartnerId){const partner=this.guys.find(x=>x.id===root.chemicalPartnerId&&!x.dead);const shields=this.guys.filter(x=>!x.dead&&x.char==='mne_normal'&&x.anchorId===root.id);for(const sh of shields){const absorbed=Math.min(sh.shieldHp||0,remaining);if(absorbed>0){sh.shieldHp-=absorbed;remaining-=absorbed;this.pushEffect({kind:'absorb',x:root.x,y:root.y,life:.16,max:.16});}if(sh.shieldHp<=0){sh.dead=true;this.pushEffect({kind:'shieldBreak',x:root.x,y:root.y,life:.45,max:.45});}}if(remaining>0){root.chemicalHp=Math.max(0,(root.chemicalHp||3000)-remaining);root.hp=root.chemicalHp;root.maxHp=3000;if(partner){partner.chemicalHp=root.chemicalHp;partner.hp=root.chemicalHp;partner.maxHp=3000;partner.hitFlashUntil=this.t+.08;}root.hitFlashUntil=this.t+.08;if(root.chemicalHp<=0){root.dead=true;if(partner)partner.dead=true;if(this.cells[root.row]?.[root.col]===root)this.cells[root.row][root.col]=null;this.pushEffect({kind:'chemicalBreak',x:root.x,y:root.y,life:.55,max:.55});}}return damage-remaining;}
    const shields=this.guys.filter(x=>!x.dead&&x.char==='mne_normal'&&x.anchorId===g.id);for(const sh of shields){const absorbed=Math.min(sh.shieldHp||0,remaining);if(absorbed>0){sh.shieldHp-=absorbed;remaining-=absorbed;this.pushEffect({kind:'absorb',x:g.x,y:g.y,life:.16,max:.16});}if(sh.shieldHp<=0){sh.dead=true;this.pushEffect({kind:'shieldBreak',x:g.x,y:g.y,life:.45,max:.45});}}if(remaining>0){g.hp-=remaining;g.hitFlashUntil=this.t+.08;}return damage-remaining;
  }

  hit(e,damage,type='normal',visual=true,owner=null,attackMeta=null){
    if(!e||e.dead)return;const attacker=owner||this.currentAttacker;const meta=attackMeta||{};
    if(type==='electric'&&!meta.mityaResolved&&!meta.skipMitya)this.resolveMityaReaction(attacker,meta);
    if(meta.mityaMultiplier&&!meta.mityaNoMultiplier)damage*=Number(meta.mityaMultiplier)||1;
    if(this.isPotatoGuy(attacker)&&!meta.skipKurona){const kurona=this.guys.find(g=>g.char==='kuronaranz'&&!g.dead);if(kurona){damage*=2;if(Math.random()<.10&&!e.boss){e.stunUntil=Math.max(e.stunUntil||0,this.t+1);if(visual)this.pushEffect({kind:'kuronaPotatoStun',x:e.x,y:e.y,life:.35,max:.35});}}}
    if(meta.mityaStunChance&&!e.boss){meta.mityaStunIds=meta.mityaStunIds||new Set();if(!meta.mityaStunIds.has(e.id)){meta.mityaStunIds.add(e.id);if(Math.random()<meta.mityaStunChance){e.stunUntil=Math.max(e.stunUntil||0,this.t+4);if(visual)this.pushEffect({kind:'mityaStarStun',x:e.x,y:e.y,life:.55,max:.55});}}}
    if(e.boss&&e.bossDef?.id==='dottore'&&e.shield>0){const incoming=Math.max(0,Number(damage)||0);const absorbed=Math.min(e.shield,incoming);e.shield-=absorbed;if(type==='explosion'){const targets=this.guys.filter(g=>!g.dead&&!g.invulnerable&&dist(g,{x:e.x,y:e.y})<190);for(const g of targets){this.damageGuy(g,incoming);g.hitFlashUntil=this.t+.18;}if(visual)this.pushEffect({kind:'bossFun',variant:'dottoreShieldReflect',x:e.x,y:e.y,life:.55,max:.55});}else if(visual)this.pushEffect({kind:'bossFun',variant:'dottoreShieldHit',x:e.x,y:e.y,life:.18,max:.18});if(e.shield<=0){e.shield=0;if(visual)this.pushEffect({kind:'bossFun',variant:'dottoreShieldBreak',x:e.x,y:e.y,life:.7,max:.7});}if(absorbed>=incoming)return;damage=incoming-absorbed;}
    if(e.boss&&e.bossDef?.id==='disco_ball_event'&&type==='explosion'){if(visual)this.pushEffect({kind:'block',x:e.x,y:e.y,life:.18,max:.18});return;}
    if(e.capturedGuy){const dealt=Math.max(0,Number(damage)||0);e.hp-=dealt;if(visual)this.pushEffect({kind:'hit',x:e.x,y:e.y,life:.12,max:.12});if(e.hp<=0&&!e.dead){e.dead=true;this.pushEffect({kind:'bossFun',variant:'c137Freed',x:e.x,y:e.y,life:.75,max:.75});this.pushText({x:e.x,y:e.y-36,text:'ОСВОБОЖДЁН!',life:.85,max:.85});}return;}
    const d=this.enemies.find(x=>x.id===e.type);if(d?.meleeImmune&&type==='physical')return;if(d?.potatoOnly&&type!=='potato'){if(visual)this.pushEffect({kind:'block',x:e.x,y:e.y,life:.14,max:.14});return;}
    if(e.boss&&e.bossDef?.world===2&&e.phase===4&&this.t<(e.glebReflectUntil||0)&&type!=='reflected'){const targets=this.guys.filter(g=>!g.dead&&!g.invulnerable);if(targets.length){const target=targets[Math.floor(Math.random()*targets.length)];const reflected=Math.max(6,Math.round(damage*.7));this.damageGuy(target,reflected);target.hitFlashUntil=this.t+.16;this.pushEffect({kind:'bossReflectShot',x:e.x,y:e.y,tx:target.x,ty:target.y,life:.34,max:.34});this.pop(target.x,target.y-36,`-${reflected}`);}this.pushEffect({kind:'bossReflectBlock',x:e.x,y:e.y,life:.22,max:.22});return;}
    let mult=1;if(type==='electric'){if(d?.electricResist)mult=1-d.electricResist;if(d?.electricVuln)mult*=d.electricVuln;}if(d?.robot&&e.stunUntil>this.t)mult*=Number(d.stunVulnerable||1.4);if(d?.robot&&type!=='electric'&&e.stunUntil<=this.t&&d.robotHeavyArmor)mult*=Number(d.robotHeavyArmor);if(e.armor)mult*=1-e.armor;const tarZone=this.oilCells.filter(o=>o.until>this.t&&o.row===e.row&&o.col===clamp(Math.floor((e.x-105)/112),0,this.cols-1)).sort((a,b)=>Number(b.damageMult||1.25)-Number(a.damageMult||1.25))[0];if(tarZone)mult*=Number(tarZone.damageMult||1.25);if(e.shield>0){const absorbed=Math.min(e.shield,damage*mult);e.shield-=absorbed;damage-=absorbed;if(e.boss&&e.bossDef?.id==='dottore'&&visual)this.pushEffect({kind:'bossFun',variant:'dottoreShieldHit',x:e.x,y:e.y,life:.18});}e.hp-=Math.max(0,damage*mult);if(d?.jumpOnHit&&Math.random()<.13&&!e.dead){e.x=Math.min(1180,e.x-112);this.pushEffect({kind:'enemyJump',x:e.x,y:e.y,life:.35,max:.35});}if(visual)this.pushEffect({kind:'hit',x:e.x,y:e.y,life:.12,max:.12});if(e.hp<=0&&!e.dead)this.killEnemy(e);
  }
  areaHit(x,y,damage,radius,type='normal',owner=null,attackMeta=null){let hits=0;for(const e of this.enemiesLive)if(!e.dead&&!(attackMeta?.skipBossId&&e.boss&&e.bossDef?.id===attackMeta.skipBossId)&&dist(e,{x,y})<radius+(Number(e.hitRadius)||0)){this.hit(e,damage,type,true,owner,attackMeta);hits++;}this.pushEffect({kind:'boom',x,y,life:.5,max:.5,hits,radius});this.audio.sfx('boom');}
  areaHitGuys(x,y,damage,radius){let hits=0;for(const g of this.guys)if(!g.dead&&!g.invulnerable&&dist(g,{x,y})<radius){this.damageGuy(g,damage);hits++;}return hits;}
  usePower(id){const p=this.progression.powers.find(x=>x.id===id);if(!p||this.coins<p.cost||this.powerCooldowns[id]>this.t)return false;if(this.save.serviceInfiniteCurrency){this.coins=Number.MAX_SAFE_INTEGER;this.save.currency=this.coins;}else{this.coins-=p.cost;this.save.currency=this.coins;}this.persist();this.powerCooldowns[id]=this.t+0.8;this.savePowerStat();if(id==='fire'){this.global.fireUntil=this.t+5;}
    else if(id==='ice'){this.global.iceUntil=this.t+5;for(const e of this.enemiesLive){e.slowUntil=this.t+5;if(e.capturedGuy)this.hit(e,45,'ice');}}
    else if(id==='electric'){let n=0;for(const e of [...this.enemiesLive].sort((a,b)=>a.x-b.x)){if(n>=8)break;this.hit(e,150,'electric');this.pushEffect({kind:'zap',x:e.x,y:e.y,life:.25,max:.25});n++;}}
    else if(id==='nourish'){this.pills+=100;for(const g of this.guys)if(!g.dead)g.hp=Math.min(g.maxHp,g.hp+160);this.pushEffect({kind:'heal',x:640,y:400,life:1,max:1});}
    this.audio.sfx(p.sfx||`power_${id}`);this.pop(640,100,`${p.name}  −${p.cost} 🪙`);return true;}
  savePowerStat(){this.save.stats.powers=(this.save.stats.powers||0)+1;if(this.save.daily)this.save.daily.progress.powers=(this.save.daily.progress.powers||0)+1;this.persist();}
  updateEffects(dt){for(const fx of this.effects)fx.life-=dt;for(const t of this.texts)t.life-=dt;for(const g of this.guys)if(!g.dead){if(g.burnUntil>this.t)this.damageGuy(g,10*dt);if(g.poisonUntil>this.t)this.damageGuy(g,7*dt);if(g.tempBuffUntil>this.t)g.damageBuff=g.tempBuff||1;else g.damageBuff=1;}if(this.waveBanner.life>0)this.waveBanner.life-=dt;}
  cleanup(){
    for(const g of this.guys){
      if((g.dead||g.hp<=0)&&g.char==='hologram'&&!g.reviveUsed&&!g.reviveAt){g.hp=Math.round(g.maxHp*.68);g.dead=false;g.reviveUsed=true;g.reviveAt=this.t+5.0;g.hiddenUntil=g.reviveAt;this.pushEffect({kind:'hologramRevive',x:g.x,y:g.y,life:1.0,max:1.0});this.pushText({x:g.x,y:g.y-38,text:'ГАЛОГРАММА ВОССТАНОВИТСЯ · 5с',life:1.2,max:1.2});}
      if(g.dead||g.hp<=0){if(g.char==='freidjor'&&!g.deathTriggered){g.deathTriggered=true;this.areaHit(g.x,g.y,95,300,'electric');this.pushEffect({kind:'freidjorDeath',x:g.x,y:g.y,life:.9,max:.9,radius:300});}}
    }
    this.saltZones=this.saltZones.filter(z=>z.until>this.t);this.marmeladPoisonCells=this.marmeladPoisonCells.filter(z=>z.until>this.t);
    if(this.effects.length>this.maxEffects)this.effects.splice(0,this.effects.length-this.maxEffects);if(this.texts.length>this.maxTexts)this.texts.splice(0,this.texts.length-this.maxTexts);this.guys=this.guys.filter(g=>{if(g.dead||g.hp<=0){if(this.cells[g.row]?.[g.col]===g)this.cells[g.row][g.col]=null;return false}return true});this.oilCells=this.oilCells.filter(o=>o.until>this.t);this.enemiesLive=this.enemiesLive.filter(e=>!e.dead);this.projectiles=this.projectiles.filter(p=>p.life>0);this.effects=this.effects.filter(x=>x.life>0);this.texts=this.texts.filter(x=>x.life>0);}
  shouldWin(){
    if(this.level.endless)return false;
    const duration=Math.max(1,Number(this.level.durationTargetSec)||240);
    if(this.level.boss||this.level.miniBoss)return this.bossSpawned&&this.waveIndex>=this.level.waves.length&&this.pendingSpawns.filter(x=>!x.__surgeMarker).length===0&&!this.enemiesLive.some(e=>e.boss&&!e.dead);
    return this.t>=duration&&this.pendingSpawns.filter(x=>!x.__surgeMarker).length===0&&!this.enemiesLive.some(e=>!e.dead);
  }
  end(win){if(!this.running)return;this.running=false;this.save.currency=this.coins;this.persist();this.onEnd({win,score:this.score,pills:this.pills,coins:this.coins,kills:this.kills,boss:this.level.boss});}
  killEnemy(e){if(e.capturedGuy){e.dead=true;return;}if(e.boss&&e.bossDef?.id==='cube_c137'){for(const x of this.enemiesLive)if(x.capturedGuy&&!x.dead){x.dead=true;this.pushEffect({kind:'bossFun',variant:'c137Freed',x:x.x,y:x.y,life:.7,max:.7});}}if(e.boss&&e.bossDef?.id==='disco_ball_event'){for(const x of this.enemiesLive)if(x.discoHunter&&!x.dead)x.dead=true;for(const fx of this.effects)if(fx.kind==='discoSmallBall')fx.life=0;}e.dead=true;if(e.radioactive){const reward=Math.min(80,20+Math.round(e.maxHp*.12));this.pills+=reward;this.pop(e.x,e.y-30,`+${reward} 💊`);this.pushEffect({kind:'radiationDeath',x:e.x,y:e.y,life:.7,max:.7});}const d=e.boss?e.bossDef:this.enemies.find(x=>x.id===e.type);this.score+=d?.reward||10;this.kills++;const coinDrop=Math.random()<.18;if(coinDrop)this.coins+=1;this.pop(e.x,e.y-30,`${coinDrop?'+1 🪙':''}`.trim()||'ПОБЕДА');this.audio.sfx(e.boss?'boss':`enemy_${e.type}`);if(d?.tomb||e.type==='tomb'){const c=clamp(Math.floor((e.x-105)/112),0,this.cols-1);this.graves[e.row][c]=this.t+12;}}
  pop(x,y,text){this.pushText({x,y,text,life:1,max:1});}
  draw(){
    const c=this.ctx;
    // Field renderer v20: every frame starts from a known canvas state.
    c.save();
    c.setTransform(1,0,0,1,0,0);
    c.globalAlpha=1;
    c.globalCompositeOperation='source-over';
    c.filter='none';
    c.clearRect(0,0,this.canvas.width,this.canvas.height);
    c.setTransform(this.scaleX,0,0,this.scaleY,0,0);
    this.drawBackground(c);
    const sideView=this.robertSideViewUntil>this.t && Number(this.level.world)===14;
    if(sideView){
      this.drawSidePerspective(c);
      for(const tx of this.texts){
        c.globalAlpha=clamp(tx.life/tx.max,0,1);c.fillStyle='#fff';c.font='900 19px system-ui';c.textAlign='center';
        c.fillText(tx.text,tx.x,tx.y-(1-tx.life/tx.max)*28);
      }
      this.drawWaveBanner(c);if(this.bossSplash&&this.bossSplash.until>this.t)this.drawBossSplash(c);c.restore();return;
    }
    this.drawGrid(c);
    this.drawRobertMountains(c);
    this.drawGraves(c);
    this.drawLinks(c);
    for(const g of this.guys)this.drawGuy(c,g);for(const g of this.guys)if(!g.dead&&g.char==='mitya_genshing')this.drawMityaSupport(c,g);
    for(const e of this.enemiesLive)this.drawEnemy(c,e);
    for(const p of this.projectiles)this.drawProjectile(c,p);
    for(const fx of this.effects)this.drawEffect(c,fx);
    for(const tx of this.texts){
      c.globalAlpha=clamp(tx.life/tx.max,0,1);
      c.fillStyle='#fff';c.font='900 19px system-ui';c.textAlign='center';
      c.fillText(tx.text,tx.x,tx.y-(1-tx.life/tx.max)*28);
    }
    this.drawWaveBanner(c);
    if(this.bossSplash&&this.bossSplash.until>this.t)this.drawBossSplash(c);
    c.restore();
  }
  drawSidePerspective(c){
    const lane=Math.round(this.robertCameraRow??Math.floor(this.lanes/2));
    const y=404;
    c.save();
    // Darkened cinematic side-on lane: only the currently selected row exists in view.
    c.fillStyle='rgba(3,6,12,.42)';c.fillRect(0,104,1280,572);
    c.fillStyle='rgba(10,16,25,.86)';c.beginPath();c.roundRect(72,250,1136,315,28);c.fill();
    const floor=c.createLinearGradient(0,300,0,560);floor.addColorStop(0,'rgba(120,150,190,.07)');floor.addColorStop(1,'rgba(0,0,0,.34)');c.fillStyle=floor;c.fillRect(90,280,1100,245);
    // Perspective rails
    c.strokeStyle='rgba(180,220,255,.16)';c.lineWidth=2;c.beginPath();c.moveTo(92,515);c.lineTo(1188,515);c.stroke();c.beginPath();c.moveTo(92,318);c.lineTo(1188,318);c.stroke();
    for(let i=0;i<10;i++){const x=110+i*118;c.strokeStyle='rgba(255,255,255,.045)';c.beginPath();c.moveTo(x,318);c.lineTo(x+22,515);c.stroke();}
    // Single visible row of cells.
    for(let col=0;col<this.cols;col++){const x=105+col*112;c.fillStyle='rgba(255,255,255,.075)';c.beginPath();c.roundRect(x,355,108,86,10);c.fill();c.strokeStyle='rgba(220,240,255,.16)';c.stroke();}
    // Only entities from the currently visible logical lane are drawn.
    for(const g of this.guys){if(g.dead||g.row!==lane)continue;this.drawGuy(c,{...g,y:y-10});}for(const g of this.guys){if(g.dead||g.row!==lane||g.char!=='mitya_genshing')continue;this.drawMityaSupport(c,{...g,y:y-10},y-10);}
    for(const e of this.enemiesLive){if(e.dead||e.row!==lane)continue;this.drawEnemy(c,{...e,y:y+8});}
    for(const p of this.projectiles){if(p.dead||p.row!==undefined&&p.row!==lane)continue;this.drawProjectile(c,{...p,y:y+(p.y-y)*.15});}
    for(const fx of this.effects){if(fx.row!==undefined&&fx.row!==lane)continue;if(fx.points&&Array.isArray(fx.points)&&fx.row===undefined)continue;this.drawEffect(c,fx);}
    c.save();c.globalAlpha=.96;c.fillStyle='rgba(8,12,20,.92)';c.fillRect(24,112,570,72);c.fillStyle='#fff';c.font='900 21px system-ui';c.textAlign='left';c.fillText('РОБЕРТ: ПЕРСПЕКТИВА ПЕРЕКЛЮЧЕНА',42,141);c.font='700 15px system-ui';c.fillStyle='#b9d7ff';c.fillText(`ВИДИМА ТОЛЬКО ЛИНИЯ ${lane+1} / ${this.lanes}`,42,166);c.fillStyle='rgba(255,255,255,.72)';c.fillText('ЗАЖМИ ЛКМ И ТЯНИ ВВЕРХ/ВНИЗ — КАМЕРА ПЕРЕХОДИТ МЕЖДУ ЛИНИЯМИ',42,188);c.restore();
    // Lane selector / depth marker.
    const markerY=250+(lane/(Math.max(1,this.lanes-1)))*62;c.fillStyle='rgba(255,255,255,.12)';c.fillRect(940,238,240,4);c.fillStyle='#fff';c.fillRect(940+(lane/(Math.max(1,this.lanes-1)))*240-4,230,8,20);
    c.restore();
  }
  drawWaveBanner(c){const b=this.waveBanner;if(!b||b.life<=0)return;const a=clamp(b.life/Math.max(.001,b.max),0,1);const intro=1-a;const ease=Math.sin(Math.min(1,intro*1.35)*Math.PI*.5);const y=356-(ease*22);c.save();c.globalAlpha=Math.min(1,a+.18);c.fillStyle=`rgba(7,8,14,${.34*a})`;c.fillRect(0,0,1280,720);const grad=c.createLinearGradient(120,0,1160,0);grad.addColorStop(0,'rgba(25,10,16,.10)');grad.addColorStop(.5,'rgba(10,10,18,.88)');grad.addColorStop(1,'rgba(25,10,16,.10)');c.fillStyle=grad;c.fillRect(0,190,1280,330);c.strokeStyle=`rgba(255,214,105,${.28*a})`;c.lineWidth=2;c.beginPath();c.moveTo(105,300);c.lineTo(1175,300);c.stroke();c.beginPath();c.moveTo(105,414);c.lineTo(1175,414);c.stroke();for(let i=0;i<14;i++){const xx=140+i*78+Math.sin(this.t*2.4+i)*8;c.fillStyle=`rgba(255,225,122,${.18*a})`;c.beginPath();c.arc(xx,350+Math.sin(this.t*3+i)*24,2.5+(i%3),0,Math.PI*2);c.fill();}c.textAlign='center';c.shadowBlur=24;c.shadowColor='rgba(255,174,66,.55)';c.fillStyle='#fff3cf';c.font='900 58px system-ui';c.fillText(b.title,640,y);c.shadowBlur=0;c.font='700 21px system-ui';c.fillStyle='#ffd76f';c.fillText(b.sub,640,y+42);c.font='800 14px system-ui';c.fillStyle='rgba(255,255,255,.72)';c.fillText('ПРИГОТОВЬСЯ',640,y+72);c.restore();}
  drawBackground(c){
    const w=Number(this.level.world)||0;
    const seed=((Number(this.level.number)||1)*37+w*101)%997;
    const FIELD={x:80,y:104,w:1120,h:572,bottom:676};
    const colors={
      0:['#203c2a','#102219','#0b1510'],1:['#33254a','#181329','#0d0b18'],2:['#20435a','#102532','#0a151d'],3:['#50331d','#25180e','#110c08'],4:['#4b222b','#241018','#0f090e'],
      5:['#1f4c78','#15364f','#0b1828'],6:['#4d426d','#241f3d','#110f20'],7:['#6a326a','#271a45','#0e1226'],8:['#556847','#263a2b','#11191a'],9:['#244e53','#172e3b','#0b151d'],
      10:['#4b5b31','#28331e','#10170f'],11:['#46355e','#251b3c','#120f1e'],12:['#3b6d8e','#21405b','#101c2b'],13:['#53636c','#27323a','#11181d'],14:['#353157','#1a1930','#0a0d18']
    };
    const p=colors[Math.min(14,Math.max(0,w))]||colors[5];

    // Base: no missing-image dependency and no translucent "random color" layer.
    c.save();
    c.globalAlpha=1;
    c.fillStyle='#080d15';
    c.fillRect(0,0,1280,720);

    // Header band.
    const header=c.createLinearGradient(0,0,0,104);
    header.addColorStop(0,'#111b2a');header.addColorStop(1,'#0a111c');
    c.fillStyle=header;c.fillRect(0,0,1280,104);
    c.fillStyle='rgba(114,223,185,.10)';c.fillRect(0,103,1280,2);

    // Field frame with a controlled multi-stop background.
    c.beginPath();c.roundRect(FIELD.x,FIELD.y,FIELD.w,FIELD.h,22);c.clip();
    const bg=c.createLinearGradient(FIELD.x,FIELD.y,FIELD.x+FIELD.w,FIELD.bottom);
    bg.addColorStop(0,p[0]);bg.addColorStop(.38,p[1]);bg.addColorStop(1,p[2]);
    c.fillStyle=bg;c.fillRect(FIELD.x,FIELD.y,FIELD.w,FIELD.h);

    // Depth: large low-contrast light pools, always underneath gameplay.
    const glow1=c.createRadialGradient(280,220,40,280,220,520);
    glow1.addColorStop(0,'rgba(255,255,255,.10)');glow1.addColorStop(.45,'rgba(255,255,255,.035)');glow1.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=glow1;c.fillRect(FIELD.x,FIELD.y,FIELD.w,FIELD.h);
    const glow2=c.createRadialGradient(1010,560,30,1010,560,560);
    glow2.addColorStop(0,'rgba(0,0,0,0)');glow2.addColorStop(.55,'rgba(0,0,0,.04)');glow2.addColorStop(1,'rgba(0,0,0,.28)');
    c.fillStyle=glow2;c.fillRect(FIELD.x,FIELD.y,FIELD.w,FIELD.h);

    // World-specific art, deliberately clipped to the field.
    this.drawWorldBackdrop(c,w,FIELD,seed);
    c.restore();

    // Field frame and header text are separate from the terrain layer.
    c.save();
    c.strokeStyle='rgba(185,218,255,.18)';c.lineWidth=2;c.beginPath();c.roundRect(FIELD.x,FIELD.y,FIELD.w,FIELD.h,22);c.stroke();
    c.strokeStyle='rgba(255,255,255,.045)';c.lineWidth=1;c.beginPath();c.roundRect(FIELD.x+6,FIELD.y+6,FIELD.w-12,FIELD.h-12,17);c.stroke();
    c.textAlign='left';c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=9;
    c.fillStyle='#f7fbff';c.font='900 25px system-ui';c.fillText(this.level.name,24,36);
    c.shadowBlur=0;c.fillStyle='#b8c8dc';c.font='600 13px system-ui';
    const rules=Array.isArray(this.level.specialRules)?this.level.specialRules.join(' • '):'';
    if(rules)c.fillText(rules,24,61);
    c.fillStyle='rgba(255,255,255,.42)';c.font='800 10px system-ui';c.letterSpacing='0.12em';c.fillText(`ПОЛЕ V22  •  МИР ${w+1}`,24,84);c.letterSpacing='normal';

    // Entry/exit rails behind the cells.
    c.fillStyle='rgba(5,10,16,.50)';c.fillRect(72,136,24,532);c.fillRect(1178,136,30,532);
    c.fillStyle='rgba(114,223,185,.35)';c.fillRect(78,150,4,506);c.fillStyle='rgba(255,112,130,.55)';c.fillRect(1198,150,4,506);
    for(let r=0;r<this.lanes;r++){
      const y=155+r*100+48;
      c.fillStyle='rgba(255,255,255,.04)';c.fillRect(96,y,1080,1);
    }
    c.restore();

    // Ability overlays stay subtle and never replace the field.
    c.save();c.beginPath();c.rect(FIELD.x,FIELD.y,FIELD.w,FIELD.h);c.clip();
    if(this.global.fireUntil>this.t){c.fillStyle='rgba(255,105,35,.085)';c.fillRect(FIELD.x,FIELD.y,FIELD.w,FIELD.h);}
    if(this.global.iceUntil>this.t){c.fillStyle='rgba(100,200,255,.075)';c.fillRect(FIELD.x,FIELD.y,FIELD.w,FIELD.h);}
    c.restore();
  }

  drawWorldBackdrop(c,w,field,seed){
    const S=seededFieldRand(seed);
    c.save();c.beginPath();c.roundRect(field.x,field.y,field.w,field.h,22);c.clip();
    const fx=field.x,fy=field.y,fw=field.w,fh=field.h;
    if(w===5){
      for(let i=0;i<70;i++){const x=fx+S()*fw,y=fy+S()*fh,r=.5+S()*1.8;c.fillStyle=`rgba(220,245,255,${.22+S()*.38})`;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
      c.strokeStyle='rgba(151,220,255,.08)';c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();c.arc(980,230,90+i*34,0,Math.PI*2);c.stroke();}
      c.fillStyle='rgba(116,218,255,.08)';c.beginPath();c.arc(1020,230,46,0,Math.PI*2);c.fill();
    } else if(w===6){
      c.strokeStyle='rgba(205,172,255,.09)';c.lineWidth=2;for(let i=0;i<14;i++){const x=fx+30+i*82;c.beginPath();c.moveTo(x,fy);c.lineTo(x-110,field.bottom);c.stroke();}
      c.fillStyle='rgba(171,132,255,.06)';for(let i=0;i<12;i++){const x=fx+70+S()*(fw-140),y=fy+40+S()*(fh-80);c.beginPath();c.arc(x,y,20+S()*32,0,Math.PI*2);c.fill();}
    } else if(w===7){
      for(let i=0;i<9;i++){const x=fx+i*135;c.save();c.translate(x,fy);c.rotate(.18);c.fillStyle=i%2?'rgba(85,242,255,.055)':'rgba(255,60,213,.06)';c.fillRect(-18,0,34,fh+80);c.restore();}
      for(let i=0;i<14;i++){const x=fx+S()*fw,y=fy+S()*fh,r=8+S()*28;c.fillStyle=i%2?'rgba(255,72,205,.065)':'rgba(80,246,255,.065)';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
    } else if(w===8){
      c.strokeStyle='rgba(214,241,202,.08)';c.lineWidth=1;for(let x=fx;x<fx+fw;x+=56){c.beginPath();c.moveTo(x,fy);c.lineTo(x,field.bottom);c.stroke();}for(let y=fy;y<field.bottom;y+=56){c.beginPath();c.moveTo(fx,y);c.lineTo(fx+fw,y);c.stroke();}
      for(let i=0;i<26;i++){const x=fx+S()*fw,y=fy+S()*fh,s=8+S()*18;c.fillStyle=i%3===0?'rgba(89,141,72,.09)':'rgba(170,150,91,.06)';c.fillRect(x,y,s,s);}
    } else if(w===9){
      for(let i=0;i<8;i++){const x=180+i*140,y=220+(i%3)*110,r=34+i*3;c.strokeStyle='rgba(99,234,244,.08)';c.lineWidth=5;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();c.strokeStyle='rgba(160,105,255,.05)';c.lineWidth=2;c.beginPath();c.arc(x,y,r+10,0,Math.PI*2);c.stroke();}
    } else if(w===10){
      c.strokeStyle='rgba(155,225,99,.08)';c.lineWidth=9;c.lineCap='round';for(let i=0;i<9;i++){const sy=fy+40+i*70;c.beginPath();c.moveTo(fx-30,sy);c.quadraticCurveTo(fx+250,sy-60,fx+420,sy+20);c.quadraticCurveTo(fx+700,sy+80,fx+fw+40,sy-10);c.stroke();}
      for(let i=0;i<36;i++){const x=fx+S()*fw,y=fy+S()*fh,r=2+S()*10;c.fillStyle='rgba(40,90,25,.09)';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
    } else if(w===11){
      c.fillStyle='rgba(8,5,14,.16)';for(let i=0;i<12;i++){const x=fx+i*100,h=60+S()*110;c.beginPath();c.moveTo(x,field.bottom);c.lineTo(x+22,field.bottom-h);c.lineTo(x+52,field.bottom);c.closePath();c.fill();}
      c.fillStyle='rgba(215,201,255,.08)';c.beginPath();c.arc(975,190,54,0,Math.PI*2);c.fill();
      for(let i=0;i<18;i++){const x=fx+S()*fw,y=fy+S()*fh;c.fillStyle='rgba(232,226,255,.11)';c.fillRect(x,y,1.5,1.5);}
    } else if(w===12){
      c.strokeStyle='rgba(191,241,255,.09)';c.lineWidth=3;for(let i=0;i<9;i++){const y=fy+42+i*66;c.beginPath();c.moveTo(fx-50,y);c.bezierCurveTo(fx+250,y-55,fx+560,y+55,fx+fw+50,y-5);c.stroke();}
      for(let i=0;i<50;i++){const x=fx+S()*fw,y=fy+S()*fh;c.fillStyle='rgba(219,250,255,.13)';c.beginPath();c.arc(x,y,1+S()*2.5,0,Math.PI*2);c.fill();}
    } else if(w===13){
      c.strokeStyle='rgba(236,247,249,.07)';c.lineWidth=1;for(let x=fx;x<fx+fw;x+=42){c.beginPath();c.moveTo(x,fy);c.lineTo(x,field.bottom);c.stroke();}for(let y=fy;y<field.bottom;y+=42){c.beginPath();c.moveTo(fx,y);c.lineTo(fx+fw,y);c.stroke();}
      for(let i=0;i<9;i++){const x=fx+80+i*120,y=fy+80+(i%4)*112;c.strokeStyle='rgba(140,240,190,.10)';c.lineWidth=2;c.beginPath();c.arc(x,y,25,0,Math.PI*2);c.stroke();}
    } else if(w===14){
      for(let i=0;i<18;i++){const y=fy+S()*fh,h=2+S()*6,x=fx+S()*fw*.6;c.fillStyle=i%3===0?'rgba(255,98,186,.08)':'rgba(97,220,255,.06)';c.fillRect(x,y,70+S()*260,h);}
      c.strokeStyle='rgba(255,255,255,.055)';c.lineWidth=1;for(let y=fy;y<field.bottom;y+=8){c.beginPath();c.moveTo(fx,y);c.lineTo(fx+fw,y);c.stroke();}
      c.fillStyle='rgba(134,112,255,.07)';c.beginPath();c.arc(1000,510,180,0,Math.PI*2);c.fill();
    } else if(w>=15&&w<=20){
      const variant=w-15; const palettes=[['#4d8a58','#253d2a','#101c15'],['#73524a','#3c2822','#18100e'],['#2d6e67','#173d39','#0b201d'],['#4b4a7c','#26284a','#111326'],['#6a618d','#342e50','#151328'],['#4f8e99','#254750','#10262b']][variant]||['#355d49','#1d3227','#0d1711'];
      c.fillStyle=palettes[2];c.fillRect(fx,fy,fw,fh);
      for(let i=0;i<18;i++){const x=fx+S()*fw,y=fy+S()*fh,r=10+S()*30;c.fillStyle=i%2?'rgba(168,255,178,.07)':'rgba(255,222,130,.06)';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
      if(variant===0||variant===4){for(let i=0;i<10;i++){const x=fx+70+i*110+(S()*20),y=fh*.58+fy+Math.sin(i*1.7)*35;c.strokeStyle='rgba(104,239,134,.16)';c.lineWidth=5;c.beginPath();c.moveTo(x,y+40);c.quadraticCurveTo(x-12,y,x,y-20);c.stroke();c.fillStyle='rgba(255,198,115,.26)';c.beginPath();c.arc(x,y-28,7,0,Math.PI*2);c.fill();}}
      if(variant===1){for(let i=0;i<22;i++){const x=fx+S()*fw,y=fy+S()*fh;c.fillStyle='rgba(255,105,90,.11)';c.beginPath();c.arc(x,y,3+S()*5,0,Math.PI*2);c.fill();}}
      if(variant===2||variant===5){c.strokeStyle='rgba(94,255,201,.14)';c.lineWidth=6;for(let i=0;i<8;i++){const y=fy+85+i*60;c.beginPath();c.moveTo(fx,y);c.quadraticCurveTo(fx+fw*.45,y-34,fx+fw,y+8);c.stroke();}}
      if(variant===3){c.strokeStyle='rgba(171,150,255,.12)';c.lineWidth=2;for(let i=0;i<18;i++){const x=fx+40+i*62;c.beginPath();c.moveTo(x,fy);c.lineTo(x-90,field.bottom);c.stroke();}}
    }
    // Common terrain texture: low-amplitude so cells remain the focus.
    c.strokeStyle='rgba(255,255,255,.025)';c.lineWidth=1;
    for(let y=fy+14;y<field.bottom;y+=24){c.beginPath();c.moveTo(fx,y);c.lineTo(fx+fw,y);c.stroke();}
    c.restore();
  }
  drawGrid(c){
    const x0=105,y0=155,cw=108,ch=96;
    c.save();
    c.textAlign='center';c.textBaseline='middle';
    // Cell shadows first, then readable plates.
    for(let r=0;r<this.lanes;r++)for(let col=0;col<this.cols;col++){
      const x=x0+col*112,y=y0+r*100;
      c.fillStyle='rgba(2,7,12,.26)';c.beginPath();c.roundRect(x+2,y+4,cw,ch,10);c.fill();
      const plate=c.createLinearGradient(x,y,x,y+ch);plate.addColorStop(0,'rgba(255,255,255,.115)');plate.addColorStop(1,(r+col)%2?'rgba(255,255,255,.060)':'rgba(255,255,255,.078)');
      c.fillStyle=plate;c.beginPath();c.roundRect(x,y,cw,ch,10);c.fill();
      c.strokeStyle='rgba(232,247,255,.19)';c.lineWidth=1.25;c.beginPath();c.roundRect(x+.5,y+.5,cw-1,ch-1,10);c.stroke();
      c.strokeStyle='rgba(255,255,255,.05)';c.beginPath();c.moveTo(x+10,y+9);c.lineTo(x+cw-10,y+9);c.stroke();
    }

    // Route guidance remains visible between cells.
    c.setLineDash([8,8]);c.strokeStyle='rgba(196,227,255,.10)';c.lineWidth=2;
    for(let r=0;r<this.lanes;r++){const y=y0+r*100+48;c.beginPath();c.moveTo(88,y);c.lineTo(1194,y);c.stroke();}
    c.setLineDash([]);

    // Salt zones.
    for(const z of this.saltZones){
      if(z.until<=this.t)continue;
      const bx=x0+z.col*112,by=y0+z.row*100,rem=clamp((z.until-this.t)/10,0,1),pulse=(Math.sin(this.t*5+z.row+z.col)+1)/2;
      c.save();c.fillStyle=`rgba(235,244,255,${.16+.12*pulse})`;c.beginPath();c.roundRect(bx+1,by+1,cw-2,ch-2,10);c.fill();
      c.strokeStyle=`rgba(255,255,255,${.62+.22*pulse})`;c.lineWidth=3;c.beginPath();c.roundRect(bx+3,by+3,cw-6,ch-6,8);c.stroke();
      c.fillStyle=`rgba(220,239,255,${.72+.18*pulse})`;
      for(let i=0;i<12;i++){const ang=i*2.399+this.t*.35,rx=bx+54+Math.cos(ang)*(21+(i%4)*10),ry=by+48+Math.sin(ang)*(18+(i%3)*12),sz=5+(i%3)*1.5;c.save();c.translate(rx,ry);c.rotate(ang);c.beginPath();c.moveTo(0,-sz);c.lineTo(sz*.72,0);c.lineTo(0,sz);c.lineTo(-sz*.72,0);c.closePath();c.fill();c.restore();}
      c.fillStyle='rgba(255,255,255,.94)';c.font='900 14px system-ui';c.fillText('СОЛЯНАЯ',bx+54,by+70);c.font='900 12px system-ui';c.fillText('КЛЕТКА',bx+54,by+85);
      c.strokeStyle=`rgba(255,255,255,${.22+.16*pulse})`;c.lineWidth=2;c.beginPath();c.arc(bx+54,by+48,29+5*pulse,0,Math.PI*2);c.stroke();
      c.fillStyle='rgba(255,255,255,.35)';c.fillRect(bx+10,by+8,88*rem,3);c.restore();
    }

    // Temporary blocked/hazard cells.
    for(let r=0;r<this.lanes;r++)for(let col=0;col<this.cols;col++)if(this.blockedUntil[r][col]>this.t){
      const bx=x0+col*112,by=y0+r*100; c.save();
      c.fillStyle=this.level.hazard==='inferno'?'rgba(255,80,30,.28)':'rgba(109,156,98,.23)';c.beginPath();c.roundRect(bx+2,by+2,cw-4,ch-4,9);c.fill();
      c.strokeStyle=this.level.hazard==='inferno'?'rgba(255,132,72,.62)':'rgba(176,221,157,.55)';c.lineWidth=2;c.beginPath();c.roundRect(bx+4,by+4,cw-8,ch-8,7);c.stroke();
      c.font='25px system-ui';c.fillStyle='#fff';c.fillText(this.level.hazard==='inferno'?'🔥':'🌿',bx+54,by+48);c.restore();
    }

    // Start marker and lane labels.
    c.fillStyle='rgba(114,223,185,.08)';c.beginPath();c.roundRect(82,150,18,506,8);c.fill();
    c.fillStyle='rgba(114,223,185,.72)';c.fillRect(78,155,4,496);
    c.fillStyle='rgba(255,112,130,.08)';c.beginPath();c.roundRect(1178,150,22,506,8);c.fill();
    c.fillStyle='rgba(255,112,130,.66)';c.fillRect(1198,155,4,496);
    for(let r=0;r<this.lanes;r++){const cy=y0+r*100+48;c.fillStyle='rgba(255,255,255,.36)';c.font='900 9px system-ui';c.fillText(String(r+1),91,cy);}
    c.restore();
  }
  drawRobertMountains(c){
    if(Number(this.level.world)!==14||!this.robertMountainPairs?.length)return;
    const x0=105,y0=155,cw=108,ch=96;
    c.save();
    for(const pair of this.robertMountainPairs){
      const A=pair.main,B=pair.second;
      const ax=x0+A.col*112,ay=y0+A.row*100,bx=x0+B.col*112,by=y0+B.row*100;
      const midx=(ax+bx)/2+54,midy=(ay+by)/2+48;
      const dx=bx-ax,dy=by-ay,ang=Math.atan2(dy,dx);
      c.shadowBlur=24;c.shadowColor='rgba(170,135,255,.65)';
      c.fillStyle='rgba(86,72,113,.96)';c.beginPath();c.moveTo(midx-44,midy+32);c.lineTo(midx-27,midy-18);c.lineTo(midx-2,midy-39);c.lineTo(midx+24,midy-16);c.lineTo(midx+43,midy+33);c.closePath();c.fill();
      c.fillStyle='rgba(134,185,232,.72)';c.beginPath();c.moveTo(midx-28,midy-16);c.lineTo(midx-3,midy-39);c.lineTo(midx+19,midy-15);c.lineTo(midx+3,midy+3);c.closePath();c.fill();
      c.strokeStyle='rgba(239,224,255,.9)';c.lineWidth=2.5;c.stroke();c.shadowBlur=0;
      c.strokeStyle='rgba(193,156,255,.35)';c.lineWidth=3;c.beginPath();c.moveTo(ax+54,ay+48);c.lineTo(midx,midy);c.lineTo(bx+54,by+48);c.stroke();
      c.save();c.translate(midx,midy+52);c.rotate(ang);c.globalAlpha=.8;c.fillStyle='#f2dfb0';c.font='900 10px system-ui';c.textAlign='center';c.fillText('2 КЛЕТКИ → 1',0,0);c.restore();
    }
    c.restore();
  }
  drawGraves(c){for(let r=0;r<this.lanes;r++)for(let col=0;col<this.cols;col++)if(this.graves[r][col]>this.t){const x=159+col*112,y=205+r*100;c.globalAlpha=.7;c.font='38px system-ui';c.textAlign='center';c.fillText('⚰️',x,y+13);c.globalAlpha=1;}}
  drawLinks(c){for(const g of this.guys){if(g.char!=='syrnik'||g.dead)continue;const o=this.guys.find(x=>x.char==='syrnik'&&x.id!==g.id&&!x.dead&&(x.row===g.row||x.col===g.col));if(o&&g.id<o.id){c.strokeStyle='rgba(125,241,255,.55)';c.lineWidth=7;c.beginPath();c.moveTo(g.x,g.y);c.lineTo(o.x,o.y);c.stroke();c.strokeStyle='rgba(226,255,255,.9)';c.lineWidth=2;c.beginPath();c.moveTo(g.x,g.y);c.lineTo(o.x,o.y);c.stroke();}}}
  drawVietnamSoldier(c,g){
    const x=g.x,y=g.y+Math.sin(this.t*9+(g.col||0)*.7)*1.8;
    const life=clamp((g.life||0)/15,0,1), pulse=.5+.5*Math.sin(this.t*10);
    c.save();c.translate(x,y);c.textAlign='center';c.textBaseline='middle';
    c.globalAlpha=.30;c.fillStyle='#000';c.beginPath();c.ellipse(0,31,30,8,0,0,Math.PI*2);c.fill();c.globalAlpha=1;
    // Boots and legs.
    c.fillStyle='#252a35';c.fillRect(-15,16,10,17);c.fillRect(5,16,10,17);
    c.fillStyle='#5a4a38';c.fillRect(-17,28,13,6);c.fillRect(4,28,13,6);
    // Backpack/body.
    c.fillStyle='#435847';c.beginPath();c.roundRect(-20,-17,40,39,10);c.fill();
    c.fillStyle='#657c61';c.fillRect(-16,-12,32,8);c.fillStyle='rgba(255,255,255,.22)';c.fillRect(-10,-11,20,3);
    // Arms.
    c.strokeStyle='#69765e';c.lineWidth=7;c.beginPath();c.moveTo(-17,-7);c.lineTo(-29,5);c.moveTo(17,-7);c.lineTo(29,4);c.stroke();
    // Head + helmet.
    c.fillStyle='#d6a77f';c.beginPath();c.arc(0,-26,12,0,Math.PI*2);c.fill();
    c.fillStyle='#4f6b55';c.beginPath();c.arc(0,-31,16,Math.PI,Math.PI*2);c.fill();c.fillRect(-16,-31,32,7);
    c.fillStyle='#27382b';c.fillRect(-11,-35,22,3);c.fillStyle='#89b77f';c.fillRect(-3,-38,6,4);
    // Rifle.
    c.strokeStyle='#24252b';c.lineWidth=5;c.beginPath();c.moveTo(13,0);c.lineTo(37,-10);c.stroke();c.lineWidth=2;c.beginPath();c.moveTo(22,-3);c.lineTo(38,-12);c.stroke();
    c.fillStyle='#181a20';c.fillRect(14,0,9,6);
    if(g.atk!==undefined&&g.atk<.11){c.fillStyle=`rgba(255,236,150,${.65+.35*pulse})`;c.beginPath();c.arc(39,-13,4+3*pulse,0,Math.PI*2);c.fill();}
    c.fillStyle='rgba(255,255,255,.15)';c.fillRect(-28,-47,56,4);
    c.fillStyle='#8df0a5';c.fillRect(-28,-47,56*life,4);
    c.fillStyle='#e7f4e9';c.font='900 10px system-ui';c.fillText('СОЛДАТ',0,46);
    c.restore();
  }
  drawMityaSupport(c,g,yOverride=null){if(!g||g.dead)return;const x=g.x,y=yOverride??g.y,front=this.cells[g.row]?.[g.col+1],back=this.cells[g.row]?.[g.col-1],electric=this.isElectricGuy(front),cold=this.isColdGuy(back),charge=clamp((g.mityaCharge||0)/100,0,1);c.save();if(electric){c.setLineDash([7,5]);c.strokeStyle='rgba(90,220,255,.8)';c.lineWidth=3;c.beginPath();c.moveTo(x+26,y);c.lineTo(front.x-30,front.y);c.stroke();c.setLineDash([]);}if(cold){c.setLineDash([4,7]);c.strokeStyle='rgba(180,235,255,.75)';c.lineWidth=2.5;c.beginPath();c.moveTo(back.x+30,back.y);c.lineTo(x-26,y);c.stroke();c.setLineDash([]);}if(electric||charge>0){c.fillStyle='rgba(5,18,32,.92)';c.fillRect(x-42,y-62,84,9);c.fillStyle='#5eeaff';c.fillRect(x-40,y-60,80*charge,5);c.strokeStyle='rgba(80,215,255,.9)';c.lineWidth=2;c.strokeRect(x-42,y-62,84,9);}if(electric&&cold){c.globalAlpha=.55+.2*Math.sin(this.t*9);c.strokeStyle='#91efff';c.lineWidth=3;c.beginPath();c.arc(x,y,51+5*Math.sin(this.t*8),0,Math.PI*2);c.stroke();}c.restore();}

  drawGuy(c,g){
    if(g.char==='vietnamSoldier'){this.drawVietnamSoldier(c,g);return;}
    const d=this.characters.find(x=>x.id===g.char);if(!d)return;
const floatLift=g.robertFrostFloatingUntil>this.t?Math.sin(this.t*7+g.row)*18:0;const authorityLift=g.robertAuthorityUntil>this.t?Math.sin(this.t*4+g.col)*8:0;const x=(g.chemicalPartner?g.x+18:g.x),y=g.y-floatLift-authorityLift;const hiddenAlpha=(g.hidden||g.hiddenUntil>this.t)?.28:1;const unitAlpha=g.char==='mne_normal'?.52:hiddenAlpha;c.globalAlpha=unitAlpha;c.fillStyle=g.char==='mne_normal'?'rgba(10,16,24,.32)':'rgba(10,16,24,.66)';c.beginPath();c.arc(x,y,39,0,Math.PI*2);c.fill();const skinId=this.save.settings?.skinsEnabled!==false?this.save.shop?.equippedSkins?.[g.char]:null;const skin=this.progression?.skins?.find(s=>s.id===skinId);this.drawSkinEffect(c,skinId,x,y,g);const im=this.assets.get(d.sprite);const isShield=g.char==='mne_normal';if(isShield){c.globalAlpha=.52;c.fillStyle='rgba(130,170,205,.12)';c.beginPath();c.arc(x,y,31,0,Math.PI*2);c.fill();c.strokeStyle='rgba(178,218,248,.68)';c.lineWidth=2;c.stroke();}if(im){c.save();if(skin?.filter)c.filter=skin.filter;if(isShield)c.globalAlpha=.5;c.drawImage(im,x-(isShield?29:37),y-(isShield?29:37),isShield?58:74,isShield?58:74);c.restore();}else{c.save();if(skin?.filter)c.filter=skin.filter;if(isShield)c.globalAlpha=.5;c.font=isShield?'34px system-ui':'42px system-ui';c.textAlign='center';c.fillText(d.icon,x,y+15);c.restore();}if(g.hitFlashUntil>this.t){c.globalAlpha=isShield?.36:1;c.fillStyle='rgba(255,255,255,.75)';c.beginPath();c.arc(x,y,isShield?35:45,0,Math.PI*2);c.fill();}c.globalAlpha=1;if(g.robertAuthorityUntil>this.t){c.save();c.globalAlpha=.75;c.strokeStyle='#ffca67';c.lineWidth=4;c.setLineDash([8,6]);c.strokeRect(x-48,y-58,96,116);c.setLineDash([]);c.restore();}if(g.robertFrozenUntil>this.t){c.save();c.globalAlpha=.72;c.strokeStyle='#d7f7ff';c.lineWidth=2;c.beginPath();c.arc(x,y,48+5*Math.sin(this.t*8+g.col),0,Math.PI*2);c.stroke();c.restore();}if(g.chemicalRootId===g.id&&g.chemicalPartnerId){c.fillStyle='#151a22';c.fillRect(x-44,y-52,88,7);c.fillStyle='#45e3ff';c.fillRect(x-44,y-52,88*clamp((g.chemicalHp||0)/3000,0,1),7);c.strokeStyle='rgba(110,240,255,.9)';c.lineWidth=2;c.beginPath();c.arc(x,y,49+3*Math.sin(this.t*5),0,Math.PI*2);c.stroke();}else if(g.hp<g.maxHp){c.fillStyle='#151a22';c.fillRect(x-38,y-48,76,6);c.fillStyle='#79dd9b';c.fillRect(x-38,y-48,76*clamp(g.hp/g.maxHp,0,1),6);}}
  drawSkinEffect(c,skinId,x,y,g){
    if(this.save.settings?.skinsEnabled===false||!skinId)return;
    const skin=this.progression?.skins?.find(s=>s.id===skinId); if(!skin)return;
    const t=this.t*4+g.row+g.col;
    const pulse=(Math.sin(t)+1)/2;
    const fx=skin.vfx||{};
    const colors=fx.colors||['#ffffff','#cfe9ff'];
    const c1=colors[0], c2=colors[1]||colors[0], aura=fx.aura||'generic', sym=fx.symbol||'✦';
    c.save(); c.textAlign='center'; c.lineCap='round'; c.lineJoin='round';
    const ringAlpha=.28+.16*pulse;
    c.strokeStyle=c1; c.lineWidth=2.5; c.globalAlpha=ringAlpha;
    c.beginPath(); c.arc(x,y,43+4*pulse,0,Math.PI*2); c.stroke();
    c.globalAlpha=.82;
    if(aura==='fire'||aura==='lava'||aura==='solar'){
      for(let i=0;i<4;i++){const a=t*.9+i*Math.PI/2, r=34+8*pulse;c.fillStyle=c1;c.beginPath();c.arc(x+Math.cos(a)*r,y+Math.sin(a)*r,2.5+(i%2),0,Math.PI*2);c.fill();}
      c.fillStyle=c2;c.font='14px system-ui';c.fillText(sym,x+28,y-28);
    } else if(aura==='ice'||aura==='winter'||aura==='crystal'){
      c.strokeStyle=c2;c.lineWidth=2;for(let i=0;i<4;i++){const a=i*Math.PI/2+t*.16;c.beginPath();c.moveTo(x+Math.cos(a)*30,y+Math.sin(a)*30);c.lineTo(x+Math.cos(a)*47,y+Math.sin(a)*47);c.stroke();}c.fillStyle=c2;c.font='14px system-ui';c.fillText(sym,x+29,y-28);
    } else if(aura==='neon'||aura==='plasma'||aura==='cyan'||aura==='cosmic'){
      c.shadowBlur=16;c.shadowColor=c1;c.strokeStyle=c1;c.lineWidth=2.5;for(let i=0;i<3;i++){const a=t*.55+i*2.1;c.beginPath();c.arc(x,y,39+i*4,a,a+1.4);c.stroke();}c.shadowBlur=0;c.fillStyle=c2;c.font='14px system-ui';c.fillText(sym,x+29,y+28);
    } else if(aura==='gold'||aura==='bronze'||aura==='copper'||aura==='chrome'||aura==='sapphire'){
      c.fillStyle=c1;for(let i=0;i<4;i++){const a=t*.45+i*1.57;c.beginPath();c.arc(x+Math.cos(a)*36,y+Math.sin(a)*36,2.4,0,Math.PI*2);c.fill();}c.fillStyle=c2;c.font='14px system-ui';c.fillText(sym,x+28,y-29);
    } else if(aura==='shadow'||aura==='obsidian'||aura==='void'||aura==='darkcheese'||aura==='ninja'){
      c.strokeStyle=c1;c.lineWidth=3;c.globalAlpha=.45+.18*pulse;c.beginPath();c.arc(x,y,47+pulse*3,0,Math.PI*2);c.stroke();c.fillStyle=c2;c.globalAlpha=.62;c.font='13px system-ui';c.fillText(sym,x-29,y+29);
    } else if(aura==='toxic'||aura==='toxicvoid'||aura==='venom'||aura==='hazard'){
      c.fillStyle=c1;for(let i=0;i<4;i++){const ox=Math.sin(t*1.2+i*1.7)*26, oy=-22+(i%2)*38+Math.cos(t+i)*5;c.beginPath();c.arc(x+ox,y+oy,3,0,Math.PI*2);c.fill();}c.fillStyle=c2;c.font='13px system-ui';c.fillText(sym,x+30,y-27);
    } else if(aura==='water'||aura==='aqua'||aura==='mint'){
      c.strokeStyle=c1;c.lineWidth=2;for(let i=0;i<3;i++){c.beginPath();c.arc(x,y+4*i,34+i*4,0,Math.PI);c.stroke();}c.fillStyle=c2;c.font='13px system-ui';c.fillText(sym,x+29,y-26);
    } else if(aura==='rain'||aura==='moon'||aura==='ghost'){
      c.strokeStyle=c1;c.lineWidth=2;for(let i=0;i<4;i++){const xx=x-22+i*15+Math.sin(t+i)*3;c.beginPath();c.moveTo(xx,y-43);c.lineTo(xx-3,y-30);c.stroke();}c.fillStyle=c2;c.font='13px system-ui';c.fillText(sym,x+29,y+28);
    } else if(aura==='rainbow'||aura==='cherry'||aura==='rose'||aura==='sunset'||aura==='violet'||aura==='royal'){
      for(let i=0;i<5;i++){const a=t*.35+i*1.25,r=39+((i%2)*4);c.fillStyle=i%2?c1:c2;c.globalAlpha=.5+.12*pulse;c.beginPath();c.arc(x+Math.cos(a)*r,y+Math.sin(a)*r,2.7,0,Math.PI*2);c.fill();}c.globalAlpha=.85;c.fillStyle=c2;c.font='13px system-ui';c.fillText(sym,x-29,y-28);
    } else {
      c.fillStyle=c2;c.font='13px system-ui';c.fillText(sym,x+29,y-28);
      c.strokeStyle=c1;c.beginPath();c.arc(x,y,46+pulse*2,0,Math.PI*2);c.stroke();
    }
    c.restore();
  }
  drawEnemy(c,e){
    if(e.gasterWave){
      const rr=28+Math.sin(this.t*6+(e.row||0))*3; c.save(); c.translate(e.x,e.y); c.globalAlpha=.92; c.shadowBlur=20; c.shadowColor='#48f58b';
      const g=c.createLinearGradient(-rr,0,rr,0); g.addColorStop(0,'#45e7a0'); g.addColorStop(.5,'#b6ffd7'); g.addColorStop(1,'#39b9ff'); c.fillStyle=g;
      c.beginPath(); c.moveTo(-38,10); c.quadraticCurveTo(-15,-28,0,10); c.quadraticCurveTo(18,-33,40,10); c.lineTo(38,17); c.quadraticCurveTo(18,-7,0,17); c.quadraticCurveTo(-18,-8,-38,17); c.closePath(); c.fill(); c.shadowBlur=0;
      c.strokeStyle='#eaffff'; c.lineWidth=3; c.stroke(); c.font='900 10px system-ui'; c.textAlign='center'; c.fillStyle='#fff'; c.fillText('ВОЛНА',0,42); c.restore(); return;
    }
    if(e.verityMichael){c.save();c.translate(e.x,e.y);c.textAlign='center';c.fillStyle='rgba(10,10,20,.5)';c.beginPath();c.ellipse(0,32,30,8,0,0,Math.PI*2);c.fill();c.font='52px system-ui';c.fillText('🕺',0,16);c.font='900 10px system-ui';c.fillStyle='#fff';c.fillText('MICHAEL',0,45);c.restore();return;}
    if(e.packCopy){c.save();c.textAlign='center';c.fillStyle='#ffd84d';c.beginPath();c.arc(e.x,e.y,34,0,Math.PI*2);c.fill();c.fillStyle='#111';c.beginPath();c.moveTo(e.x+12,e.y);c.arc(e.x,e.y,34,-.55,.55);c.lineTo(e.x+12,e.y);c.fill();c.font='900 10px system-ui';c.fillStyle='#fff';c.fillText('КОПИЯ',e.x,e.y+49);c.restore();return;}
    if(e.thrownGuy){const d=this.characters.find(x=>x.id===e.sourceChar);c.save();c.globalAlpha=.8+.2*Math.sin(this.t*12);if(d?.sprite&&this.assets.get(d.sprite))c.drawImage(this.assets.get(d.sprite),e.x-34,e.y-34,68,68);else{c.font='42px system-ui';c.fillText(d?.icon||'🌱',e.x,e.y+14);}c.restore();return;}
    if(e.dottoreClone){c.save();c.globalAlpha=.86;c.strokeStyle='#aaf7ff';c.lineWidth=5;c.setLineDash([7,5]);c.beginPath();c.arc(e.x,e.y,45+Math.sin(this.t*7)*3,0,Math.PI*2);c.stroke();c.setLineDash([]);c.font='48px system-ui';c.textAlign='center';c.fillText('🧪',e.x,e.y+15);c.fillStyle='#fff';c.font='900 10px system-ui';c.fillText('КЛОН',e.x,e.y+48);c.restore();return;}
    if(e.capturedGuy){
      const d=this.characters.find(x=>x.id===e.sourceChar);
      if(!d)return;
      const x=e.x,y=e.y,skinId=this.save.settings?.skinsEnabled!==false?this.save.shop?.equippedSkins?.[e.sourceChar]:null;
      const skin=this.progression?.skins?.find(s=>s.id===skinId),im=this.assets.get(d.sprite);
      c.save();c.textAlign='center';c.globalAlpha=.97;
      c.strokeStyle='rgba(202,128,255,.9)';c.lineWidth=5;c.setLineDash([8,6]);c.beginPath();c.arc(x,y,47+Math.sin(this.t*8)*3,0,Math.PI*2);c.stroke();c.setLineDash([]);
      c.fillStyle='rgba(82,46,120,.28)';c.beginPath();c.arc(x,y,42,0,Math.PI*2);c.fill();
      if(im){c.save();if(skin?.filter)c.filter=skin.filter;c.drawImage(im,x-37,y-37,74,74);c.restore();}else{c.font='42px system-ui';c.fillText(d.icon,x,y+15);}
      if(skinId)this.drawSkinEffect(c,skinId,x,y,{row:e.row,col:e.col});
      for(let i=0;i<3;i++){const ang=this.t*2.1+i*Math.PI*2/3;c.fillStyle='#e0b7ff';c.beginPath();c.arc(x+Math.cos(ang)*52,y+Math.sin(ang)*52,3.5,0,Math.PI*2);c.fill();}
      c.fillStyle='#171c25';c.fillRect(x-40,y-56,80,6);c.fillStyle='#b782ff';c.fillRect(x-40,y-56,80*clamp(e.hp/e.maxHp,0,1),6);
      c.fillStyle='#efe2ff';c.font='900 10px system-ui';c.fillText('ЗАХВАЧЕН',x,y+53);
      c.restore();return;
    }
    const d=e.boss?e.bossDef:this.enemies.find(x=>x.id===e.type);if(!d)return;const x=e.x,y=e.y,scale=e.boss?1.55:(d?.heavy?1.28:1);c.save();
    if(e.boss&&d.id==='verity'){c.save();c.globalAlpha=1;c.shadowBlur=26;c.shadowColor=e.verityHatUntil>this.t?'#ff3fa4':'#9e8cff';c.fillStyle=e.verityHatUntil>this.t?'#ff4f9b':'#8d7cff';c.beginPath();c.arc(x,y,52,0,Math.PI*2);c.fill();c.shadowBlur=0;c.font='48px system-ui';c.textAlign='center';c.fillText(e.verityHatUntil>this.t?'🎩':'🖥️',x,y+15);c.fillStyle='#fff';c.font='900 11px system-ui';c.fillText('ВЕРИТИ',x,y+75);c.restore();c.save();c.fillStyle='#171c25';c.fillRect(x-58,y-88,116,8);c.fillStyle='#ff72b6';c.fillRect(x-58,y-88,116*clamp(e.hp/e.maxHp,0,1),8);c.restore();return;}
    if(e.boss&&d.id==='disco_ball_event'){
      const pulse=.5+.5*Math.sin(this.t*7),spin=this.t*1.9;
      c.globalAlpha=1; c.shadowBlur=28; c.shadowColor='#ff4bd8';
      const grad=c.createRadialGradient(x-10,y-14,6,x,y,52);grad.addColorStop(0,'#fff');grad.addColorStop(.18,'#aef9ff');grad.addColorStop(.48,'#ff7bea');grad.addColorStop(1,'#6e4dff');
      c.fillStyle=grad;c.beginPath();c.arc(x,y,52+pulse*3,0,Math.PI*2);c.fill();c.shadowBlur=0;
      c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(x,y,58,0,Math.PI*2);c.stroke();
      for(let i=0;i<14;i++){const a=spin+i*Math.PI*2/14,rr=65+6*Math.sin(this.t*5+i);c.fillStyle=i%2?'#5ff6ff':'#ffd75a';c.fillRect(x+Math.cos(a)*rr-2,y+Math.sin(a)*rr-2,4,4);}
      c.fillStyle='rgba(255,255,255,.92)';c.font='900 11px system-ui';c.textAlign='center';c.fillText('ШАР ДИСКОТЕКИ',x,y+78);
      c.restore();
      c.save();c.fillStyle='#171c25';c.fillRect(x-52,y-86,104,7);c.fillStyle='#ff79d8';c.fillRect(x-52,y-86,104*clamp(e.hp/e.maxHp,0,1),7);c.restore();
      return;
    }
    c.save();if(this.level.world===13)c.filter='grayscale(1) contrast(1.15)';c.globalAlpha=e.charmed?.72:1;c.fillStyle='rgba(10,12,16,.58)';c.beginPath();c.arc(x,y,34*scale,0,Math.PI*2);c.fill();const path=e.boss?`assets/bosses/${d.id}.png`:`assets/enemies/${e.type}.png`,im=this.assets.get(path);if(im&&!((this.level.world===13&&!e.boss)&&!e.revealed))c.drawImage(im,x-42*scale,y-42*scale,84*scale,84*scale);else{c.font=`${42*scale}px system-ui`;c.textAlign='center';c.fillText((this.level.world===13&&!e.boss&&!e.revealed)?'🐜':d.icon,x,y+15);}c.globalAlpha=1;c.fillStyle='#171c25';c.fillRect(x-40*scale,y-56*scale,80*scale,6);c.fillStyle=e.boss?'#ff7777':'#ef6d79';c.fillRect(x-40*scale,y-56*scale,80*scale*clamp(e.hp/e.maxHp,0,1),6);if(e.shield>0){c.strokeStyle='#8ad7ff';c.lineWidth=3;c.beginPath();c.arc(x,y,46*scale,0,Math.PI*2);c.stroke();}c.restore();}
  drawProjectile(c,p){
    const owner=this.guys.find(g=>g.id===p.owner);
    const sid=owner&&this.save.settings?.skinsEnabled!==false?this.save.shop?.equippedSkins?.[owner.char]:null;
    let fill=p.type==='footballBoss'?'#fff':p.type==='electric'?(p.purple?'#c68cff':'#9bf7ff'):p.type==='uv'?'#eaffff':'#ffd166';
    const skin=this.progression?.skins?.find(s=>s.id===sid);
    if(skin?.vfx?.colors?.[0]) fill=skin.vfx.colors[0];
    if(sid==='dimasik_fiery')fill='#ff8a3d';
    if(sid==='freidhor_neon')fill='#60f7ff';
    if(sid==='hammer_gold')fill='#ffd85a';
    if(sid==='kirieshka_ice')fill='#bdf5ff';
    c.save();
    if(p.type==='hellhammer'){
      // Молот ада — реальный летящий молот размером ровно 3×3 клетки поля.
      const w=336,h=300;
      c.globalAlpha=.28;c.shadowBlur=34;c.shadowColor='#71eaff';
      c.strokeStyle='#71eaff';c.lineWidth=4;
      c.strokeRect(p.x-w/2+8,p.y-h/2+8,w-16,h-16);
      c.globalAlpha=1;c.shadowBlur=0;
      const im=this.assets.get('assets/effects/hellhammer_mjollnir.png');
      c.save();
      if(skin?.filter)c.filter=skin.filter;
      if(im)c.drawImage(im,p.x-w/2,p.y-h/2,w,h);
      else{
        c.font='250px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('🔨',p.x,p.y);
      }
      c.restore();
      c.restore();
      return;
    }
    // v24.4: strong attack readability. Every projectile gets a visible trail so even new guys are easy to read.
    const trailLen = p.type==='hellhammer'?58:(p.type==='uv'?72:(p.type==='ice'?34:28));
    const trailAlpha = p.type==='uv'?.26:.20;
    c.globalAlpha=trailAlpha; c.strokeStyle=fill; c.lineWidth=p.type==='hellhammer'?8:4;
    c.beginPath();c.moveTo(p.x-trailLen,p.y);c.lineTo(p.x-4,p.y);c.stroke();
    c.globalAlpha=1; c.shadowBlur=14;c.shadowColor=fill;c.fillStyle=fill;
    c.beginPath();c.arc(p.x,p.y,p.type==='boomerang'?10:(p.type==='hellhammer'?11:7),0,Math.PI*2);c.fill();
    c.shadowBlur=0;
    if(p.type==='boomerang'){c.font=`${sid==='hammer_gold'?22:20}px system-ui`;c.textAlign='center';c.fillText('🔨',p.x,p.y+7);}
    else if(p.type==='electric'){c.strokeStyle='#e7ffff';c.lineWidth=2;c.beginPath();c.moveTo(p.x-14,p.y+3);c.lineTo(p.x-3,p.y-8);c.lineTo(p.x+4,p.y+4);c.lineTo(p.x+15,p.y-4);c.stroke();}
    else if(owner&&sid==='dimasik_fiery'){c.font='12px system-ui';c.fillText('🔥',p.x,p.y-11);}
    else if(p.type==='hellhammer'){c.font='36px system-ui';c.textAlign='center';c.fillText('⚡🔨',p.x,p.y+11);c.strokeStyle='#fff0a0';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,22,0,Math.PI*2);c.stroke();}
    else if(p.type==='granite'){c.fillStyle='#9da8b5';c.beginPath();c.arc(p.x,p.y,7,0,Math.PI*2);c.fill();c.fillStyle='#e5eaf0';c.beginPath();c.arc(p.x-2.2,p.y-2.2,2,0,Math.PI*2);c.fill();}
    else if(p.type==='stormcloud'){c.fillStyle=p.purple?'rgba(160,105,255,.97)':'rgba(130,145,165,.95)';c.beginPath();const rr=p.purple?14:9;c.arc(p.x-12,p.y,rr,0,Math.PI*2);c.arc(p.x+2,p.y-7,rr+2,0,Math.PI*2);c.arc(p.x+15,p.y,rr-1,0,Math.PI*2);c.fill();c.strokeStyle=p.purple?'#f1ceff':'#9ff7ff';c.lineWidth=p.purple?3:2;c.beginPath();c.moveTo(p.x+1,p.y+5);c.lineTo(p.x-3,p.y+16);c.lineTo(p.x+4,p.y+14);c.stroke();}
    else if(p.type==='potato'){c.fillStyle='#d5a24b';c.beginPath();c.ellipse(p.x,p.y,8,6,0,0,Math.PI*2);c.fill();}
    else if(p.type==='ice'){c.fillStyle='#d9fbff';c.beginPath();for(let i=0;i<6;i++){const a=Math.PI*2*i/6;c.lineTo(p.x+Math.cos(a)*9,p.y+Math.sin(a)*9);}c.closePath();c.fill();}
    c.restore();
  }
  drawEffect(c,fx){
    const a=clamp(fx.life/Math.max(.001,fx.max),0,1), p=1-a, pulse=(Math.sin((this.t*18)+(fx.x||0)*.02)+1)/2;
    c.save(); c.globalAlpha=a; c.lineCap='round'; c.lineJoin='round';
    const burst=(color,size=28,count=8)=>{
      c.strokeStyle=color; c.lineWidth=2.5;
      for(let i=0;i<count;i++){
        const ang=(Math.PI*2/count)*i, r=size*(.25+p*.9), len=size*(.18+.2*a);
        c.beginPath(); c.moveTo(fx.x+Math.cos(ang)*r,fx.y+Math.sin(ang)*r); c.lineTo(fx.x+Math.cos(ang)*(r+len),fx.y+Math.sin(ang)*(r+len)); c.stroke();
      }
    };
    if(fx.kind==='mityaChargePulse'){c.strokeStyle=fx.star?'#baf6ff':'#55ddff';c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,25+28*pulse,0,Math.PI*2);c.stroke();}else if(fx.kind==='mityaStar'){c.strokeStyle='#dffcff';c.shadowBlur=18;c.shadowColor='#52e9ff';c.lineWidth=5;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(fx.tx,fx.ty);c.stroke();c.shadowBlur=0;burst('#76ecff',48,10);}else if(fx.kind==='mityaContinuous'){c.strokeStyle='#5fe1ff';c.lineWidth=3;c.beginPath();for(let i=0;i<7;i++){const u=i/6,xx=fx.x+(fx.tx-fx.x)*u,yy=fx.y+(fx.ty-fx.y)*u+Math.sin(u*18+this.t*14)*8;i===0?c.moveTo(xx,yy):c.lineTo(xx,yy);}c.stroke();}else if(fx.kind==='mityaStarStun'){c.strokeStyle='#bfefff';c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,20+22*pulse,0,Math.PI*2);c.stroke();burst('#e5fbff',28,9);}else if(fx.kind==='mityaFreidjorStar'){c.strokeStyle='#d8adff';c.lineWidth=5;c.beginPath();c.arc(fx.x,fx.y,42+10*pulse,0,Math.PI*2);c.stroke();burst('#a56bff',56,12);}else if(fx.kind==='chemicalCombo'){c.strokeStyle='#60efff';c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,44+8*pulse,0,Math.PI*2);c.stroke();}else if(fx.kind==='chemicalPulse'){c.strokeStyle='#54e5ff';c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,(fx.radius||180)*p,0,Math.PI*2);c.stroke();burst('#bff7ff',52,10);}else if(fx.kind==='chemicalBreak'){c.strokeStyle='#aef8ff';c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,30+45*p,0,Math.PI*2);c.stroke();burst('#74eaff',58,12);}else if(fx.kind==='saltTrapArmed'){c.strokeStyle='#d8faff';c.lineWidth=4;c.setLineDash([5,5]);c.strokeRect(fx.x-48,fx.y-48,96,96);c.setLineDash([]);}else if(fx.kind==='saltTrapConvert'){c.strokeStyle='#b9f8ff';c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,28+24*p,0,Math.PI*2);c.stroke();burst('#eaffff',34,8);}else if(fx.kind==='daniilRoll'){c.strokeStyle='rgba(255,140,50,.5)';c.lineWidth=5;c.beginPath();c.moveTo(fx.x-60,fx.y+24);c.lineTo(fx.x-8,fx.y+24);c.stroke();}else if(fx.kind==='daniilRollHit'){c.strokeStyle='#ffd16e';c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,20+24*p,0,Math.PI*2);c.stroke();burst('#ffe4a2',26,8);}else if(fx.kind==='daniilRollEnd'){c.strokeStyle='#ff9a48';c.lineWidth=5;c.beginPath();c.arc(fx.x,fx.y,25+38*p,0,Math.PI*2);c.stroke();}else if(fx.kind==='hellhammerTurn'){c.strokeStyle='#d5f8ff';c.lineWidth=5;c.beginPath();c.arc(fx.x,fx.y,34+22*pulse,0,Math.PI*2);c.stroke();burst('#adf1ff',45,10);}else if(fx.kind==='hellhammerReturn'){c.strokeStyle='#c7f5ff';c.lineWidth=5;c.beginPath();c.moveTo(fx.x+52,fx.y);c.lineTo(fx.x-52,fx.y);c.stroke();burst('#e8fdff',38,10);}else if(fx.kind==='kuronaPotatoStun'){c.strokeStyle='#ffd66e';c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,19+18*pulse,0,Math.PI*2);c.stroke();}else if(fx.kind==='trueDescendedStrike'){c.save();c.lineWidth=6;c.strokeStyle='#dffcff';c.shadowBlur=22;c.shadowColor='#52e9ff';c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(fx.tx,fx.ty);c.stroke();c.shadowBlur=0;burst('#baf6ff',42,12);c.restore();}else if(fx.kind==='boom'){
      c.strokeStyle='#ffd166';c.lineWidth=8;c.beginPath();c.arc(fx.x,fx.y,(fx.radius||110)*p+20,0,Math.PI*2);c.stroke();
      c.fillStyle=`rgba(255,214,90,${.16*a})`;c.beginPath();c.arc(fx.x,fx.y,(fx.radius||110)*p+7,0,Math.PI*2);c.fill();burst('#fff0a8',Math.min(80,fx.radius||70),10);
      if(fx.hits){c.font='900 12px system-ui';c.fillStyle='#fff';c.textAlign='center';c.fillText(`${fx.hits} ЦЕЛ.`,fx.x,fx.y+4);}
    }else if(fx.kind==='footballLaunch'){
      c.strokeStyle=`rgba(255,208,90,${.35+.4*a})`;c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,7+22*p,0,Math.PI*2);c.stroke();
      c.fillStyle='#fff';c.beginPath();c.arc(fx.x+12*p,fx.y,5,0,Math.PI*2);c.fill();
      c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=2;c.beginPath();c.moveTo(fx.x-5,fx.y);c.lineTo(fx.x-22,fx.y);c.stroke();burst('#ffd166',30,6);
    }else if(fx.kind==='kirieSlash'){
      c.strokeStyle=`rgba(255,108,120,${.75*a})`;c.lineWidth=7;
      c.beginPath();c.arc(fx.x,fx.y,34+18*p,-.9,.55);c.stroke();
      c.strokeStyle=`rgba(255,235,220,${.9*a})`;c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,28+15*p,-.9,.55);c.stroke();
      burst('#ff8797',22,5);
    }else if(fx.kind==='freidhorArc'){
      c.strokeStyle=`rgba(113,249,255,${.9*a})`;c.lineWidth=4;
      c.beginPath();c.moveTo(fx.x-32,fx.y+14);c.lineTo(fx.x-12,fx.y-15);c.lineTo(fx.x+3,fx.y+6);c.lineTo(fx.x+18,fx.y-18);c.lineTo(fx.x+34,fx.y);c.stroke();
      c.strokeStyle='rgba(232,255,255,.95)';c.lineWidth=1.5;c.stroke();burst('#66e7ff',24,6);
    }else if(fx.kind==='kovshDrop'){
      c.strokeStyle=`rgba(255,210,92,${.8*a})`;c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,12+25*p,0,Math.PI*2);c.stroke();
      c.fillStyle='#ffe27d';c.font='14px system-ui';c.textAlign='center';c.fillText('💊',fx.x-18*p,fx.y-18*p);c.fillText('💊',fx.x+18*p,fx.y-12*p);burst('#ffd166',28,7);
    }else if(fx.kind==='dichProduce'){
      c.strokeStyle=`rgba(120,235,171,${.7*a})`;c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,10+28*p,0,Math.PI*2);c.stroke();
      c.font='15px system-ui';c.textAlign='center';c.fillText('💊',fx.x-18*p,fx.y-17*p);c.fillText('🪙',fx.x+18*p,fx.y-10*p);burst('#8ff0bf',26,8);
    }else if(fx.kind==='solCharm'){
      c.strokeStyle=`rgba(233,156,255,${.85*a})`;c.lineWidth=3;c.beginPath();
      for(let i=0;i<=24;i++){const q=i/24*Math.PI*2.2, r=8+q*7*p;const xx=fx.x+Math.cos(q)*r,yy=fx.y+Math.sin(q)*r;c.lineTo(i?xx:xx,yy);}c.stroke();
      c.font='22px system-ui';c.textAlign='center';c.fillText('✦',fx.x,fx.y-20*p);burst('#d98cff',26,7);
    }else if(fx.kind==='hammerWindup'){
      c.strokeStyle=`rgba(255,210,90,${.75*a})`;c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,22+20*p,(-1.5+p*1.8),(1.2+p*1.2));c.stroke();
      c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=2;c.beginPath();c.moveTo(fx.x-20,fx.y+12);c.lineTo(fx.x+20,fx.y-12);c.stroke();burst('#ffd166',24,5);
    }else if(fx.kind==='shieldBash'){
      c.strokeStyle=`rgba(132,214,255,${.8*a})`;c.lineWidth=5;c.beginPath();c.arc(fx.x,fx.y,24+20*p,Math.PI*.15,Math.PI*.85);c.stroke();
      c.fillStyle=`rgba(100,190,255,${.08*a})`;c.beginPath();c.arc(fx.x,fx.y,30+18*p,0,Math.PI*2);c.fill();burst('#91dcff',25,6);
    }else if(fx.kind==='mishaSpikes'){
      c.strokeStyle=`rgba(117,236,133,${.9*a})`;c.lineWidth=4;
      for(let i=-2;i<=2;i++){const xx=fx.x+i*9; c.beginPath();c.moveTo(xx,fx.y+13);c.lineTo(xx+8,fx.y-18-12*Math.abs(i%2));c.stroke();}
      burst('#75ec85',25,6);
    }else if(fx.kind==='charge'){
      const col=fx.tint==='doom'?'#d94b73':'#ff9e5c';c.strokeStyle=`rgba(${fx.tint==='doom'?'217,75,115':'255,158,92'},${.72*a})`;c.lineWidth=5;c.beginPath();c.arc(fx.x,fx.y,20+52*p,0,Math.PI*2);c.stroke();burst(col,34,10);
    }else if(fx.kind==='mineFlash'){
      c.strokeStyle=`rgba(111,216,255,${.9*a})`;c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,12+30*p,0,Math.PI*2);c.stroke();
      c.fillStyle=`rgba(111,216,255,${.15*a})`;c.beginPath();c.arc(fx.x,fx.y,22+35*p,0,Math.PI*2);c.fill();burst('#82e5ff',28,8);
    }else if(fx.kind==='linkBurst'){
      c.strokeStyle=`rgba(195,252,255,${.9*a})`;c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,10+22*p,0,Math.PI*2);c.stroke();
      c.strokeStyle='#7eefff';c.lineWidth=2;c.beginPath();c.moveTo(fx.x-26,fx.y);c.lineTo(fx.x-8,fx.y-12);c.lineTo(fx.x+8,fx.y+8);c.lineTo(fx.x+28,fx.y-4);c.stroke();burst('#a5f7ff',24,7);
    }else if(fx.kind==='denisPeek'){
      c.strokeStyle=`rgba(255,255,255,${.6*a})`;c.lineWidth=2;c.setLineDash([4,4]);c.beginPath();c.arc(fx.x,fx.y,25+12*p,0,Math.PI*2);c.stroke();c.setLineDash([]);c.fillStyle=`rgba(255,255,255,${.55*a})`;c.beginPath();c.arc(fx.x,fx.y-5,5+4*p,0,Math.PI*2);c.fill();
    }else if(fx.kind==='daniilTrail'){
      c.strokeStyle=`rgba(255,137,53,${.82*a})`;c.lineWidth=7;
      c.beginPath();c.moveTo(fx.x-80*p,fx.y+8);c.lineTo(fx.x-20*p,fx.y-2);c.lineTo(fx.x+55*p,fx.y+4);c.stroke();
      c.strokeStyle='rgba(255,224,140,.8)';c.lineWidth=2;c.stroke();burst('#ff9b4a',30,6);
    }else if(fx.kind==='zap'){
      c.strokeStyle='#9bf6ff';c.lineWidth=5;c.beginPath();c.moveTo(fx.x-26,fx.y+15);c.lineTo(fx.x-8,fx.y-17);c.lineTo(fx.x+5,fx.y+7);c.lineTo(fx.x+24,fx.y-16);c.stroke();burst('#d7ffff',22,5);
    }else if(fx.kind==='charm'||fx.kind==='charmHit'){
      c.strokeStyle=`rgba(235,155,255,${.6*a})`;c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y-24,22+12*p,0,Math.PI*2);c.stroke();c.font='26px system-ui';c.textAlign='center';c.fillText(fx.kind==='charm'?'✨':'💢',fx.x,fx.y-30);burst('#e59bff',24,6);
    }else if(fx.kind==='bossRoots'){
      const grow=1-p, sway=Math.sin(this.t*6+(fx.row||0))*5;c.strokeStyle=`rgba(93,205,112,${.88*a})`;c.lineWidth=5;
      for(let i=0;i<5;i++){const dx=(i-2)*9; c.beginPath();c.moveTo(fx.x+dx,fx.y+32);c.quadraticCurveTo(fx.x+dx+sway,fx.y,fx.x+dx*1.5,fx.y-38*grow);c.stroke();}
      c.strokeStyle='rgba(205,255,171,.9)';c.lineWidth=2;c.beginPath();c.arc(fx.x,fx.y,22+25*p,0,Math.PI*2);c.stroke();burst('#9df089',34,9);
    }else if(fx.kind==='bossRush'){
      c.fillStyle=`rgba(255,154,63,${.10+.16*a})`;c.fillRect(90,fx.y-48,1080,96);c.strokeStyle=`rgba(255,181,82,${.82*a})`;c.lineWidth=7;c.beginPath();c.moveTo(110,fx.y);c.lineTo(1160,fx.y);c.stroke();
      for(let i=0;i<9;i++){const xx=140+i*115+Math.sin(this.t*7+i)*10;c.fillStyle=`rgba(255,214,103,${.5*a})`;c.beginPath();c.arc(xx,fx.y-22+(i%2)*42,4,0,Math.PI*2);c.fill();}
    }else if(fx.kind==='bossQuake'){
      c.fillStyle=`rgba(116,235,132,${.08+.18*a})`;c.fillRect(90,fx.y-50,1080,100);c.strokeStyle=`rgba(160,255,150,${.9*a})`;c.lineWidth=4;c.beginPath();c.moveTo(100,fx.y);for(let i=0;i<22;i++){const xx=100+i*50;const yy=fx.y+Math.sin(i*1.7+this.t*18)*10;c.lineTo(xx,yy);}c.stroke();burst('#b7ff9f',42,10);
    }else if(fx.kind==='bossEcho'){
      c.globalAlpha=.8*a;c.strokeStyle='#bf91ff';c.lineWidth=4;c.setLineDash([9,7]);for(let k=0;k<3;k++){c.beginPath();c.arc(fx.x+k*28,fx.y,44-k*10,0,Math.PI*2);c.stroke();}c.setLineDash([]);c.globalAlpha=a;c.font='32px system-ui';c.textAlign='center';c.fillText('🪞',fx.x,fx.y+10);burst('#cfadff',38,10);
    }else if(fx.kind==='bossOffside'){
      const top=155,bottom=655;c.strokeStyle=`rgba(255,224,90,${.72*a})`;c.lineWidth=6;c.setLineDash([10,8]);c.beginPath();c.moveTo(fx.x,top);c.lineTo(fx.x,bottom);c.stroke();c.setLineDash([]);c.fillStyle=`rgba(255,220,80,${.11*a})`;c.fillRect(fx.x-22,top,44,bottom-top);c.font='30px system-ui';c.textAlign='center';c.fillText('⚠',fx.x,195);
    }else if(fx.kind==='bossCurve'){
      for(let i=0;i<3;i++){const y=fx.y+(i-1)*28;c.strokeStyle=`rgba(255,240,170,${.5*a})`;c.lineWidth=4;c.beginPath();c.moveTo(fx.x-10,y);c.quadraticCurveTo(fx.x-80,y-35+i*20,fx.x-150,y+22-i*18);c.stroke();}c.font='28px system-ui';c.textAlign='center';c.fillText('⚽',fx.x,fx.y+10);burst('#ffe7a1',36,9);
    }else if(fx.kind==='bossCurveHit'){
      c.strokeStyle=`rgba(255,227,110,${.9*a})`;c.lineWidth=5;c.beginPath();c.arc(fx.x,fx.y,18+25*p,0,Math.PI*2);c.stroke();c.fillStyle=`rgba(255,245,190,${.25*a})`;c.beginPath();c.arc(fx.x,fx.y,12+16*p,0,Math.PI*2);c.fill();burst('#fff0af',24,7);
    }else if(fx.kind==='bossKick'){
      c.fillStyle=`rgba(89,187,255,${.10+.20*a})`;c.fillRect(90,fx.y-46,1080,92);c.strokeStyle=`rgba(100,212,255,${.9*a})`;c.lineWidth=5;c.beginPath();c.moveTo(115,fx.y);c.lineTo(1160,fx.y);c.stroke();c.font='34px system-ui';c.textAlign='center';c.fillText('⚽',160+p*920,fx.y-12);burst('#7ddcff',40,10);
    }else if(fx.kind==='bossRain'){
      for(let i=0;i<15;i++){const xx=120+i*76+(i%2)*14, yy=185+((i*37)%360)*p;c.strokeStyle=`rgba(255,94,79,${.45+.35*a})`;c.lineWidth=4;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-10,yy+28+10*p);c.stroke();}c.fillStyle=`rgba(255,60,54,${.10+.16*a})`;c.fillRect(90,fx.y-50,1080,100);
    }else if(fx.kind==='bossSeal'){
      c.strokeStyle=`rgba(255,77,91,${.88*a})`;c.lineWidth=5;c.beginPath();c.arc(fx.x,fx.y,30+35*p,0,Math.PI*2);c.stroke();c.strokeStyle=`rgba(255,205,85,${.7*a})`;c.lineWidth=2;c.beginPath();c.moveTo(fx.x-16,fx.y-16);c.lineTo(fx.x+16,fx.y+16);c.moveTo(fx.x+16,fx.y-16);c.lineTo(fx.x-16,fx.y+16);c.stroke();burst('#ff7f83',30,8);
    }else if(fx.kind==='bossGrease'){c.fillStyle=`rgba(255,211,79,${.16+.22*a})`;c.beginPath();c.ellipse(fx.x,fx.y,70+45*p,35+20*p,0,0,Math.PI*2);c.fill();burst('#ffe089',42,12);
    }else if(fx.kind==='bossCube'){c.strokeStyle=`rgba(165,214,255,${.85*a})`;c.lineWidth=6;c.save();c.translate(fx.x,fx.y);c.rotate(p*.8);c.strokeRect(-28-26*p,-28-26*p,56+52*p,56+52*p);c.rotate(Math.PI/4);c.strokeRect(-20-20*p,-20-20*p,40+40*p,40+40*p);c.restore();burst('#8fd8ff',40,10);
    }else if(fx.kind==='verity'){c.strokeStyle=`rgba(255,255,255,${.8*a})`;c.lineWidth=3;for(let i=0;i<4;i++){c.strokeRect(fx.x-54+i*8-p*10,fx.y-42+i*5-p*8,108-i*16+2*p,84-i*10+2*p);}burst('#bcd5ff',28,8);
    }else if(fx.kind==='bossMaze'){c.strokeStyle=`rgba(80,240,255,${.85*a})`;c.lineWidth=4;for(let i=0;i<4;i++){c.beginPath();c.moveTo(fx.x-70+i*35,fx.y-54);c.lineTo(fx.x-70+i*35,fx.y+54);c.stroke();}burst('#7df7ff',30,8);
    }else if(fx.kind==='acidBossMove'){c.strokeStyle=`rgba(104,255,104,${.85*a})`;c.lineWidth=5;c.beginPath();c.arc(fx.x,fx.y,22+70*p,0,Math.PI*2);c.stroke();c.fillStyle=`rgba(122,255,89,${.16*a})`;c.beginPath();c.arc(fx.x,fx.y,42+30*p,0,Math.PI*2);c.fill();burst('#baff9d',32,9);
    }else if(fx.kind==='dragonFire'){for(let i=0;i<7;i++){const xx=fx.x-20-i*55;const yy=fx.y+Math.sin(i+this.t*7)*18;c.fillStyle=`rgba(255,105,54,${.7*a})`;c.beginPath();c.arc(xx,yy,10+4*a,0,Math.PI*2);c.fill();}burst('#ffbd69',34,9);
    }else if(fx.kind==='labBeam'){c.strokeStyle=`rgba(107,236,255,${.8*a})`;c.lineWidth=4;c.beginPath();c.moveTo(fx.x,fx.y-58);c.lineTo(fx.x,fx.y+58);c.stroke();for(let i=0;i<5;i++){c.beginPath();c.arc(fx.x,fx.y,(i+1)*10+15*p,0,Math.PI*2);c.stroke();}burst('#8defff',28,8);
    }else if(fx.kind==='antColony'){c.strokeStyle=`rgba(255,255,255,${.8*a})`;c.lineWidth=3;c.setLineDash([4,6]);for(let i=0;i<4;i++){c.beginPath();c.arc(fx.x,fx.y,26+i*18+8*p,0,Math.PI*2);c.stroke();}c.setLineDash([]);burst('#fff',34,9);
    }else if(fx.kind==='robertStorm'){c.fillStyle=`rgba(184,122,255,${.12+.25*a})`;c.fillRect(90,112,1080,608);for(let i=0;i<8;i++){c.strokeStyle=`rgba(242,225,255,${.75*a})`;c.lineWidth=3;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(fx.x+(i-4)*70,fx.y+(i%2?90:-90)*p);c.stroke();}burst('#dcbfff',44,14);
    }else if(fx.kind==='shrapnelBurst'){for(let i=0;i<12;i++){const ang=Math.PI*2*i/12;c.strokeStyle=`rgba(220,210,190,${.9*a})`;c.lineWidth=4;c.beginPath();c.moveTo(fx.x+Math.cos(ang)*12,fx.y+Math.sin(ang)*12);c.lineTo(fx.x+Math.cos(ang)*(32+56*p),fx.y+Math.sin(ang)*(32+56*p));c.stroke();}burst('#efe6d1',40,12);
    }else if(fx.kind==='bankOpen'){c.strokeStyle=`rgba(255,227,122,${.9*a})`;c.lineWidth=5;c.beginPath();c.arc(fx.x,fx.y,24+65*p,0,Math.PI*2);c.stroke();c.font='28px system-ui';c.textAlign='center';c.fillText('💊',fx.x,fx.y-8);c.fillText('💊',fx.x-24,fx.y+18);c.fillText('💊',fx.x+24,fx.y+18);burst('#ffe27d',36,10);
    }else if(fx.kind==='hazard'){
      c.font='30px system-ui';c.textAlign='center';c.fillText(fx.mode==='inferno'?'🔥':'🌿',fx.x,fx.y);c.strokeStyle=fx.mode==='inferno'?'#ff7048':'#83d36f';c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,28+8*p,0,Math.PI*2);c.stroke();
    }else if(fx.kind==='elementCycle'){
      const cols=['#82e6ff','#b8ff9a','#ffd27a'],col=cols[fx.phase||0];c.strokeStyle=col;c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,34+52*p,0,Math.PI*2);c.stroke();burst(col,34,9);
    }else if(fx.kind==='realityFracture'){
      c.strokeStyle=`rgba(185,138,255,${.9*a})`;c.lineWidth=3;c.setLineDash([7,5]);c.beginPath();c.arc(fx.x,fx.y,26+50*p,0,Math.PI*2);c.stroke();c.setLineDash([]);burst('#d9b8ff',42,10);
    }else if(fx.kind==='soundWave'){
      c.strokeStyle=`rgba(255,146,231,${.8*a})`;c.lineWidth=4;for(let k=0;k<3;k++){const rr=20+k*18+30*p;c.beginPath();c.arc(fx.x,fx.y,rr,-.55,.55);c.stroke();}burst('#ff9fe9',22,6);
    }else if(fx.kind==='spawn'||fx.kind==='spawnEnemy'){
      c.strokeStyle=fx.kind==='spawnEnemy'?'#ff9d7a':'#7de7c7';c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,48*p+5,0,Math.PI*2);c.stroke();burst(fx.kind==='spawnEnemy'?'#ff9d7a':'#7de7c7',25,8);
    }else if(fx.kind==='shot'){
      c.strokeStyle='rgba(255,220,120,.95)';c.lineWidth=4;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(fx.tx,fx.ty);c.stroke();c.fillStyle='#ffe08a';c.beginPath();c.arc(fx.tx,fx.ty,9,0,Math.PI*2);c.fill();burst('#ffe08a',20,6);
    }else if(fx.kind==='multiShotHit'){
      const col=fx.type==='electric'?'#9bf6ff':fx.type==='ice'?'#d5fbff':fx.type==='potato'?'#e4b766':'#ffe08a';
      c.strokeStyle=col;c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,7+20*p,0,Math.PI*2);c.stroke();
      burst(col,22,6);
    }else if(fx.kind==='waveSurge'){
      c.strokeStyle=`rgba(255,215,100,${.9*a})`;c.lineWidth=5;c.beginPath();c.arc(fx.x,fx.y,45+190*p,0,Math.PI*2);c.stroke();
      c.strokeStyle=`rgba(255,120,80,${.65*a})`;c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,85+240*p,0,Math.PI*2);c.stroke();burst('#ffd76a',42,10);
    }else if(fx.kind==='hit'){
      c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.arc(fx.x,fx.y,10+10*p,0,Math.PI*2);c.fill();burst('#fff',18,6);
    }else if(fx.kind==='fire'){
      c.fillStyle=`rgba(255,120,40,${.7*a})`;c.beginPath();c.arc(fx.x,fx.y-12,14+6*p,0,Math.PI*2);c.fill();c.font='24px system-ui';c.textAlign='center';c.fillText('🔥',fx.x,fx.y-30);burst('#ffb24d',22,5);
    }else if(fx.kind==='heal'){
      c.font='46px system-ui';c.textAlign='center';c.fillText('💚',fx.x,fx.y);c.strokeStyle='#8ff2a6';c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,30+16*p,0,Math.PI*2);c.stroke();
    }else if(fx.kind==='link'){
      const wave=.5+.5*Math.sin(this.t*24);
      c.strokeStyle=`rgba(166,247,255,${.65+.25*a})`;c.lineWidth=5+2*a;c.beginPath();c.moveTo(fx.x1,fx.y1);c.lineTo(fx.x2,fx.y2);c.stroke();
      c.strokeStyle=`rgba(255,255,255,${.4+.4*wave})`;c.lineWidth=2;c.beginPath();c.moveTo(fx.x1,fx.y1);c.lineTo(fx.x2,fx.y2);c.stroke();
      c.fillStyle='#d9ffff';c.beginPath();c.arc(fx.x1+(fx.x2-fx.x1)*wave,fx.y1+(fx.y2-fx.y1)*wave,5,0,Math.PI*2);c.fill();
    }else if(fx.kind==='linkZap'){
      c.strokeStyle='#d9ffff';c.lineWidth=4;c.beginPath();c.moveTo(fx.x1,fx.y1);c.lineTo(fx.x,fx.y);c.lineTo(fx.x2,fx.y2);c.stroke();c.fillStyle='#fff';c.beginPath();c.arc(fx.x,fx.y,10,0,Math.PI*2);c.fill();burst('#cfffff',24,7);
    }else if(fx.kind==='bossEnter'){
      c.strokeStyle='#ff8d6d';c.lineWidth=9;c.beginPath();c.arc(fx.x,fx.y,120*p+22,0,Math.PI*2);c.stroke();burst('#ff9a7a',45,12);
    }else if(fx.kind==='bossPhase'){
      c.strokeStyle='#ff5f6d';c.lineWidth=10;c.beginPath();c.arc(fx.x,fx.y,90+p*70,0,Math.PI*2);c.stroke();c.font='bold 22px system-ui';c.fillStyle='#fff';c.textAlign='center';c.fillText(`ФАЗА ${fx.phase}`,fx.x,fx.y-62);burst('#ff6d7a',45,12);
    }else if(fx.kind==='bossTelegraph'){
      c.strokeStyle=`rgba(255,215,92,${.25+.55*a})`;c.lineWidth=6;c.setLineDash([10,9]);c.beginPath();c.arc(fx.x,fx.y,70+35*p,0,Math.PI*2);c.stroke();c.setLineDash([]);burst('#ffd766',35,8);
    }else if(fx.kind==='bossStrike'||fx.kind==='bossSweep'){
      c.fillStyle=`rgba(255,90,80,${.15+.25*a})`;c.fillRect(90,fx.y-44,1080,88);c.strokeStyle='#ff8370';c.lineWidth=4;c.beginPath();c.moveTo(110,fx.y);c.lineTo(1160,fx.y);c.stroke();
    }else if(fx.kind==='bossMirror'){
      c.strokeStyle='#b58cff';c.lineWidth=5;c.beginPath();c.moveTo(fx.x-90,fx.y-90);c.lineTo(fx.x+90,fx.y+90);c.moveTo(fx.x+90,fx.y-90);c.lineTo(fx.x-90,fx.y+90);c.stroke();
    }else if(fx.kind==='bossVolley'){
      for(let i=0;i<5;i++){c.fillStyle=`rgba(255,255,255,${.15+.15*a})`;c.beginPath();c.arc(fx.x-i*38,fx.y-20+i*10,6,0,Math.PI*2);c.fill();}
    }else if(fx.kind==='bossReflect'){
      c.strokeStyle=`rgba(190,150,255,${.55+.35*a})`;c.lineWidth=7;c.beginPath();c.arc(fx.x,fx.y,70+28*p,0,Math.PI*2);c.stroke();c.strokeStyle='rgba(236,220,255,.95)';c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,48+18*p,Math.PI*.15,Math.PI*1.85);c.stroke();burst('#c6a0ff',42,12);
    }else if(fx.kind==='bossReflectShot'){
      c.strokeStyle=`rgba(206,177,255,${.8*a})`;c.lineWidth=5;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(fx.tx,fx.ty);c.stroke();c.fillStyle='#fff1ff';c.beginPath();c.arc(fx.tx,fx.ty,8+5*p,0,Math.PI*2);c.fill();burst('#d9b7ff',24,7);
    }else if(fx.kind==='bossReflectBlock'){
      c.strokeStyle=`rgba(235,220,255,${.9*a})`;c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,34+14*p,0,Math.PI*2);c.stroke();burst('#e6d6ff',22,8);
    }else if(fx.kind==='bossSwap'){
      c.strokeStyle=`rgba(185,154,255,${.8*a})`;c.lineWidth=4;c.setLineDash([8,7]);c.beginPath();c.arc(fx.x,fx.y,95+35*p,0,Math.PI*2);c.stroke();c.setLineDash([]);burst('#b99aff',48,14);
    }else if(fx.kind==='bossPortal'){
      c.strokeStyle='#9c68ff';c.lineWidth=8;c.beginPath();c.arc(fx.x,fx.y,70+20*p,0,Math.PI*2);c.stroke();c.strokeStyle='#ff405b';c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,40+14*p,0,Math.PI*2);c.stroke();burst('#a46cff',32,10);
    }else if(fx.kind==='bossPulse'){
      c.fillStyle=`rgba(255,40,70,${.08+.18*a})`;c.fillRect(0,112,1280,608);
    }else if(fx.kind==='bossFun'){
      const v=fx.variant, pts=fx.points||[], q=1-p, wob=Math.sin(this.t*10+fx.x*.01);
      const ring=(x,y,r,color,w=4)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();};
      if(v==='tiviCharge'){
        const z=1+0.23*Math.sin(p*Math.PI); c.save(); c.translate(fx.x,fx.y); c.scale(z,z); c.strokeStyle=`rgba(224,245,255,${.55+.4*a})`; c.lineWidth=5; c.beginPath(); c.arc(0,0,42+10*p,0,Math.PI*2); c.stroke(); c.strokeStyle='#d9a8ff'; c.lineWidth=3; c.beginPath(); for(let i=0;i<12;i++){const ang=i*Math.PI/6+this.t*.7; c.moveTo(Math.cos(ang)*48,Math.sin(ang)*48); c.lineTo(Math.cos(ang)*66,Math.sin(ang)*66);} c.stroke(); c.font='28px system-ui'; c.textAlign='center'; c.fillStyle='#fff'; c.fillText('📺',0,9); c.restore();
      }else if(v==='tiviBlast'){
        c.globalAlpha=.9*a; c.strokeStyle='#ecddff'; c.lineWidth=12; c.shadowBlur=28; c.shadowColor='#c176ff'; c.beginPath(); c.moveTo(fx.x+20,fx.y); c.lineTo(1180,fx.y); c.stroke(); c.shadowBlur=0; c.strokeStyle='#fff'; c.lineWidth=3; c.beginPath(); c.moveTo(fx.x+20,fx.y); c.lineTo(1180,fx.y); c.stroke();
      }else if(v==='flaueryKick'){
        c.strokeStyle='#ffcf68'; c.lineWidth=8; c.globalAlpha=.85*a; c.beginPath(); c.moveTo(fx.x,fx.y+18); c.quadraticCurveTo((fx.x+(fx.tx||fx.x+120))/2,fx.y-42,fx.tx||fx.x+120,fx.ty||fx.y); c.stroke(); c.font='30px system-ui'; c.textAlign='center'; c.fillText('🦵',fx.x+26,fx.y-12);
      }else if(v==='flaueryBurst'){
        ring(fx.x,fx.y,28+70*p,'rgba(255,188,92,.9)',6); for(let i=0;i<12;i++){const ang=this.t*1.6+i*Math.PI/6; c.strokeStyle=i%2?'#fff2a8':'#ff9a58'; c.lineWidth=4; c.beginPath(); c.moveTo(fx.x,fx.y); c.lineTo(fx.x+Math.cos(ang)*(45+65*p),fx.y+Math.sin(ang)*(45+65*p)); c.stroke();}
      }else if(v==='marmeladPoison'||v==='marmeladTick'){
        const pulse2=.6+.4*Math.sin(this.t*10); c.fillStyle=`rgba(165,255,80,${.16+.24*a})`; c.beginPath(); c.arc(fx.x,fx.y,32+10*pulse2,0,Math.PI*2); c.fill(); c.strokeStyle='#9dff56'; c.lineWidth=4; c.stroke(); c.font='24px system-ui'; c.textAlign='center'; c.fillText('☣',fx.x,fx.y+8);
      }else if(v==='gasterWave'||v==='gasterPush'){
        const ex=fx.x,ey=fx.y; c.strokeStyle='#50f0a3'; c.lineWidth=7; c.beginPath(); c.moveTo(ex-55,ey+12); c.quadraticCurveTo(ex-25,ey-35,ex,ey+12); c.quadraticCurveTo(ex+28,ey-38,ex+58,ey+10); c.stroke(); if(v==='gasterPush'){ring(ex,ey,24+30*p,'rgba(155,255,200,.8)',3);}
      }else if(v==='genshingBook'){
        c.save(); c.translate(fx.x,fx.y); c.rotate(-.15+Math.sin(this.t*4)*.04); c.fillStyle='#e7e0c8'; c.fillRect(-24,-30,48,60); c.fillStyle='#5b5bf5'; c.fillRect(-2,-30,4,60); c.strokeStyle='#c9c5a8'; c.lineWidth=2; c.strokeRect(-24,-30,48,60); c.restore(); for(let i=0;i<(fx.stacks||0);i++){ring(fx.x,fx.y,42+i*8,'rgba(187,125,255,.6)',2);}
      }else if(v==='genshingSuperconductor'){
        ring(fx.x,fx.y,46+12*p,'rgba(194,103,255,.95)',5); burst('#d79aff',80,16); c.font='22px system-ui'; c.textAlign='center'; c.fillStyle='#f2d4ff'; c.fillText('⚡ ФИОЛЕТОВОЕ ЭЛЕКТРИЧЕСТВО',fx.x,fx.y-58);
      }else if(v==='airBlow'){
        c.strokeStyle='#e7fbff'; c.lineWidth=5; for(let i=0;i<5;i++){const yy=fx.y-22+i*11; c.beginPath(); c.moveTo(fx.x-12,yy); c.quadraticCurveTo(fx.x+65,yy-10,fx.x+120,yy); c.stroke();}
      }else if(v==='c137Tesseract'){
        const q1=.35+.65*p,rot=this.t*1.8+p*1.7;
        c.save();c.translate(fx.x,fx.y);c.rotate(rot);c.shadowBlur=28;c.shadowColor='#9c6cff';c.strokeStyle=`rgba(202,166,255,${.95*a})`;c.lineWidth=8;c.strokeRect(-115*q1,-115*q1,230*q1,230*q1);c.rotate(Math.PI/4);c.strokeStyle=`rgba(108,220,255,${.9*a})`;c.lineWidth=5;c.strokeRect(-76*q1,-76*q1,152*q1,152*q1);c.rotate(-Math.PI/4);c.globalAlpha=.45*a;c.fillStyle='#b57dff';c.beginPath();c.arc(0,0,52+30*p,0,Math.PI*2);c.fill();c.restore();burst('#d3b5ff',95,18);burst('#8fe5ff',68,14);
      }else if(v==='c137Rewind'){
        ring(fx.x,fx.y,18+42*p,'rgba(198,153,255,.75)',3);for(let i=0;i<5;i++){const ang=this.t*2+i*Math.PI*2/5;c.fillStyle='#d7b6ff';c.beginPath();c.arc(fx.x+Math.cos(ang)*(18+28*p),fx.y+Math.sin(ang)*(18+28*p),3,0,Math.PI*2);c.fill();}
      }else if(v==='discoLight'){
        const cells=fx.cells||[];
        for(const z of cells){const xx=159+z[1]*112,yy=205+z[0]*100;
          c.save();c.globalAlpha=.72*a;
          const rr=34+8*Math.sin(this.t*7+z[0]+z[1]);
          c.fillStyle='rgba(255,69,214,.20)';c.shadowBlur=28;c.shadowColor='#ff4dd8';c.beginPath();c.arc(xx,yy,rr,0,Math.PI*2);c.fill();
          c.strokeStyle='rgba(255,231,249,.95)';c.lineWidth=4;c.beginPath();c.roundRect(xx-48,yy-40,96,80,12);c.stroke();
          for(let i=0;i<8;i++){const ang=this.t*2+i*Math.PI/4;c.fillStyle=i%2?'#5ef6ff':'#ffd45c';c.beginPath();c.arc(xx+Math.cos(ang)*52,yy+Math.sin(ang)*42,3,0,Math.PI*2);c.fill();}
          c.restore();
        }
      }else if(v==='discoBallLaunch'){
        const q=1-p; c.strokeStyle=`rgba(255,116,232,${.55+.4*a})`;c.lineWidth=6;c.beginPath();c.moveTo(fx.x1,fx.y1);c.quadraticCurveTo((fx.x1+fx.x)/2,fx.y-85,fx.x,fx.y);c.stroke();c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(fx.x1,fx.y1);c.lineTo(fx.x,fx.y);c.stroke();
      }else if(v==='discoCapture'){
        c.strokeStyle=`rgba(255,92,215,${.65+.25*a})`;c.lineWidth=8;c.setLineDash([12,9]);c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(fx.tx,fx.ty);c.stroke();c.setLineDash([]);
        for(let i=0;i<10;i++){const ang=i*Math.PI*.2+this.t*2.2,rr=20+30*q;c.fillStyle=i%2?'#5ff6ff':'#ff75dc';c.beginPath();c.arc(fx.x+Math.cos(ang)*rr,fx.y+Math.sin(ang)*rr,3.5,0,Math.PI*2);c.fill();}
      }else if(v==='discoSoundPlus'){
        const cx=159+fx.col*112,cy=205+fx.row*100;
        c.strokeStyle=`rgba(112,247,255,${.85*a})`;c.lineWidth=13;c.shadowBlur=20;c.shadowColor='#5ff6ff';
        c.beginPath();c.moveTo(cx-3*112,cy);c.lineTo(cx+3*112,cy);c.moveTo(cx,cy-3*100);c.lineTo(cx,cy+3*100);c.stroke();c.shadowBlur=0;
        c.strokeStyle=`rgba(255,92,218,${.9*a})`;c.lineWidth=4;c.beginPath();c.arc(cx,cy,28+80*p,0,Math.PI*2);c.stroke();
        for(const z of fx.points||[]){const xx=159+z[1]*112,yy=205+z[0]*100;c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=2;c.beginPath();c.roundRect(xx-48,yy-40,96,80,10);c.stroke();}
      }else if(v==='discoBass'){
        for(const z of fx.points||[]){const wave=1-p;c.fillStyle=`rgba(255,74,213,${.16+.20*a})`;c.fillRect(92,z.y-40,1090,80);c.strokeStyle='#ffd55a';c.lineWidth=5;c.beginPath();c.moveTo(110,z.y);c.lineTo(1170,z.y);c.stroke();c.font='24px system-ui';c.textAlign='center';c.fillStyle='#fff';c.fillText('🔊',640,z.y+8);}
      }else if(v==='discoStrobe'){
        for(const col of fx.cols||[]){const xx=159+col*112;c.fillStyle=`rgba(255,84,219,${.14+.25*a})`;c.fillRect(xx-52,150,104,505);c.strokeStyle=col%2?'#5ff6ff':'#ff71d8';c.lineWidth=6;c.strokeRect(xx-52,150,104,505);for(let r=0;r<this.lanes;r++){const yy=205+r*100;c.fillStyle=col%2?'#5ff6ff':'#ffd85a';c.beginPath();c.arc(xx,yy,9+8*Math.sin(this.t*12+r),0,Math.PI*2);c.fill();}}
      }else if(v==='discoLineStun'){
        const yy=205+fx.row*100;c.fillStyle=`rgba(255,79,224,${.18+.28*a})`;c.fillRect(90,150,1090,100);c.strokeStyle='#fff';c.lineWidth=8;c.beginPath();c.moveTo(100,yy);c.lineTo(1180,yy);c.stroke();c.font='46px system-ui';c.textAlign='center';c.fillText('🪩💥🕺',640,yy+16);
      }else if(v==='discoFinal'){
        c.globalAlpha=.55*a;for(let i=0;i<24;i++){const ang=this.t*2+i*Math.PI/12,rr=70+420*p;c.strokeStyle=i%3===0?'#ff56d9':i%3===1?'#5ef6ff':'#ffe35c';c.lineWidth=6;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(fx.x+Math.cos(ang)*rr,fx.y+Math.sin(ang)*rr);c.stroke();}c.globalAlpha=.9*a;c.strokeStyle='#fff';c.lineWidth=9;c.beginPath();c.arc(fx.x,fx.y,100+330*p,0,Math.PI*2);c.stroke();burst('#ff75dc',130,22);burst('#5ff6ff',90,18);
      }else if(v==='c137Capture'){
        for(const z of pts){const bx=fx.bossX??1160,by=fx.bossY??405,tt=Math.max(0,1-p);c.strokeStyle=`rgba(206,161,255,${.9*a})`;c.lineWidth=7;c.beginPath();c.moveTo(z.x,z.y);c.quadraticCurveTo((z.x+bx)/2,z.y-55*Math.sin(p*Math.PI),bx,by);c.stroke();c.strokeStyle='#8fe0ff';c.lineWidth=3;c.beginPath();c.arc(z.x,z.y,26+15*tt,0,Math.PI*2);c.stroke();for(let i=0;i<4;i++){const xx=z.x+(bx-z.x)*(i/4)*tt,yy=z.y+(by-z.y)*(i/4)*tt;c.fillStyle='#d7b7ff';c.beginPath();c.arc(xx,yy,4,0,Math.PI*2);c.fill();}}
      }else if(v==='c137Laser'){
        const y=205+(fx.row||0)*100,wig=Math.sin(this.t*22)*7;c.fillStyle=`rgba(126,231,255,${.10+.22*a})`;c.fillRect(105,y-48,1080,96);c.strokeStyle=`rgba(175,246,255,${.92*a})`;c.lineWidth=12;c.beginPath();c.moveTo(fx.x1??105,y+wig);c.lineTo(fx.x2??1185,y-wig);c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(110,y);c.lineTo(1180,y);c.stroke();burst('#cfffff',80,16);
      }else if(v==='c137Shuffle'){
        for(const m of (fx.moves||[])){c.strokeStyle=`rgba(195,148,255,${.75*a})`;c.lineWidth=4;c.setLineDash([8,7]);c.beginPath();c.moveTo(m.fromX,m.fromY);c.quadraticCurveTo((m.fromX+m.toX)/2,m.fromY-45*Math.sin(p*Math.PI),m.toX,m.toY);c.stroke();c.setLineDash([]);ring(m.toX,m.toY,24+10*q,'rgba(135,231,255,.72)',3);}
      }else if(v==='c137Prism'){
        for(let i=0;i<(fx.points||[]).length;i++){const z=fx.points[i],ex=1120-(1-p)*760;c.strokeStyle=`rgba(${i%2?'127,214,255':'198,137,255'},${.75*a})`;c.lineWidth=18;c.beginPath();c.moveTo(1140,z.y);c.lineTo(ex,z.y+(i-1)*18*Math.sin(p*5));c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(1140,z.y);c.lineTo(ex,z.y);c.stroke();}burst('#d8c0ff',65,14);
      }else if(v==='c137NullWave'){
        for(const z of (fx.points||[])){c.strokeStyle=`rgba(45,30,70,${.55+.25*a})`;c.lineWidth=9;c.beginPath();c.arc(z.x,z.y,28+34*p,0,Math.PI*2);c.stroke();c.fillStyle=`rgba(20,10,35,${.18*a})`;c.beginPath();c.arc(z.x,z.y,34+24*p,0,Math.PI*2);c.fill();}burst('#a87cff',75,16);
      }else if(v==='c137Absorb'){
        const bx=fx.bossX??1160,by=fx.bossY??405;for(let i=0;i<12;i++){const ang=i*Math.PI*2/12+this.t*1.5,rr=22+(1-p)*100;c.strokeStyle=`rgba(220,168,255,${.7*a})`;c.lineWidth=3;c.beginPath();c.moveTo(fx.x+Math.cos(ang)*rr,fx.y+Math.sin(ang)*rr);c.lineTo(bx+Math.cos(ang)*55,by+Math.sin(ang)*55);c.stroke();}ring(bx,by,55+22*p,'rgba(206,147,255,.82)',6);ring(bx,by,28+12*p,'rgba(128,220,255,.9)',4);
      }else if(v==='c137Freed'){
        burst('#d9b6ff',42,12);ring(fx.x,fx.y,22+48*p,'rgba(163,233,255,.8)',4);
      }else if(v==='queenFeast'){
        for(let i=0;i<pts.length;i++){const z=pts[i],yy=z.y-70*p; c.fillStyle='rgba(255,230,180,.95)';c.beginPath();c.arc(z.x,yy,22,0,Math.PI*2);c.fill();c.strokeStyle='#c78b5a';c.lineWidth=4;c.stroke();c.fillStyle='#ff8aa6';c.beginPath();c.arc(z.x+5,yy-2,7,0,Math.PI*2);c.fill();ring(z.x,z.y,34+12*q,'rgba(255,210,130,.8)',3);}
      }else if(v==='queenRoll'){
        c.fillStyle='rgba(255,201,111,.85)';c.beginPath();c.ellipse(fx.x-(1-q)*260,fx.y,46,34,0,0,Math.PI*2);c.fill();c.strokeStyle='#fff0c5';c.lineWidth=5;c.stroke();for(let i=0;i<5;i++){c.strokeStyle='rgba(180,110,60,.65)';c.beginPath();c.arc(fx.x-(1-q)*260,fx.y,(10+i*6),0,Math.PI*1.6);c.stroke();}c.fillStyle='rgba(255,190,90,.12)';c.fillRect(90,fx.y-38,1080,76);
      }else if(v==='cubeRain'||v==='kubertBounce'){
        for(const z of pts){const yy=z.y-120*p; c.save();c.translate(z.x,yy);c.rotate((p*1.5)+(z.col||0));c.fillStyle='rgba(135,211,255,.42)';c.fillRect(-23,-23,46,46);c.strokeStyle='#b8ecff';c.lineWidth=4;c.strokeRect(-23,-23,46,46);c.strokeStyle='rgba(255,255,255,.7)';c.beginPath();c.moveTo(-14,-14);c.lineTo(14,14);c.moveTo(14,-14);c.lineTo(-14,14);c.stroke();c.restore();ring(z.x,z.y,30+20*q,'rgba(145,220,255,.55)',3);}
      }else if(v==='cubeLaser'){
        const col=Number(fx.col||0),x=159+col*112;c.fillStyle=`rgba(105,206,255,${.12+.2*a})`;c.fillRect(x-20,150,40,510);c.strokeStyle='#a9edff';c.lineWidth=7;c.beginPath();c.moveTo(x,155);c.lineTo(x,650);c.stroke();for(const r of (fx.rows||[]))ring(x,205+r*100,44+18*q,'rgba(255,255,255,.8)',4);
      }else if(v==='michaelSpawn'){
        c.font='42px system-ui';c.textAlign='center';c.fillText('🕺',fx.x,fx.y+10);ring(fx.x,fx.y,28+35*q,'rgba(255,90,190,.8)',4);
      }else if(v==='verityHat'){
        c.font='64px system-ui';c.textAlign='center';c.fillText('🎩',fx.x,fx.y-12);for(let i=0;i<12;i++){const a=i*Math.PI/6+this.t*3;const rr=50+45*q;c.fillStyle=i%2?'#ff5fb7':'#8d7cff';c.beginPath();c.arc(fx.x+Math.cos(a)*rr,fx.y+Math.sin(a)*rr,4,0,Math.PI*2);c.fill();}
      }else if(v==='verityStrings'){
        c.strokeStyle='#d4b3ff';c.lineWidth=2;for(const z of pts){c.beginPath();c.moveTo(z.x-70,z.y-110);c.lineTo(z.x,z.y);c.stroke();c.beginPath();c.moveTo(z.x+70,z.y-110);c.lineTo(z.x,z.y);c.stroke();c.fillStyle='#fff';c.font='18px system-ui';c.fillText('🧵',z.x-4,z.y-65);}
      }else if(v==='verityStringHit'){
        ring(fx.x,fx.y,20+35*q,'#ff5fa8',5);c.font='22px system-ui';c.textAlign='center';c.fillText('💥',fx.x,fx.y+8);
      }else if(v==='verityAd'){
        c.fillStyle='rgba(10,12,22,.96)';c.fillRect(100,590,1080,105);c.strokeStyle='#ff5ac8';c.lineWidth=4;c.strokeRect(100,590,1080,105);c.font='900 28px system-ui';c.textAlign='center';c.fillStyle='#fff';c.fillText('📺 РЕКЛАМА · ПРОДОЛЖЕНИЕ ЧЕРЕЗ 8 СЕКУНД',640,632);c.font='700 15px system-ui';c.fillStyle='#ffd36a';c.fillText('НЕ ЗАКРЫВАЙТЕ ЭТО ОКНО. ВЕРИТИ СЛЕДИТ.',640,661);
      }else if(v==='verityGlitch'){
        c.strokeStyle='#7dffed';c.lineWidth=4;c.setLineDash([8,5]);c.strokeRect(fx.x-38,fx.y-38,76,76);c.setLineDash([]);c.font='20px monospace';c.fillStyle='#fff';c.textAlign='center';c.fillText('ERROR',fx.x,fx.y+7);
      }else if(v==='pacFreeCell'){
        c.fillStyle='#ffd84d';c.beginPath();c.arc(fx.x,fx.y,35+20*q,.3,Math.PI*2-.3);c.lineTo(fx.x,fx.y);c.closePath();c.fill();
      }else if(v==='pacBreath'){
        c.strokeStyle='#ffe05b';c.lineWidth=24;c.globalAlpha=.7*a;c.beginPath();c.moveTo(120,fx.y);c.lineTo(1160,fx.y);c.stroke();c.globalAlpha=1;for(let i=0;i<14;i++){c.fillStyle='#fff19a';c.beginPath();c.arc(150+i*70,fx.y+Math.sin(i)*18,3,0,Math.PI*2);c.fill();}
      }else if(v==='pacCopies'){
        for(let i=0;i<8;i++){const a=i*Math.PI/4+this.t*2.4;c.fillStyle=i%2?'#ffe66b':'#ff9f3f';c.beginPath();c.arc(fx.x+Math.cos(a)*(20+35*q),fx.y+Math.sin(a)*(20+35*q),4,0,Math.PI*2);c.fill();}
      }else if(v==='pacMaze'){
        c.strokeStyle='#7effff';c.lineWidth=5;c.strokeRect(fx.x-35,fx.y-35,70,70);c.strokeStyle='rgba(255,255,255,.4)';c.beginPath();c.moveTo(fx.x-35,fx.y);c.lineTo(fx.x+35,fx.y);c.moveTo(fx.x,fx.y-35);c.lineTo(fx.x,fx.y+35);c.stroke();
      }else if(v==='herculesGrab'){
        c.strokeStyle='#a9ff69';c.lineWidth=9;c.beginPath();c.arc(fx.x,fx.y,58,0,.9);c.stroke();c.beginPath();c.arc(fx.x,fx.y,58,2.24,3.14);c.stroke();c.font='38px system-ui';c.textAlign='center';c.fillText('🪲',fx.x,fx.y+12);
      }else if(v==='herculesBiteWave'){
        c.strokeStyle='#c8ff71';c.lineWidth=18;c.globalAlpha=.6*a;c.beginPath();c.moveTo(90,fx.y);c.lineTo(1190,fx.y);c.stroke();c.globalAlpha=1;for(let i=0;i<10;i++){c.fillStyle='#9dff55';c.beginPath();c.arc(120+i*100,fx.y+Math.sin(this.t*8+i)*10,5,0,Math.PI*2);c.fill();}
      }else if(v==='acidColumn'){
        c.fillStyle='rgba(130,255,90,.16)';c.fillRect(fx.x-35,145,70,520);c.strokeStyle='#9dff57';c.lineWidth=4;c.strokeRect(fx.x-35,145,70,520);
      }else if(v==='dragonMeteor'){
        for(const z of pts){c.fillStyle='#ff7a3c';c.shadowBlur=20;c.shadowColor='#ff5b2e';c.beginPath();c.arc(z.x,z.y,12+25*q,0,Math.PI*2);c.fill();c.shadowBlur=0;c.strokeStyle='#ffd36b';c.lineWidth=4;c.beginPath();c.moveTo(z.x-40*q,z.y-55*q);c.lineTo(z.x,z.y);c.stroke();}
      }else if(v==='dragonPortals'){
        for(const r of (fx.rows||[])){const yy=205+r*100;ring(1160,yy,30+30*q,'#b76cff',6);ring(1160,yy,16+16*q,'#ff6f4d',3);}
      }else if(v==='dragonDive'){
        c.strokeStyle='#ff6b38';c.lineWidth=20;c.beginPath();c.moveTo(1080,110);c.quadraticCurveTo(760,fx.y-120,180,fx.y);c.stroke();c.strokeStyle='#ffd66e';c.lineWidth=5;c.stroke();
      }else if(v==='dottoreRift'){
        c.strokeStyle='#6ef5ff';c.lineWidth=7;c.setLineDash([12,8]);for(const r of (fx.rows||[])){c.beginPath();c.moveTo(105,205+r*100-42);c.lineTo(1190,205+r*100+42);c.stroke();}c.setLineDash([]);c.font='28px system-ui';c.textAlign='center';c.fillText('🧪',640,390);
      }else if(v==='dottoreShield'){
        c.strokeStyle='#7cecff';c.lineWidth=9;c.globalAlpha=.85*a;c.beginPath();c.arc(fx.x,fx.y,82+16*p,0,Math.PI*2);c.stroke();c.globalAlpha=1;c.font='26px system-ui';c.textAlign='center';c.fillText('🛡️',fx.x,fx.y+9);
      }else if(v==='dottoreShieldHit'){
        ring(fx.x,fx.y,55+30*q,'#7cecff',4);
      }else if(v==='dottoreCut'){
        c.strokeStyle='#ff6e8d';c.lineWidth=13;c.beginPath();c.moveTo(100,fx.y-4);c.lineTo(1180,fx.y+4);c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();
      }else if(v==='dottoreClone'){
        ring(fx.x,fx.y,28+35*q,'#b67cff',5);c.font='32px system-ui';c.textAlign='center';c.fillText('🧪',fx.x,fx.y+10);
      }else if(v==='dottoreCloneShot'){
        c.strokeStyle='#d79cff';c.lineWidth=5;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(fx.tx??fx.x-100,fx.ty??fx.y);c.stroke();
      }else if(v==='antMark'){
        c.strokeStyle='#9fffc8';c.lineWidth=3;c.setLineDash([5,4]);c.beginPath();c.arc(fx.x,fx.y,34+8*q,0,Math.PI*2);c.stroke();c.setLineDash([]);c.font='18px system-ui';c.textAlign='center';c.fillText('🔬',fx.x,fx.y+7);
      }else if(v==='antMutation'){
        c.strokeStyle='#b7ffcf';c.lineWidth=6;ring(fx.x,fx.y,50+30*q,'#b7ffcf',4);c.font='30px system-ui';c.textAlign='center';c.fillText('🧬',fx.x,fx.y+10);
      }else if(v==='robertSideView'){
        c.fillStyle='rgba(255,70,200,.08)';c.fillRect(0,0,1280,720);c.strokeStyle='#ff63d5';c.lineWidth=6;c.beginPath();c.moveTo(70,150);c.lineTo(1210,570);c.stroke();c.font='32px system-ui';c.textAlign='center';c.fillText('↔',640,120);
      }else if(v==='robertRewind'){
        c.strokeStyle='#b99cff';c.lineWidth=8;c.setLineDash([16,10]);c.beginPath();c.arc(640,360,100+60*q,0,Math.PI*1.65);c.stroke();c.setLineDash([]);c.font='60px system-ui';c.textAlign='center';c.fillText('⏪',640,380);
      }else if(v==='robertLaserRow'){
        c.strokeStyle='#ff3b72';c.lineWidth=16;c.globalAlpha=.72*a;c.beginPath();c.moveTo(90,fx.y);c.lineTo(1190,fx.y);c.stroke();c.globalAlpha=1;c.strokeStyle='#ffd0df';c.lineWidth=3;c.beginPath();c.moveTo(90,fx.y);c.lineTo(1190,fx.y);c.stroke();
      }else if(v==='verityPopup'){
        for(let i=0;i<pts.length;i++){const z=pts[i];const ww=150,hh=70,yy=z.y-35-18*Math.sin(this.t*7+i);c.fillStyle='rgba(18,27,43,.95)';c.beginPath();c.roundRect(z.x-ww/2,yy,ww,hh,12);c.fill();c.strokeStyle=i%2?'#8fe1ff':'#ffc66e';c.lineWidth=3;c.stroke();c.fillStyle='#fff';c.font='900 13px system-ui';c.fillText(i%2?'✓ ВСЁ ОТЛИЧНО':'⚠ ИСПРАВЛЕНИЕ',z.x,yy+22);c.font='10px system-ui';c.fillStyle='rgba(255,255,255,.7)';c.fillText(i%2?'Продолжайте играть':'Почти готово...',z.x,yy+44);}
      }else if(v==='verityUndo'||v==='artemFlash'){
        for(const z of pts){c.strokeStyle=v==='artemFlash'?'#fff06b':'#a98bff';c.lineWidth=6;c.beginPath();c.arc(z.x,z.y,20+55*q,0,Math.PI*2);c.stroke();c.font='bold 28px system-ui';c.fillStyle='#fff';c.fillText(v==='artemFlash'?'😎':'↶',z.x,z.y+9);}
      }else if(v==='pacGhosts'){
        for(let i=0;i<pts.length;i++){const z=pts[i];const xx=z.x-(1-q)*900;c.fillStyle='rgba(240,245,255,.94)';c.beginPath();c.arc(xx,z.y,22,Math.PI,0);c.lineTo(xx+22,z.y+20);c.lineTo(xx+11,z.y+10);c.lineTo(xx,z.y+20);c.lineTo(xx-11,z.y+10);c.lineTo(xx-22,z.y+20);c.closePath();c.fill();c.fillStyle='#222';c.beginPath();c.arc(xx-7,z.y-3,3,0,Math.PI*2);c.arc(xx+7,z.y-3,3,0,Math.PI*2);c.fill();}
      }else if(v==='pacMunch'){
        c.fillStyle='#ffe36a';c.beginPath();const aa=.35+.55*p; c.moveTo(fx.x,fx.y);c.arc(fx.x,fx.y,34,aa,-aa,false);c.closePath();c.fill();ring(fx.x,fx.y,44+16*q,'rgba(255,233,104,.75)',4);
      }else if(v==='acidFirework'){
        for(const z of pts){for(let i=0;i<8;i++){const ang=i*Math.PI/4+this.t*.5,rr=20+70*q;c.strokeStyle=i%2?'#b8ff62':'#64ffd0';c.lineWidth=3;c.beginPath();c.moveTo(z.x,z.y);c.lineTo(z.x+Math.cos(ang)*rr,z.y+Math.sin(ang)*rr);c.stroke();}c.fillStyle='rgba(95,255,103,.25)';c.beginPath();c.arc(z.x,z.y,30+22*q,0,Math.PI*2);c.fill();}
      }else if(v==='beetleLeap'){
        c.strokeStyle='#b8ff65';c.lineWidth=7;c.beginPath();c.moveTo(fx.x-180,fx.y+35);c.quadraticCurveTo(fx.x,fx.y-120,fx.x+180,fx.y+35);c.stroke();c.fillStyle='rgba(170,255,100,.13)';c.fillRect(90,fx.y-44,1080,88);ring(fx.x,fx.y,28+70*q,'rgba(206,255,132,.55)',4);
      }else if(v==='dragonFan'){
        for(let i=0;i<pts.length;i++){const z=pts[i],ex=120+(1-q)*1040; c.strokeStyle=`rgba(255,115,45,${.45+.45*a})`;c.lineWidth=18;c.beginPath();c.moveTo(1140,fx.y);c.quadraticCurveTo(900,z.y-50,ex,z.y);c.stroke();c.strokeStyle='#ffd36a';c.lineWidth=5;c.beginPath();c.moveTo(1140,fx.y);c.quadraticCurveTo(900,z.y-50,ex,z.y);c.stroke();}
      }else if(v==='portalRing'){
        for(const z of pts){ring(z.x,z.y,14+44*p,'#a76cff',6);ring(z.x,z.y,7+28*p,'#ff5e8c',3);for(let i=0;i<6;i++){const ang=i*Math.PI/3+this.t*1.7;c.fillStyle='#d8a9ff';c.beginPath();c.arc(z.x+Math.cos(ang)*(22+20*p),z.y+Math.sin(ang)*(22+20*p),3,0,Math.PI*2);c.fill();}}
      }else if(v==='labMix'){
        for(let i=0;i<pts.length;i++){const z=pts[i];c.fillStyle=i%2?'rgba(101,255,168,.18)':'rgba(190,111,255,.18)';c.beginPath();c.arc(z.x,z.y,34+28*p,0,Math.PI*2);c.fill();c.strokeStyle=i%2?'#75ffb1':'#d29aff';c.lineWidth=4;c.stroke();c.font='26px system-ui';c.fillStyle='#fff';c.fillText(i%2?'🧪':'🧬',z.x,z.y+9);}
      }else if(v==='labClone'){
        for(let i=0;i<3;i++){c.globalAlpha=.22*(1-i*.25);c.fillStyle='#d3b0ff';c.beginPath();c.arc(fx.x-i*26,fx.y,30+i*4,0,Math.PI*2);c.fill();}c.globalAlpha=1;ring(fx.x,fx.y,48+25*q,'rgba(213,175,255,.75)',4);
      }else if(v==='antSwarm'){
        for(const z of pts){for(let i=0;i<22;i++){const ang=i*2.4+this.t*2.6,rr=12+55*q;c.fillStyle=i%3?'#ffffff':'#8cf0c2';c.beginPath();c.arc(z.x+Math.cos(ang)*rr,z.y+Math.sin(ang)*rr,2.4,0,Math.PI*2);c.fill();}}
      }else if(v==='researchScan'){
        for(const z of pts){c.strokeStyle='#eaf8ff';c.lineWidth=3;c.setLineDash([7,5]);c.beginPath();c.rect(z.x-32-10*p,z.y-32-10*p,64+20*p,64+20*p);c.stroke();c.setLineDash([]);c.fillStyle='rgba(160,255,220,.16)';c.fillRect(z.x-27,z.y-27,54,54);}
      }else if(v==='robertDestructiveFire'){
        const xx=1280-(1-p)*1500,cy=360+Math.sin(this.t*7)*12;c.save();c.translate(xx,cy);c.shadowBlur=44;c.shadowColor='#ff542f';c.fillStyle='rgba(255,93,37,.96)';c.beginPath();c.ellipse(0,0,125,40,0,0,Math.PI*2);c.fill();c.strokeStyle='#ffd56d';c.lineWidth=9;c.stroke();c.fillStyle='#ff7138';c.beginPath();c.moveTo(-92,-10);c.lineTo(-153,-95);c.lineTo(-52,-48);c.lineTo(-24,-125);c.lineTo(4,-48);c.lineTo(86,-92);c.lineTo(54,-3);c.closePath();c.fill();c.fillStyle='#ffbd55';c.beginPath();c.moveTo(78,-19);c.lineTo(142,-36);c.lineTo(119,-5);c.lineTo(152,9);c.lineTo(79,11);c.closePath();c.fill();c.fillStyle='#fff2b0';c.beginPath();c.arc(116,-15,7,0,Math.PI*2);c.fill();for(let i=0;i<22;i++){const ang=Math.PI+(i/22)*Math.PI*1.55+this.t*.5,rr=85+(i%6)*14;c.fillStyle=i%2?'#ffe07a':'#ff5a35';c.beginPath();c.arc(Math.cos(ang)*rr,Math.sin(ang)*rr*.5,3+(i%3),0,Math.PI*2);c.fill();}c.restore();c.save();c.globalAlpha=.18+.2*a;c.fillStyle='#ff5a32';c.fillRect(0,112,1280,608);c.restore();
      }else if(v==='robertFrostStorm'){
        c.save();c.globalAlpha=.95*a;c.fillStyle='rgba(105,174,216,.08)';c.fillRect(0,112,1280,608);c.strokeStyle='#e7fbff';c.lineWidth=9;c.beginPath();c.arc(640,360,70+130*p,0,Math.PI*2);c.stroke();c.strokeStyle='#8edbff';c.lineWidth=3;c.beginPath();c.arc(640,360,120+160*p,0,Math.PI*2);c.stroke();for(let i=0;i<115;i++){const ang=i*2.399+this.t*.65,rr=60+((i*41)%560)*p,sx=640+Math.cos(ang)*rr,sy=360+Math.sin(ang)*rr*.58;c.fillStyle=i%4?'rgba(225,252,255,.86)':'rgba(144,221,255,.98)';c.beginPath();c.arc(sx,sy,2+(i%3),0,Math.PI*2);c.fill();}c.font='900 24px system-ui';c.textAlign='center';c.fillStyle='#f2fdff';c.fillText('МОРОЗНАЯ СТУЖА',640,154);c.restore();
      }else if(v==='robertFrostExplosion'){
        c.save();c.globalAlpha=.96*a;c.strokeStyle='#eaffff';c.lineWidth=8;c.beginPath();c.arc(fx.x,fx.y,35+120*p,0,Math.PI*2);c.stroke();for(let i=0;i<16;i++){const ang=i*Math.PI/8;c.strokeStyle=i%2?'#8bdcff':'#ffffff';c.lineWidth=3;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(fx.x+Math.cos(ang)*(35+110*p),fx.y+Math.sin(ang)*(35+110*p));c.stroke();}c.restore();burst('#eaffff',72,15);
      }else if(v==='robertElectroCataclysm'){
        c.save();c.globalAlpha=.96*a;c.fillStyle='rgba(24,38,68,.72)';c.fillRect(0,112,1280,568);for(let i=0;i<9;i++){const x=80+i*145+Math.sin(this.t*1.6+i)*24,y=158+(i%3)*36;c.fillStyle='rgba(75,86,126,.88)';c.beginPath();c.ellipse(x,y,88,30,0,0,Math.PI*2);c.fill();}for(let j=0;j<18;j++){const x=90+((j*89+Math.floor(this.t*55))%1090),y=170+((j*43)%430);c.strokeStyle=j%2?'#6feaff':'#fbffff';c.lineWidth=2.5+2*a;c.beginPath();c.moveTo(x,y);c.lineTo(x-12,y+26);c.lineTo(x+9,y+54);c.lineTo(x-4,y+84);c.stroke();}c.font='900 24px system-ui';c.textAlign='center';c.fillStyle='#e5fcff';c.fillText('ЭЛЕКТРО-КАТАКЛИЗМ',640,154);c.restore();
      }else if(v==='robertElectroTick'){
        ring(fx.x,fx.y,26+35*p,'rgba(129,241,255,.85)',4);for(let i=0;i<7;i++){const ang=i*Math.PI/3.5+this.t*4;c.strokeStyle=i%2?'#69eaff':'#fff';c.lineWidth=2;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(fx.x+Math.cos(ang)*44,fx.y+Math.sin(ang)*44);c.stroke();}
      }else if(v==='robertCollision'){
        const A=fx.a||{},B=fx.b||{},u=Math.sin(Math.min(1,p)*Math.PI),ax=A.x+(B.x-A.x)*.22*u,ay=A.y+(B.y-A.y)*.22*u,bx=B.x+(A.x-B.x)*.22*u,by=B.y+(A.y-B.y)*.22*u;c.save();c.globalAlpha=.95*a;c.shadowBlur=32;c.shadowColor='#b78cff';c.fillStyle='rgba(120,98,162,.96)';c.beginPath();c.moveTo(ax-34,ay+26);c.lineTo(ax-20,ay-28);c.lineTo(ax+10,ay-43);c.lineTo(ax+40,ay+20);c.lineTo(ax+9,ay+39);c.closePath();c.fill();c.fillStyle='rgba(100,187,255,.96)';c.beginPath();c.moveTo(bx-39,by+20);c.lineTo(bx-15,by-40);c.lineTo(bx+23,by-23);c.lineTo(bx+35,by+32);c.lineTo(bx,by+44);c.closePath();c.fill();c.strokeStyle='#eee1ff';c.lineWidth=4;c.stroke();c.restore();
      }else if(v==='robertFourShadows'){
        const cx=fx.x,cy=fx.y;c.save();c.globalAlpha=.96*a;for(let i=0;i<4;i++){const ang=this.t*.55+i*Math.PI/2,sx=cx+Math.cos(ang)*94,sy=cy+Math.sin(ang)*94;c.fillStyle='rgba(28,22,60,.98)';c.beginPath();c.ellipse(sx,sy,34,52,ang,0,Math.PI*2);c.fill();c.strokeStyle=['#d77dff','#76efff','#8aff98','#ffd36b'][i];c.lineWidth=4;c.stroke();}c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.arc(cx,cy,50+10*Math.sin(this.t*6),0,Math.PI*2);c.stroke();c.font='900 14px system-ui';c.textAlign='center';c.fillStyle='#fff';c.fillText(`ПОГИБШИХ ${fx.victims||0}`,cx,cy+5);c.restore();
      }else if(v==='robertNatureStrike'){
        const cx=fx.x,cy=fx.y;c.save();c.globalAlpha=.96*a;for(let i=0;i<28;i++){const ang=i*Math.PI*2/28+this.t*1.6,rad=32+90*q;c.strokeStyle=['#66dbff','#7cff89','#ffe17a','#d89cff'][i%4];c.lineWidth=4;c.beginPath();c.moveTo(cx+Math.cos(ang)*14,cy+Math.sin(ang)*14);c.lineTo(cx+Math.cos(ang)*rad,cy+Math.sin(ang)*rad);c.stroke();}c.strokeStyle='#fff';c.lineWidth=8;c.beginPath();c.arc(cx,cy,40+32*p,0,Math.PI*2);c.stroke();c.restore();burst('#ffffff',105,20);
      }else if(v==='robertShadowRebirth'){
        const cx=fx.x,cy=fx.y;c.save();c.globalAlpha=.98*a;c.strokeStyle='#ffe47c';c.lineWidth=8;c.beginPath();c.arc(cx,cy,30+105*p,0,Math.PI*2);c.stroke();c.strokeStyle='#a8efff';c.lineWidth=3;c.beginPath();c.arc(cx,cy,18+60*p,0,Math.PI*2);c.stroke();for(let i=0;i<40;i++){const ang=i*Math.PI*2/40+this.t*2.1,rr=35+80*p;c.fillStyle=i%2?'#fff1a5':'#b5f5ff';c.beginPath();c.arc(cx+Math.cos(ang)*rr,cy+Math.sin(ang)*rr,3,0,Math.PI*2);c.fill();}c.restore();
      }else if(v==='robertAuthority'){
        c.save();c.globalAlpha=.96*a;c.strokeStyle='#ffd36f';c.lineWidth=7;c.setLineDash([14,8]);c.strokeRect(fx.x-64,144,128,525);c.setLineDash([]);c.strokeStyle='#fff1ae';c.lineWidth=4;c.beginPath();c.moveTo(fx.x,140);c.lineTo(fx.x,670);c.stroke();c.font='900 20px system-ui';c.textAlign='center';c.fillStyle='#fff2ae';c.fillText('ВЛАСТЬ РОБЕРТА',fx.x,178);c.restore();for(let i=0;i<(fx.targets||[]).length;i++){const z=fx.targets[i];c.strokeStyle=i%2?'#ffd66f':'#fff';c.lineWidth=3;c.beginPath();c.moveTo(z.x,z.y);c.lineTo(fx.x,z.y+Math.sin(this.t*4+i)*10);c.stroke();ring(z.x,z.y,18+8*q,'rgba(255,214,108,.75)',2);}
      }else if(v==='robertAuthorityReturn'){
        ring(fx.x,fx.y,30+95*p,'rgba(255,224,130,.88)',6);burst('#ffe48c',62,15);

        c.strokeStyle=`rgba(255,255,255,${.45+.4*a})`;c.lineWidth=7;c.setLineDash([12,10]);c.strokeRect(8+12*p,128+10*p,1264-24*p,584-20*p);c.setLineDash([]);for(const z of pts){c.strokeStyle='#ff5fd0';c.lineWidth=3;c.beginPath();c.moveTo(z.x-18,z.y-22);c.lineTo(z.x+3,z.y);c.lineTo(z.x-8,z.y+19);c.lineTo(z.x+20,z.y+34);c.stroke();}
      }else if(v==='nubarPunch'){
        const qx=1120-(1-q)*240;c.font='60px system-ui';c.fillStyle='#ffd27a';c.fillText('🥊',qx,fx.y+16);c.strokeStyle='#ff8b69';c.lineWidth=8;c.beginPath();c.moveTo(qx-22,fx.y);c.lineTo(qx-95,fx.y);c.stroke();ring(fx.x,fx.y,28+35*q,'rgba(255,177,118,.7)',4);
      }else if(v==='khachFirework'){
        for(const z of pts){for(let i=0;i<10;i++){const ang=i*Math.PI/5+this.t*.8,rr=18+68*q;c.strokeStyle=i%2?'#ff7b4f':'#ffd35b';c.lineWidth=3;c.beginPath();c.moveTo(z.x,z.y);c.lineTo(z.x+Math.cos(ang)*rr,z.y+Math.sin(ang)*rr);c.stroke();}c.font='25px system-ui';c.fillStyle='#fff';c.fillText('🔥',z.x,z.y+8);}
      }
    }else if(fx.kind==='discoSmallBall'){
      const wob=Math.sin(this.t*7+(fx.row||0));c.save();c.shadowBlur=22;c.shadowColor='#ff50d5';
      const grad=c.createRadialGradient(fx.x-5,fx.y-6,2,fx.x,fx.y,20);grad.addColorStop(0,'#fff');grad.addColorStop(.24,'#8ffbff');grad.addColorStop(.6,'#ff69df');grad.addColorStop(1,'#754cff');c.fillStyle=grad;c.beginPath();c.arc(fx.x,fx.y,17+wob*1.2,0,Math.PI*2);c.fill();c.shadowBlur=0;
      for(let i=0;i<6;i++){const ang=this.t*2+i*Math.PI/3;c.fillStyle=i%2?'#5ff6ff':'#ffd65a';c.beginPath();c.arc(fx.x+Math.cos(ang)*24,fx.y+Math.sin(ang)*24,2.5,0,Math.PI*2);c.fill();}
      c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=2;c.beginPath();c.arc(fx.x,fx.y,25,0,Math.PI*2);c.stroke();c.restore();
    }else if(fx.kind==='rave'){
      c.globalAlpha=.8*a;for(let i=0;i<12;i++){const ang=i*Math.PI/6+this.t*2.2,r=40+120*p;c.fillStyle=i%3===0?'#ff59db':i%3===1?'#5ff7ff':'#ffe25c';c.beginPath();c.arc(fx.x+Math.cos(ang)*r,fx.y+Math.sin(ang)*r,5+4*a,0,Math.PI*2);c.fill();}c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=5;c.beginPath();c.arc(fx.x,fx.y,60+120*p,0,Math.PI*2);c.stroke();
    }else if(fx.kind==='portalPlant'){c.strokeStyle='#55ff85';c.lineWidth=6;c.beginPath();c.arc(fx.x,fx.y,28+45*p,0,Math.PI*2);c.stroke();c.strokeStyle='#d0ffd8';c.lineWidth=2;c.beginPath();c.arc(fx.x,fx.y,17+24*p,0,Math.PI*2);c.stroke();
    }else if(fx.kind==='soldierDeploy'){c.strokeStyle='#88ffb0';c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,18+35*p,0,Math.PI*2);c.stroke();c.font='22px system-ui';c.textAlign='center';c.fillText('🪖',fx.x,fx.y+7);
    }else if(fx.kind==='soldierShot'){c.strokeStyle='#ffe6aa';c.lineWidth=3;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(fx.tx,fx.ty);c.stroke();
    }else if(fx.kind==='recordReplay'){c.strokeStyle='#f1d28c';c.lineWidth=4;c.setLineDash([8,6]);c.beginPath();c.arc(fx.x,fx.y,38+55*p,0,Math.PI*2);c.stroke();c.setLineDash([]);
    }else if(fx.kind==='factoryBoost'){c.strokeStyle='#ffb84d';c.lineWidth=5;c.beginPath();for(let i=0;i<8;i++){const ang=i*Math.PI/4;const rr=22+30*p;c.moveTo(fx.x+Math.cos(ang)*rr,fx.y+Math.sin(ang)*rr);c.lineTo(fx.x+Math.cos(ang)*(rr+14),fx.y+Math.sin(ang)*(rr+14));}c.stroke();
    }else if(fx.kind==='robotBan'){c.strokeStyle='#ff7b7b';c.lineWidth=5;c.beginPath();c.arc(fx.x,fx.y,34+25*p,0,Math.PI*2);c.stroke();c.font='22px system-ui';c.textAlign='center';c.fillText('⛔',fx.x,fx.y+8);
    }else if(fx.kind==='teleportHit'||fx.kind==='enemyTeleport'){c.strokeStyle='#8df5ff';c.lineWidth=5;c.beginPath();c.arc(fx.x,fx.y,18+40*p,0,Math.PI*2);c.stroke();for(let i=0;i<5;i++){const a=i*1.25+this.t*3;c.fillStyle='#d7ffff';c.beginPath();c.arc(fx.x+Math.cos(a)*32,fx.y+Math.sin(a)*32,3,0,Math.PI*2);c.fill();}
    }else if(fx.kind==='oilHeal'||fx.kind==='oil'){c.fillStyle=`rgba(245,194,72,${.35+.3*a})`;c.beginPath();c.ellipse(fx.x,fx.y,42+10*p,20+5*p,0,0,Math.PI*2);c.fill();c.strokeStyle='#fff0a4';c.lineWidth=2;c.stroke();
    }else if(fx.kind==='tar'){c.fillStyle=`rgba(30,20,30,${.65*a})`;c.beginPath();c.ellipse(fx.x,fx.y,48+18*p,26+10*p,0,0,Math.PI*2);c.fill();c.strokeStyle='#9b77b0';c.lineWidth=2;c.stroke();
    }else if(fx.kind==='radiation'||fx.kind==='radiationDeath'){c.strokeStyle=`rgba(150,255,102,${.65*a})`;c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,25+55*p,0,Math.PI*2);c.stroke();c.font='25px system-ui';c.textAlign='center';c.fillText('☢',fx.x,fx.y+8);
    }else if(fx.kind==='graniteShot'){c.strokeStyle='#cfc8b9';c.lineWidth=4;c.beginPath();c.moveTo(fx.x,fx.y);c.lineTo(fx.tx,fx.ty);c.stroke();
    }else if(fx.kind==='storm'){c.strokeStyle='#baf7ff';c.lineWidth=4;c.beginPath();c.moveTo(fx.x,fx.y-35);c.lineTo(fx.x-12,fx.y);c.lineTo(fx.x+8,fx.y-2);c.lineTo(fx.x-4,fx.y+34);c.stroke();burst('#d5ffff',24,7);
    }else if(fx.kind==='saltFreeze'){c.strokeStyle='#fff5ff';c.lineWidth=6;c.setLineDash([5,4]);c.beginPath();c.arc(fx.x,fx.y,46+25*p,0,Math.PI*2);c.stroke();c.setLineDash([]);
    }else if(fx.kind==='piano'){c.fillStyle=`rgba(240,240,255,${.15+.25*a})`;c.fillRect(fx.x-44,155,88,500);c.font='24px system-ui';c.textAlign='center';c.fillText('🎹',fx.x,fx.y);
    }else if(fx.kind==='fear'){c.strokeStyle=`rgba(200,180,255,${.7*a})`;c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,35+20*p,0,Math.PI*2);c.stroke();c.font='22px system-ui';c.textAlign='center';c.fillText('😱',fx.x,fx.y+7);
    }else if(fx.kind==='enemyJump'){c.strokeStyle='#ffce7a';c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,18+30*p,0,Math.PI*2);c.stroke();
    }else if(fx.kind==='enemyWizard'){c.strokeStyle='#bb8cff';c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,45+35*p,0,Math.PI*2);c.stroke();c.font='24px system-ui';c.textAlign='center';c.fillText('🪄',fx.x,fx.y+7);
    }else if(fx.kind==='stunPulse'||fx.kind==='specialStun'){c.strokeStyle='#ffdc7d';c.lineWidth=4;c.beginPath();c.arc(fx.x,fx.y,24+36*p,0,Math.PI*2);c.stroke();
    }else if(fx.kind==='block'){c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(fx.x,fx.y,26+9*p,0,Math.PI*2);c.stroke();
    }else if(fx.kind==='shovel'){
      c.strokeStyle='#e6c58a';c.lineWidth=7;c.beginPath();c.moveTo(fx.x-24,fx.y-26);c.lineTo(fx.x+24,fx.y+26);c.stroke();c.strokeStyle='#f7f0dc';c.lineWidth=3;c.beginPath();c.moveTo(fx.x+24,fx.y-2);c.lineTo(fx.x+10,fx.y+26);c.lineTo(fx.x+34,fx.y+30);c.stroke();burst('#f0d6a3',20,5);
    }
    c.restore();
  }
}

// Dedicated Endless mode engine — complete rewrite.
// It reuses the stable combat/rendering primitives of GameEngine but owns its own
// scheduler, wave cadence, difficulty curve and deck checkpoints.
class EndlessModeEngine extends GameEngine{
  constructor(opts){
    const baseLevel={...(opts.level||{}),endless:true,waves:[],boss:null,miniBoss:null,eventBoss:null,victoryCondition:'survive',hazard:null};
    super({...opts,level:baseLevel});
    this.endless=true;
    this.endlessWave=1;
    this.waveIndex=1;
    this.waveClock=0;
    this.waveDuration=30;
    this.nextWaveAt=30;
    this.nextRegularSpawnAt=8;
    this.nextSurgeAt=18;
    this.nextFinalRushAt=28;
    this.regularSpawnCount=0;
    this.totalSpawned=0;
    this.totalSurges=0;
    this.endlessDeckSwapReady=false;
    this.deckCheckpointWave=75;
    this.stageLabel='СТАРТ';
    this.pendingSpawns=[]; // never used by EndlessModeEngine; kept empty for base cleanup compatibility
    this.campaignDifficulty=1;
  }
  difficulty(){
    // Smooth curve: forgiving early, meaningful late-game pressure without exploding.
    return 1 + Math.min(1.85,(Math.max(0,this.endlessWave-1)*0.0047));
  }
  getAvailableRegularPool(){
    const all=(this.enemies||[]).filter(e=>e&&!e.boss);
    let maxIndex=4;
    if(this.endlessWave>=6) maxIndex=8;
    if(this.endlessWave>=14) maxIndex=14;
    if(this.endlessWave>=30) maxIndex=28;
    if(this.endlessWave>=60) maxIndex=34;
    if(this.endlessWave>=100) maxIndex=41;
    if(this.endlessWave>=140) maxIndex=51;
    if(this.endlessWave>=175) maxIndex=59;
    let pool=all.slice(0,Math.min(all.length,maxIndex+1));
    // Every 25 waves, a themed pressure window appears; avoid flooding the first 10 waves.
    if(this.endlessWave>=250){
      const cycle=Math.floor((this.endlessWave-250)/25)%4;
      const robots=all.filter(e=>e.robot).map(e=>e.id);
      const potato=all.filter(e=>e.potatoOnly).map(e=>e.id);
      if(cycle===1) pool=pool.filter(id=>robots.includes(id)||!this.enemies.find(e=>e.id===id)?.robot||id==='boar');
      else if(cycle===2) pool=pool.filter(id=>potato.includes(id)||!this.enemies.find(e=>e.id===id)?.potatoOnly||id==='boar');
      else if(cycle===3) pool=[...new Set([...pool,...robots,...potato])];
    }
    if(!pool.length) pool=['boar'];
    return pool;
  }
  chooseCount(kind){
    const w=this.endlessWave;
    if(kind==='regular'){
      if(w<=5) return 1+Math.floor(Math.random()*2);       // 1–2
      if(w<=20) return 2+Math.floor(Math.random()*2);      // 2–3
      if(w<=60) return 2+Math.floor(Math.random()*3);      // 2–4
      if(w<=120) return 3+Math.floor(Math.random()*3);     // 3–5
      if(w<=200) return 4+Math.floor(Math.random()*3);     // 4–6
      return 5+Math.floor(Math.random()*4);                // 5–8
    }
    if(kind==='surge') return Math.min(14,3+Math.floor(w/25));
    return Math.min(18,5+Math.floor(w/30));
  }
  spawnNow(id,row,diff){
    this.spawnEnemy(id,row,diff);
    this.totalSpawned++;
  }
  spawnGroup(count,diff,label){
    const pool=this.getAvailableRegularPool();
    for(let i=0;i<count;i++){
      const enemy=pool[(this.regularSpawnCount+i+this.endlessWave*3)%pool.length]||'boar';
      const row=(this.regularSpawnCount+i)%this.lanes;
      this.spawnNow(enemy,row,diff);
      this.regularSpawnCount++;
    }
    if(label){
      this.pushText({x:640,y:120,text:label,life:1.5,max:1.5});
      this.pushEffect({kind:'waveSurge',x:640,y:360,life:.85,max:.85});
    }
  }
  updateSpawns(){
    // No campaign wave array, no pending-spawn queue, no duration check.
    // The mode schedules its own three moments every 30-second Endless wave.
    while(this.t>=this.nextWaveAt){
      this.endlessWave++;
      this.waveIndex=this.endlessWave;
      this.waveClock=0;
      this.nextWaveAt+=this.waveDuration;
      this.nextSurgeAt=this.nextWaveAt-this.waveDuration+18;
      this.nextFinalRushAt=this.nextWaveAt-this.waveDuration+28;
      const w=this.endlessWave;
      if(w%75===0){
        this.endlessDeckSwapReady=true;
        this.pushText({x:640,y:150,text:`75-ВОЛНОВЫЙ РУБЕЖ · ${w}`,life:2.4,max:2.4});
      }
    }

    const diff=this.difficulty();
    while(this.t>=this.nextRegularSpawnAt && this.nextRegularSpawnAt<this.nextWaveAt){
      // The opening of a new Endless run is intentionally calm.
      if(this.t<8){this.nextRegularSpawnAt+=6;continue;}
      const count=this.chooseCount('regular');
      this.spawnGroup(count,diff,null);
      this.nextRegularSpawnAt+=6;
    }
    // First surge of every wave. Additive, never replaces the regular stream.
    if(this.t>=this.nextSurgeAt){
      const marker=this.nextSurgeAt;
      this.nextSurgeAt=Infinity;
      const extra=this.chooseCount('surge');
      this.spawnGroup(extra,Math.max(1,diff*1.04),`⚠ БОЛЬШОЙ НАТИСК ${this.endlessWave} · +${extra}`);
      this.totalSurges++;
      this.waveBanner={title:`НАТИСК ${this.endlessWave}`,sub:`давление усиливается`,life:2.8,max:2.8};
      void marker;
    }
    // Final rush is the wave climax, still additive to the normal stream.
    if(this.t>=this.nextFinalRushAt){
      this.nextFinalRushAt=Infinity;
      const extra=this.chooseCount('final');
      this.spawnGroup(extra,Math.max(1,diff*1.08),`🔥 ФИНАЛЬНЫЙ РЫВОК · ${extra} БОРОВЫХ`);
    }
  }
  shouldWin(){return false;}
}

