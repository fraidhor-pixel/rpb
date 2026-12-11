export async function loadData(){
  if(window.__RPB_DATA__) return window.__RPB_DATA__;
  const load=async(p)=>{const r=await fetch(p,{cache:'no-store'});if(!r.ok)throw new Error(`Не найден ${p}`);return r.json();};
  const [characters,enemies,bosses,levels,audio,progression,quests]=await Promise.all([
    load('data/characters.json'),load('data/enemies.json'),load('data/bosses.json'),load('data/levels.json'),load('data/audio.json'),load('data/progression.json'),load('data/quests.json')
  ]);
  return {characters,enemies,bosses,levels,audio,progression,quests};
}
