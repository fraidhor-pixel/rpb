/* RPB Update Core v24.2
 * Runs before the game bundle so an old browser save can be migrated safely.
 * Remote update checking is optional: set RPB_REMOTE_UPDATE_URL to a URL that
 * serves the same JSON shape as data/update.json.
 */
(function(){
  'use strict';
  const CURRENT = '24.16.0';
  const BUILD = '24.16_true_descended_admin_unit';
  const SAVE_KEY = 'rpb_td_save_v10_1';
  const LEGACY_KEYS = ['rpb_td_save_v10_2','rpb_td_save_v10_3','rpb_td_save_v10_4','rpb_td_save_v10_5','rpb_td_save_v10_6','rpb_td_save_v10_7','rpb_td_save_v10','rpb_td_save_v6','rpb_td_save_v5','rpb_td_save'];
  const SLOTS_KEY = 'rpb_td_save_slots_v1';
  const SLOT_COUNT = 5;
  const VERSION_KEY = 'rpb_td_app_version';
  const MIGRATION_KEY = 'rpb_td_migration_history_v1';

  // Put a hosted update manifest URL here when the project is published online.
  // Empty means: still run local migration + local build consistency checks.
  const RPB_REMOTE_UPDATE_URL = '';

  const parseVersion = v => {
    const m = String(v || '0.0.0').match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
    return m ? [Number(m[1]), Number(m[2]||0), Number(m[3]||0)] : [0,0,0];
  };
  const compareVersion = (a,b) => {
    const A=parseVersion(a), B=parseVersion(b);
    for(let i=0;i<3;i++){ if(A[i]!==B[i]) return A[i]-B[i]; }
    return 0;
  };
  const readJSON=(key,fallback=null)=>{try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):fallback;}catch{return fallback;}};
  const writeJSON=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
  const unique = arr => [...new Set(Array.isArray(arr)?arr:[])];

  function findBestLegacySave(){
    const candidates=[];
    try{
      const keys=[...new Set([...LEGACY_KEYS, ...Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(k=>k && k.startsWith('rpb_td_save'))])];
      for(const key of keys){
        const raw=localStorage.getItem(key);
        if(!raw) continue;
        try{
          const save=JSON.parse(raw);
          if(save && typeof save==='object') candidates.push({key,save});
        }catch{}
      }
    }catch{}
    if(!candidates.length) return null;
    candidates.sort((a,b)=>{
      const ac=Array.isArray(a.save.completed)?a.save.completed.length:0;
      const bc=Array.isArray(b.save.completed)?b.save.completed.length:0;
      return bc-ac;
    });
    return candidates[0];
  }

  function ensureCurrentSave(){
    let current=readJSON(SAVE_KEY,null);
    if(current && typeof current==='object') return {save:current,imported:false};
    const legacy=findBestLegacySave();
    if(legacy){
      writeJSON(SAVE_KEY,legacy.save);
      return {save:legacy.save,imported:true,source:legacy.key};
    }
    return {save:null,imported:false};
  }

  function normalizeSlotPayload(payload){
    if(!payload || typeof payload!=='object' || !payload.save || typeof payload.save!=='object') return null;
    return {
      version: Math.max(1,Number(payload.version)||1),
      savedAt: Number(payload.savedAt)||Date.now(),
      save: payload.save
    };
  }

  function ensureFiveSlots(currentSave){
    let slots=readJSON(SLOTS_KEY,null);
    let createdBackup=false;
    if(!Array.isArray(slots)) slots=[];
    slots=slots.slice(0,SLOT_COUNT).map(normalizeSlotPayload);
    while(slots.length<SLOT_COUNT) slots.push(null);
    // Important migration: users who upgraded from pre-v24.1 did not have
    // the five-slot system. Put their live progress into slot 1 automatically.
    if(currentSave && !slots.some(Boolean)){
      slots[0]={version:2,savedAt:Date.now(),save:JSON.parse(JSON.stringify(currentSave))};
      createdBackup=true;
    }
    if(currentSave){
      // Fill only an actually empty slot 1. Never overwrite an existing backup.
      if(!slots[0]){
        slots[0]={version:2,savedAt:Date.now(),save:JSON.parse(JSON.stringify(currentSave))};
        createdBackup=true;
      }
    }
    writeJSON(SLOTS_KEY,slots);
    return {slots,createdBackup};
  }

  function readHistory(){
    const h=readJSON(MIGRATION_KEY,[]);
    return Array.isArray(h)?h:[];
  }
  function recordMigration(id){
    const h=readHistory();
    if(!h.includes(id)) h.push(id);
    writeJSON(MIGRATION_KEY,h.slice(-50));
  }

  function stampSaveMeta(save){
    if(!save || typeof save!=='object') return;
    save._rpbMeta={
      ...(save._rpbMeta && typeof save._rpbMeta==='object'?save._rpbMeta:{}),
      appVersion:CURRENT,
      build:BUILD,
      updatedAt:Date.now()
    };
    writeJSON(SAVE_KEY,save);
  }

  function runMigrations(){
    const before=localStorage.getItem(VERSION_KEY) || '0.0.0';
    const cur=ensureCurrentSave();
    const save=cur.save;
    const notices=[];

    if(cur.imported){
      recordMigration('24.0.import-legacy-save');
      notices.push('Старое сохранение найдено и перенесено.');
    }

    const slotResult=ensureFiveSlots(save);
    if(slotResult.createdBackup){
      recordMigration('24.1.create-slot-1-backup');
      notices.push('Прогресс старой версии сохранён в слот 1.');
    }

    if(save){
      stampSaveMeta(save);
      if(compareVersion(before,'24.2.0')<0) recordMigration('24.3.cache-bust-build');
    }
    localStorage.setItem(VERSION_KEY,CURRENT);
    recordMigration('24.3.update-core');
    return {before,save,notices};
  }

  function showStatus(message,kind='info'){
    const run=()=>{
      let el=document.getElementById('rpb-update-status');
      if(!el){
        el=document.createElement('div');
        el.id='rpb-update-status';
        el.style.cssText='position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:99999;max-width:min(720px,calc(100vw - 24px));padding:12px 16px;border:1px solid rgba(120,210,255,.45);border-radius:14px;background:rgba(7,14,24,.94);box-shadow:0 12px 40px rgba(0,0,0,.35);color:#eaf7ff;font:700 13px/1.4 system-ui,sans-serif;text-align:center;backdrop-filter:blur(12px);transition:opacity .35s';
        document.body.appendChild(el);
      }
      el.dataset.kind=kind;
      el.textContent=message;
      clearTimeout(el.__rpbTimer);
      el.__rpbTimer=setTimeout(()=>{el.style.opacity='0';setTimeout(()=>el.remove(),400)},8000);
    };
    if(document.body) run(); else document.addEventListener('DOMContentLoaded',run,{once:true});
  }

  async function checkRemote(){
    if(!RPB_REMOTE_UPDATE_URL) return {checked:false};
    try{
      const url=RPB_REMOTE_UPDATE_URL+(RPB_REMOTE_UPDATE_URL.includes('?')?'&':'?')+'t='+Date.now();
      const res=await fetch(url,{cache:'no-store'});
      if(!res.ok) throw new Error('HTTP '+res.status);
      const data=await res.json();
      const remote=String(data.version||'0.0.0');
      if(compareVersion(remote,CURRENT)>0){
        const msg=`Доступна новая версия ${remote}. Обновите файлы игры и перезапустите её.`;
        showStatus(msg,'update');
        return {checked:true,available:true,version:remote,manifest:data};
      }
      return {checked:true,available:false,version:remote,manifest:data};
    }catch(err){
      return {checked:true,available:false,error:String(err)};
    }
  }

  const state=runMigrations();
  window.RPBUpdater={
    version:CURRENT,
    build:BUILD,
    compareVersion,
    state,
    check:checkRemote,
    get status(){return state;}
  };

  if(state.notices.length){
    showStatus(`Обновление ${CURRENT}: ${state.notices.join(' ')}`,'migration');
  }
  // Remote check once on boot and once every 10 minutes while the menu remains open.
  checkRemote();
  setInterval(checkRemote,600000);
})();
