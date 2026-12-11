
const app=document.getElementById('app'),ui=new UI(app);let DATA;let SAVE=loadSave();if(!Array.isArray(SAVE.cheatUnlockedWorlds))SAVE.cheatUnlockedWorlds=[];let AUDIO=new AudioManager(SAVE.settings);let GAME=null;let battleTickFrame=0;let currentWorld=0;let currentAlmanacKind='guys';let currentAlmanac='dimasik';let currentShopTab='seeds';let currentSubLocation=null;let skinShopState={search:'',char:'all',status:'all',sort:'daily'};const $=s=>document.querySelector(s);
const worldInfo=[
 ['🌲','Боровая роща','Тёплый лес. Здесь начинается большая заварушка.'],
 ['🍕','ФНАСТ ПИЦЦЕРИЯ','Неон, сцена, автоматы и подозрительно огромный ковш.'],
 ['🪞','Зазеркальная роща','Зеркала меняют направление, а правила иногда делают вид, что их нет.'],
 ['⚽','Стадион Блю Лок','Газон, прожекторы и мячи, которые лучше не ловить лицом.'],
 ['🔥','МЫЦ','Адская финальная глава первой части.'],
 ['🌌','Планета космических лесбиянок','Космический лес, где порталы и орбиты меняют привычную геометрию.'],
 ['⬛','Измерение Скулликов','Щиты, перестановки и странная архитектура пространства.'],
 ['🪩','Диско мир','Музыка становится частью боевой механики, а рейв меняет стаю.'],
 ['⛏️','Майнкрафт ФНАС ВАНИЛА','Квадратный мир ресурсов, блоков и опасных обвалов.'],
 ['🛃','Таможня межпространственная','Никто не проходит между мирами без проверки.'],
 ['🥩','Мясо','Мерзкий зелёный мир органических луж и мутантов.'],
 ['🌑','Дарк фэнтези','Ночное королевство, магия, рыцари и заколдованные тропы.'],
 ['🗺️','Мир Геншин Импакт','Стихийные эффекты меняют привычные правила линий.'],
 ['🧪','Мир научных муравьёв','Чёрно-белая лабораторная реальность, где боровы выглядят одинаково.'],
 ['👽','Реальность Роберта','Финальная реальность. Все правила игры сходятся здесь.']
];
const deckSize=7;
const PREMIUM_IDS=new Set(['zhimasik','sukhar','hellhammer','freidjor','skubzik','mne_normal','shkurka','hiyoriyo','solyanovo']);
function premiumOwnedSet(){
  const ids=new Set();
  const add=value=>{
    if(Array.isArray(value)) value.forEach(v=>{if(typeof v==='string')ids.add(v)});
    else if(typeof value==='string') ids.add(value);
    else if(value&&typeof value==='object') Object.entries(value).forEach(([k,v])=>{if(v===true||v===1||v==='true')ids.add(k)});
  };
  add(SAVE.ownedPremiumGuys); add(SAVE.premiumGuys); add(SAVE.purchasedPremiumGuys);
  add(SAVE.shop?.ownedPremiumGuys); add(SAVE.shop?.premiumGuys); add(SAVE.shop?.ownedPremium); add(SAVE.shop?.premiumPurchases);
  return ids;
}
function syncPremiumOwnership(){
  const owned=premiumOwnedSet();
  if(!Array.isArray(SAVE.ownedPremiumGuys)) SAVE.ownedPremiumGuys=[];
  if(!Array.isArray(SAVE.unlockedGuys)) SAVE.unlockedGuys=[];
  for(const c of (DATA?.characters||[])){
    if(c.unobtainable) continue;
    if((c.rarity==='legendary'||PREMIUM_IDS.has(c.id)) && owned.has(c.id)){
      if(!SAVE.ownedPremiumGuys.includes(c.id)) SAVE.ownedPremiumGuys.push(c.id);
      if(!SAVE.unlockedGuys.includes(c.id)) SAVE.unlockedGuys.push(c.id);
      if(!SAVE.plantLevels?.[c.id]) SAVE.plantLevels[c.id]=1;
      if(!SAVE.seedCards?.[c.id]) SAVE.seedCards[c.id]=0;
    }
  }
}
function isGuyOwned(c){
  if(!c) return false;
  if(c.id==='true_descended') return SAVE.serviceGrantedTrueDescended===true && SAVE.unlockedGuys?.includes(c.id);
  if(c.unobtainable) return false;
  const owned=premiumOwnedSet();
  if(SAVE.ownedPremiumGuys?.includes(c.id)||SAVE.shop?.ownedPremiumGuys?.includes(c.id)||SAVE.shop?.premiumPurchases?.includes(c.id)) return true;
  return SAVE.unlockedGuys?.includes(c.id) || owned.has(c.id);
}
function trueDescendedBossLevel(){return (DATA?.levels||[]).find(l=>bossIdForLevel(l)==='robert_great')?.id||'w15l10';}
function trueDescendedRevealed(){return !!SAVE.completed?.includes(trueDescendedBossLevel());}
function purgeUnobtainableGuyState(){
  if(!DATA?.characters)return;
  const blocked=new Set(DATA.characters.filter(c=>c?.unobtainable && !(c.id==='true_descended' && SAVE.serviceGrantedTrueDescended===true)).map(c=>c.id));
  if(!blocked.size)return;
  if(Array.isArray(SAVE.unlockedGuys)) SAVE.unlockedGuys=SAVE.unlockedGuys.filter(id=>!blocked.has(id));
  if(SAVE.decks&&typeof SAVE.decks==='object'){
    for(const k of Object.keys(SAVE.decks)) if(Array.isArray(SAVE.decks[k])) SAVE.decks[k]=SAVE.decks[k].filter(id=>!blocked.has(id));
  }
  if(Array.isArray(SAVE.endlessDeck)) SAVE.endlessDeck=SAVE.endlessDeck.filter(id=>!blocked.has(id));
  if(SAVE.zen?.slots) SAVE.zen.slots=SAVE.zen.slots.map(slot=>blocked.has(slot?.charId)?{...slot,charId:null}:slot);
}
function getPlayableGuys(){purgeUnobtainableGuyState();syncPremiumOwnership();return DATA.characters.filter(isGuyOwned);}
const getLevelCost=(c)=>{const lvl=SAVE.plantLevels[c.id]||1;const red=Number(DATA?.progression?.plantUpgrade?.costReductionByPlant?.[c.id]||0);return Math.max(20,Math.round(c.cost-red*(lvl-1)));};
function applyTheme(){document.body.dataset.theme=SAVE.settings.theme||'midnight';}
const icon=id=>DATA.characters.find(x=>x.id===id)?.icon||'❓';
const skinByChar=id=>{if(SAVE.settings?.skinsEnabled===false)return null;const sid=SAVE.shop?.equippedSkins?.[id];return sid?getSkinById(sid):null};
const skinVisual=(c,skin=skinByChar(c.id))=>{const inner=c?.id==='hellhammer'?`<img class=\"guy-sprite-icon\" src=\"assets/effects/hellhammer_mjollnir_icon.png\" alt=\"\">`:c?.icon||'❓';return skin?`<span class=\"skin-visual\" style=\"filter:${skin.filter}\">${inner}</span>`:inner;};
const almanacNotes={
  dimasik:'Димасик — надёжная опора первых миров. Его футбольные мячи ценны не только уроном: правильная линия атаки позволяет постоянно держать давление и добивать слабых боровых, пока более дорогие ребята готовятся. На поздних уровнях он становится заметно дешевле, поэтому хорошо вписывается в экономные колоды.',
  kirieshka:'Кириешка — агрессивный ближний боец, который любит короткие дистанции. Он может пробивать атаку через одного союзника впереди, поэтому способен работать за Скулликом или другим защитником. Его бонусные пилюли особенно полезны в затяжной обороне.',
  freidhor:'Фрейдхор строится вокруг цепной атаки. Чем плотнее стоят боровы, тем больше ценности создаёт один разряд. Электрические контрмеры заставляют заранее думать о составе колоды и не полагаться только на него.',
  kovsh:'Ковш — экономический фундамент. Он почти не участвует в бою, зато создаёт ресурс, который превращается в дополнительные размещения и сильные способности. Его выгодно прятать за защитой и не тратить клетку на переднем краю.',
  sol:'Соль не уничтожает борового напрямую — она меняет его роль. Обращённый враг разворачивается и атакует своих, ломая строй противника изнутри. Лучше всего Соль работает против плотных групп и опасных одиночных тяжёлых врагов.',
  hammer:'Молоток Соседа — пробивающий дальний инструмент. Первый проход режет колонну целей, затем молоток возвращается и снова проходит по линии. Поэтому ценность атаки растёт, когда боровы выстроены близко друг к другу.',
  skullik:'Скуллик выигрывает время. Его щит принимает удар на себя, а Хьюго внутри клетки поддерживает постоянное давление. Особенно полезен там, где нужно пережить быстрый натиск или прикрыть экономических ребят.',
  dich:'Дич совмещает две экономики — пилюли и монетки. Это делает его гибким связующим звеном между обычными размещениями и магазином усилений. Его лучше оставлять в безопасной зоне поля, чтобы не терять долгосрочный доход.',
  misha:'Миша превращает клетку в ловушку. Боровы не сталкиваются с ним как с барьером и проходят дальше, но получают урон от шипов. Поэтому он особенно хорош на маршрутах быстрых врагов и в местах, где одна клетка часто пересекается несколькими целями.',
  lev:'Лев — оружие для решения проблем одним взрывом. Небольшая задержка требует заранее читать волну, зато зона поражения позволяет остановить сразу несколько противников. После использования клетка освобождается, поэтому его удобно оставлять на кризисный момент.',
  esp32:'ESP32 — мина с простым условием использования: поставить заранее и дождаться контакта. Она полезна как страховка для клетки, которую игрок не хочет занимать постоянным бойцом, и хорошо дополняет дальнюю оборону.',
  syrnik:'Сырник превращает две клетки в общую линию электрического давления. Два Сырника на одной строке или колонке создают связь, через которую получают урон проходящие боровы. Расстановка важнее чистых чисел урона.',
  denis:'Денис дешёвый и осторожный. Он способен прятаться при опасности, поэтому его удобно использовать как экономный временный ответ на волну. Он не заменяет тяжёлого бойца, но позволяет сохранить ресурс для более важных размещений.',
  daniil:'Даниил The End — быстрый атакующий объект. Он пролетает по линии, оставляет после себя оранжевый след и иногда сбивает цель на соседнюю линию. Это скорее инструмент темпа и разрушения строя, чем постоянная башня.',
  catgrush:'Кот Груш — крайняя мера. Его огромная стоимость и долгий откат компенсируются масштабом взрыва, а кратер после применения меняет доступность клетки. Сохраняй его для моментов, когда обычный урон уже не справляется.'
};
function bossIdForLevel(level){if(!level)return null;return level.boss||level.miniBoss||level.eventBoss||null;}
function isWorldCheatUnlocked(w){return Array.isArray(SAVE.cheatUnlockedWorlds)&&SAVE.cheatUnlockedWorlds.includes(w)}
function subLocations(){return DATA?.progression?.subLocations?.locations||[]}
function subKeys(){return DATA?.progression?.subLocations?.keys||{}}
function subLocationLevels(id){return DATA.levels.filter(l=>l.subLocationId===id).sort((a,b)=>a.number-b.number)}
function isSubLocationUnlocked(id){const s=subLocations().find(x=>x.id===id);return !!s&&!!SAVE.subKeys?.[s.key]}
function unlockedLevel(i){const l=DATA.levels[i];if(l?.subLocationId){const ls=subLocationLevels(l.subLocationId),pos=ls.findIndex(x=>x.id===l.id);if(pos===0)return isSubLocationUnlocked(l.subLocationId);return SAVE.completed.includes(ls[pos-1].id)&&isSubLocationUnlocked(l.subLocationId);}const world=Math.floor(i/10);return isWorldCheatUnlocked(world)||i===0||SAVE.completed.includes(DATA.levels[i-1].id)}
function isWorldUnlocked(w){return w===0||isWorldCheatUnlocked(w)||SAVE.completed.includes(DATA.levels[w*10-1]?.id)}
function playScene(scene){
  const src = DATA?.audio?.[scene] || (scene.startsWith('world') ? DATA?.audio?.worlds?.[Number(scene.slice(5))] : null) || (scene.startsWith('boss') ? DATA?.audio?.bosses?.[Number(scene.slice(4))] : null);
  AUDIO.playScene(scene,src);
}
function setPersist(){saveGame(SAVE)}
function menuTop(title,sub,back='menu'){return `<div class="topbar"><div><div class="brand">${title}</div><div class="sub">${sub}</div></div>${ui.button('← В меню',back,'btn ghost')}</div>`}
function buildMenu(){applyTheme();const el=$('#screen-menu');playScene('menu');el.innerHTML=`<div class="center-stage menu-stage"><div class="menu-hero"><div class="hero-kicker">ORIGINAL BROWSER TOWER DEFENSE</div><h1>РЕБЯТА<br><span>ПРОТИВ БОРОВЫХ</span></h1><p>150 сюжетных уровней, своя колода перед каждой битвой, монетные силовые карты, сад Дзен, сундуки, семена и ежедневные задания.</p><div class="button-stack">${ui.button('⚔ КАМПАНИЯ','campaign','btn primary big')}${ui.button('♾ БЕСКОНЕЧНЫЙ НАТИСК','endless','btn big')}${ui.button('📚 АЛЬМАНАХ','almanac','btn')}${ui.button('🏆 ТИР-ЛИСТ','tier','btn')}${ui.button('🛒 МАГАЗИН','shop','btn')}${ui.button('🌿 САД ДЗЕН','zen','btn')}${ui.button('🌳 ОТВЕТВЛЕНИЯ','sublocations','btn')}${ui.button('📜 ЕЖЕДНЕВНЫЕ КВЕСТЫ','quests','btn')}<div class="menu-footer-actions">${ui.button('⚙ НАСТРОЙКИ','settings','btn ghost')}${ui.button('🎨 СКИНЫ','skins','btn ghost')}${ui.button('🔐 СЛУЖЕБНЫЙ ДОСТУП','service','btn ghost')}</div></div></div><aside class="progress-card panel"><div class="topbar"><b>ТЕКУЩИЙ ПРОГРЕСС</b><span class="tag">v24.16</span></div><div class="currency-row"><span>🪙 ${SAVE.serviceInfiniteCurrency?'∞':SAVE.currency}</span><span>🎁 ${SAVE.chests.basic}</span><span>💠 ${SAVE.chests.premium}</span><span>💎 ${SAVE.serviceInfiniteCrystals?'∞':(SAVE.crystals||0)}</span></div><div class="stat-grid"><div class="stat"><span class="muted">Кампания</span><b>${DATA.levels.filter(l=>!l.subLocationId&&SAVE.completed.includes(l.id)).length}/150</b></div><div class="stat"><span class="muted">Ребята</span><b>${SAVE.unlockedGuys.length}/${DATA.characters.length}</b></div><div class="stat"><span class="muted">Боровы</span><b>${SAVE.unlockedEnemies.length}/${DATA.enemies.length}</b></div><div class="stat"><span class="muted">Рекорд</span><b>${SAVE.endlessBest}</b></div></div><div class="daily-preview"><b>🔑 Ключи: ${Object.values(SAVE.subKeys||{}).filter(Boolean).length}/3</b><p>${Object.entries(subKeys()).map(([k,v])=>`<span>${v.icon} ${v.name}: ${SAVE.subKeys?.[k]?'получен':'не получен'}</span>`).join('')}</p></div><div class="daily-preview"><b>Сегодня</b><p>${dailyTemplatesList().map(q=>`<span>${SAVE.daily.progress[q.type]||0}/${q.goal} · ${q.title}</span>`).join('')}</p></div></aside></div>`;ui.bind();}
function buildCampaign(){const el=$('#screen-campaign');playScene('campaign');const world=worldInfo[currentWorld],start=currentWorld*10,levels=DATA.levels.slice(start,start+10);el.innerHTML=`<div class="center-stage">${menuTop('КАМПАНИЯ',world[1])}<div class="campaign-branch-action"><button class="btn" id="open-sublocations">🌳 Ответвления</button></div><div class="world-tabs">${worldInfo.map((w,i)=>`<button class="tab ${i===currentWorld?'active':''} ${!isWorldUnlocked(i)?'locked':''}" data-world="${i}" ${!isWorldUnlocked(i)?'disabled':''}>${w[0]} ${w[1]}${!isWorldUnlocked(i)?' 🔒':''}</button>`).join('')}</div><section class="map-panel panel world-${currentWorld}"><div class="map-copy"><span class="world-emblem">${world[0]}</span><div><h2>${world[1]}</h2><p>${world[2]}</p></div><div class="map-rewards"><span>🪙 ${50+currentWorld*40} за идеальный ритм</span><span>🎁 ${levels.filter(x=>x.chest).length} сундуков</span></div></div><div class="level-path">${levels.map((l,i)=>{const global=start+i,done=SAVE.completed.includes(l.id),ok=unlockedLevel(global),boss=!!(l.boss||l.miniBoss||l.eventBoss), chest=l.chest;return `<div class="path-item"><div class="path-line"></div><button class="level-node ${done?'done':''} ${boss?'boss':''} ${!ok?'lock':''}" data-level="${global}" ${!ok?'disabled':''}><span>${boss?'👑':done?'✓':i+1}</span>${chest?'<i>🎁</i>':''}</button><small>${l.name.replace(/.*— /,'')}</small></div>`}).join('')}</div><div class="map-lore"><b>Ритм мира</b><span>Обычные волны: 1–3 боровых примерно раз в 7 секунд. Большие волны — редкие пики давления.</span><span class="hazard-note">⚠ ${levels[0].hazardDescription||'Особое правило мира'}</span></div></section></div>`;el.querySelectorAll('[data-world]').forEach(b=>b.onclick=()=>{currentWorld=+b.dataset.world;buildCampaign();});el.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>openLoadout(+b.dataset.level));el.querySelector('#open-sublocations')?.addEventListener('click',()=>{buildSubLocations();ui.screen('screen-sublocations')});ui.bind();}
function buildSubLocations(){
  const el=$('#screen-sublocations');playScene('campaign');const keys=subKeys();const groups=[['hope','Путь надежды'],['dream','Путь мечтаний'],['reality','Путь реальности']];
  el.innerHTML=`<div class="center-stage">${menuTop('ОТВЕТВЛЕНИЯ','Подлокации вне основной линии')}`+groups.map(([key,title])=>{const kd=keys[key]||{};const open=!!SAVE.subKeys?.[key];const locs=subLocations().filter(x=>x.key===key);return `<section class="subkey-block panel ${open?'open':'locked'}"><div class="subkey-head"><div><span class="eyebrow">${kd.icon||'🔑'} ${title}</span><h2>${kd.name||key}</h2><p>${kd.description||''}</p></div><span class="subkey-state">${open?'ОТКРЫТО':'🔒 ЗАКРЫТО'}</span></div><div class="sub-location-grid">${locs.map(sd=>{const ls=subLocationLevels(sd.id),final=ls[2],done=ls.filter(x=>SAVE.completed.includes(x.id)).length;return `<article class="sub-location-card ${open?'':'disabled'}"><div class="sub-location-title"><span>${sd.icon}</span><div><h3>${sd.name}</h3><p>${sd.description}</p></div></div><div class="sub-level-path">${ls.map(l=>{const ok=open&&unlockedLevel(DATA.levels.findIndex(x=>x.id===l.id)),done2=SAVE.completed.includes(l.id);return `<button class="sub-level-node ${done2?'done':''} ${l.boss?'boss':''}" data-sublevel="${l.id}" ${ok?'':'disabled'}>${l.boss?'👑':done2?'✓':l.number}</button>`}).join('')}</div><div class="sub-reward"><span>🏆 3 уровня</span><span>🎁 ${sd.kidName}</span><small>${done}/3 пройдено</small></div></article>`}).join('')}</div></section>`}).join('')+`<div class="panel subkey-note"><b>Ключи — редкая валюта ответвлений</b><span>Всего в основной игре только 3 ключа: один за Люцифрауда, один за босса Диско мира и один за Роберта. Каждый ключ открывает два ответвления своей ветки.</span></div></div>`;el.querySelectorAll('[data-sublevel]').forEach(b=>b.onclick=()=>{const i=DATA.levels.findIndex(x=>x.id===b.dataset.sublevel);if(i>=0)openLoadout(i)});ui.bind();}
function openLoadout(index){syncPremiumOwnership();saveGame(SAVE);playScene('loadout');const level=DATA.levels[index];if(!unlockedLevel(index))return;const available=getPlayableGuys();let deck=(SAVE.decks[level.id]||available.slice(0,deckSize).map(c=>c.id)).filter(id=>available.some(c=>c.id===id)).slice(0,deckSize);if(!deck.length&&available.length)deck=[available[0].id];const render=()=>{const el=$('#screen-game');el.innerHTML=`<div class="center-stage"><div class="loadout-header"><div><div class="brand">ПОДГОТОВКА</div><h2>${level.name}</h2><p>${level.specialRules.join(' • ')}</p></div><div class="loadout-stats"><span>💊 ${level.startingPills}</span><span>🎁 ${level.chest?'Сундук после уровня':'—'}</span></div></div><section class="loadout panel"><div class="loadout-title"><div><b>ВЫБЕРИ ${deckSize} РЕБЯТ</b><span>${deck.length}/${deckSize}</span></div><small>Карточки в бою можно улучшать через семена и монеты.</small></div><div class="selection-grid">${available.map(c=>{const sel=deck.includes(c.id),lvl=SAVE.plantLevels[c.id]||1,sc=SAVE.seedCards[c.id]||0;return `<button class="pick-card ${sel?'selected':''}" data-pick="${c.id}"><div class="pick-icon">${skinVisual(c)}</div><div><b>${c.name}</b><small>Lv.${lvl} · 💊 ${getLevelCost(c)}</small></div><span class="seed-badge">🌱 ${sc}</span></button>`}).join('')}</div><div class="deck-strip">${Array.from({length:deckSize},(_,i)=>{const id=deck[i];return `<div class="deck-slot">${id?`${skinVisual(DATA.characters.find(x=>x.id===id))}<button data-remove="${id}">×</button>`:'+'}</div>`}).join('')}</div><div class="loadout-actions"><button class="btn ghost" id="back-loadout">← Карта</button><button class="btn primary big" id="start-fight" ${deck.length?'':'disabled'}>⚔ НАЧАТЬ УРОВЕНЬ</button></div></section></div>`;el.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{const id=b.dataset.pick;if(deck.includes(id)){deck=deck.filter(x=>x!==id)}else if(deck.length<deckSize){deck.push(id)}render()});el.querySelectorAll('[data-remove]').forEach(b=>b.onclick=e=>{e.stopPropagation();deck=deck.filter(x=>x!==b.dataset.remove);render()});el.querySelector('#back-loadout').onclick=()=>{if(level.subLocationId){buildSubLocations();ui.screen('screen-sublocations')}else{buildCampaign();ui.screen('screen-campaign')}};el.querySelector('#start-fight').onclick=()=>{SAVE.decks[level.id]=deck;saveGame(SAVE);const launch=()=>startLevel(index,deck);if(window.RPBStory&&typeof window.RPBStory.beforeLevel==='function')window.RPBStory.beforeLevel(index,deck,launch);else launch()};};ui.screen('screen-game');render();}
function cardHTML(c,selected){const lvl=SAVE.plantLevels[c.id]||1,seed=SAVE.seedCards[c.id]||0,ready=!GAME||((GAME.cooldowns?.[c.id]||0)<=GAME.t);const skin=skinByChar(c.id);return `<button class="card ${selected?'selected':''} ${ready?'':'cooldown'}" data-char="${c.id}"><div class="card-art">${skinVisual(c,skin)}</div><b>${c.name}</b><div class="card-cost">💊 ${getLevelCost(c)}</div><div class="card-lvl">Lv.${lvl} · 🌱${seed}</div><div class="cd">${ready?'ГОТОВ':'⟳'}</div></button>`}

function startLevel(index,deck,skipMini=false){
  const level=DATA.levels[index];
  if(level?.miniGame&&!skipMini&&!SAVE.minigames?.cleared?.[level.id]){
    startMiniGame(level.miniGame,{campaignLevelId:level.id,onWin:()=>startLevel(index,deck,true),onBack:()=>openLoadout(index)});
    return;
  }
  const chars=deck.map(id=>DATA.characters.find(c=>c.id===id)).filter(Boolean);
  const el=$('#screen-game');
  const powerDefs=DATA.progression.powers;
  el.innerHTML=`<div class="game-wrap"><div class="hud"><div class="hud-currency"><span>💊 <b id="hud-pills">${level.startingPills}</b></span><span>🪙 <b id="hud-coins">${SAVE.currency}</b></span></div><div class="wavebox">🌊 <span id="hud-wave">0/${level.waves.length}</span></div><div class="hud-spacer"></div><div class="power-row">${powerDefs.map(p=>`<button class="power" data-power="${p.id}" title="${p.name}: ${p.desc}"><span>${p.icon}</span><b>${p.cost}</b></button>`).join('')}</div><button id="pause-btn" class="btn">⏸</button><button id="shovel-btn" class="tool-btn btn">🪏<span>ЛОПАТА</span></button><button id="quit-btn" class="btn ghost">✕</button></div><div class="canvas-shell"><canvas id="game-canvas" class="game-canvas"></canvas><div id="pause-overlay" class="overlay-screen"><div class="panel result-card"><h2>ПАУЗА</h2><p>Передышка. Всё сохранено.</p><div class="result-actions"><button id="resume-btn" class="btn primary">Продолжить</button><button id="restart-btn" class="btn">Заново</button></div></div></div><div id="result-overlay" class="overlay-screen"><div id="result-card" class="panel result-card"></div></div></div><div class="cardbar">${chars.map(c=>cardHTML(c,false)).join('')}</div><div class="rulebar">${level.specialRules.map(r=>`<span>${r}</span>`).join('')}</div></div>`;
  ui.screen('screen-game');
  GAME=new GameEngine({canvas:$('#game-canvas'),level,characters:DATA.characters,enemies:DATA.enemies,bosses:DATA.bosses,save:SAVE,audio:AUDIO,progression:DATA.progression,persist:setPersist,onEnd:r=>{const finish=()=>showResult(index,r);if(window.RPBStory&&typeof window.RPBStory.beforeResult==='function')window.RPBStory.beforeResult(index,r,finish);else finish()}});
  GAME.selected=chars[0]?.id||null;
  bindBattle(chars);
  GAME.start();
}
function bindBattle(chars){
  document.querySelectorAll('[data-char]').forEach(b=>b.onclick=()=>{
    if(!GAME||!GAME.running)return;
    GAME.shovelMode=false;
    GAME.selected=b.dataset.char;
    refreshBattleCards();
    AUDIO.sfx('click');
  });
  const shovel=$('#shovel-btn');
  if(shovel) shovel.onclick=()=>{ if(!GAME||!GAME.running)return; GAME.shovelMode=!GAME.shovelMode; if(GAME.shovelMode)GAME.selected=null; refreshBattleHUD(); AUDIO.sfx('click'); };
  document.querySelectorAll('[data-power]').forEach(b=>b.onclick=()=>{
    if(GAME?.usePower(b.dataset.power)) refreshBattleHUD();
  });
  const pause=$('#pause-btn');
  const overlay=$('#pause-overlay');
  const resume=$('#resume-btn');
  const restart=$('#restart-btn');
  const quit=$('#quit-btn');
  if(pause&&overlay){
    pause.onclick=()=>{
      const next=!GAME.paused;
      GAME.setPaused(next);
      overlay.classList.toggle('show',next);
    };
  }
  if(resume&&overlay) resume.onclick=()=>{overlay.classList.remove('show');GAME.setPaused(false);};
  if(restart) restart.onclick=()=>{
    const idx=DATA.levels.findIndex(x=>x.id===GAME.level.id);
    GAME.destroy();
    openLoadout(idx);
  };
  if(quit) quit.onclick=()=>{
    const endlessNow=!!GAME?.level?.endless;
    const idx=endlessNow?-1:(GAME?DATA.levels.findIndex(x=>x.id===GAME.level.id):-1);
    GAME?.destroy();
    GAME=null;
    cancelAnimationFrame(battleTickFrame);battleTickFrame=0;
    if(endlessNow){buildMenu();ui.screen('screen-menu');return;}
    if(idx>=0) currentWorld=Math.floor(idx/10);
    buildCampaign();
    ui.screen('screen-campaign');
  };
  cancelAnimationFrame(battleTickFrame);
  let lastHud=0;
  const tick=(now=performance.now())=>{
    if(now-lastHud>=100){lastHud=now;refreshBattleHUD();}
    if(GAME?.running) battleTickFrame=requestAnimationFrame(tick);
    else battleTickFrame=0;
  };
  battleTickFrame=requestAnimationFrame(tick);
}
function refreshBattleHUD(){
  if(!GAME)return;
  const hp=$('#hud-pills'),hc=$('#hud-coins'),hw=$('#hud-wave');
  if(hp)hp.textContent=Math.floor(GAME.pills);
  if(hc)hc.textContent=Math.floor(GAME.coins);
  if(hw)hw.textContent=GAME.level.endless?`♾ ${GAME.waveIndex}`:`${GAME.waveIndex}/${GAME.level.waves.length}`; const sw=$('#endless-swap'); if(sw){sw.disabled=!GAME.endlessDeckSwapReady; sw.classList.toggle('ready',!!GAME.endlessDeckSwapReady);}
  document.querySelectorAll('[data-char]').forEach(b=>{
    const ready=(GAME.cooldowns?.[b.dataset.char]||0)<=GAME.t;
    const cd=b.querySelector('.cd');
    b.classList.toggle('selected',b.dataset.char===GAME.selected);
    b.classList.toggle('cooldown',!ready);
    if(cd){
      const left=Math.max(0,(GAME.cooldowns?.[b.dataset.char]||0)-GAME.t);
      cd.textContent=ready?'ГОТОВ':`${left.toFixed(1)}с`;
    }
  });
  const shovel=$('#shovel-btn'); if(shovel)shovel.classList.toggle('active',!!GAME.shovelMode);
  document.querySelectorAll('[data-power]').forEach(b=>{
    const p=DATA.progression.powers.find(x=>x.id===b.dataset.power);
    const blocked=GAME.coins<(p?.cost||999)||(GAME.powerCooldowns?.[b.dataset.power]||0)>GAME.t;
    b.classList.toggle('disabled',blocked);
    b.disabled=blocked;
  });
}
function refreshBattleCards(){refreshBattleHUD()}
function showResult(index,res){const level=DATA.levels[index],card=$('#result-card');if(res.win){const fresh=!SAVE.completed.includes(level.id);completeLevel(SAVE,level.id,level.rewards,level.unlocks||[]);SAVE.stats.kills=(SAVE.stats.kills||0)+res.kills;SAVE.daily.progress.kills=(SAVE.daily.progress.kills||0)+res.kills;for(const e of level.availableEnemies)if(!SAVE.unlockedEnemies.includes(e))SAVE.unlockedEnemies.push(e);const bossId=bossIdForLevel(level);if(bossId&&!SAVE.unlockedBosses.includes(bossId))SAVE.unlockedBosses.push(bossId);saveGame(SAVE);AUDIO.sfx('win');const newUnits=fresh?(level.unlocks||[]).map(id=>DATA.characters.find(c=>c.id===id)).filter(Boolean):[];const unlockNames=newUnits.map(c=>c.name);card.innerHTML=`<div class="victory-burst">✓</div><h2>ПОБЕДА!</h2><p><b>${level.name}</b> пройден.</p><div class="reward-strip"><span>🪙 +${fresh?level.rewards.currency||0:0}</span><span>💊 ${Math.floor(res.pills)}</span><span>☠ ${res.kills} боровых</span>${fresh&&level.rewards?.subKey?`<span class="key-reward">🔑 ${subKeys()[level.rewards.subKey]?.name||'КЛЮЧ'}</span>`:''}</div>${unlockNames.length?`<div class="unlock-section"><div class="unlock-kicker">${level.subLocationRewardKid?'🏡 НАГРАДА ОТВЕТВЛЕНИЯ':'НОВЫЙ РЕБЯТЁНОК'}</div><div class="unlock-grid">${unlockNames.map((n,i)=>{const c=DATA.characters.find(x=>x.name===n);return `<div class="unlock-card"><div class="unlock-icon">${skinVisual(c)}</div><b>${n}</b><small>НОВОЕ!</small></div>`}).join('')}</div><p class="muted">Карточка разблокирована. Можно увидеть её в альманахе и взять в следующую колоду.</p></div>`:''}${fresh&&level.chest?`<div id="chest-block" class="chest-block"><div class="chest-icon">🎁</div><div><b>Сундук уровня</b><span>Внутри — карточки семян и монетки.</span></div><button class="btn warn" id="open-level-chest">ОТКРЫТЬ</button></div>`:''}<div class="result-actions"><button class="btn primary" id="next-level">${level.subLocationId?(level.subLocationFinal?'К ответвлениям':'Следующий уровень'):(index<150?'Следующий уровень':'Финал')}</button><button class="btn" id="back-campaign">Карта</button></div>`;if(unlockNames.length)AUDIO.sfx('unlock');if(fresh&&level.chest){SAVE.chests.basic=(SAVE.chests.basic||0)+1;saveGame(SAVE);$('#open-level-chest').onclick=()=>{const r=openChest(SAVE,'basic',DATA.characters);if(r.ok){AUDIO.sfx('chest');$('#chest-block').innerHTML=`<div class="chest-open">✨ СУНДУК ОТКРЫТ</div><div class="chest-rewards">${r.rewards.map(x=>x.kind==='coins'?`<span>🪙 +${x.amount}</span>`:`<span>${x.icon} 🌱 +${x.amount}</span>`).join('')}</div>`;saveGame(SAVE)}}}$('#next-level').onclick=()=>{GAME?.destroy();GAME=null;cancelAnimationFrame(battleTickFrame);battleTickFrame=0;if(level.subLocationId){if(level.subLocationFinal){buildSubLocations();ui.screen('screen-sublocations')}else{openLoadout(index+1)}}else if(index<149){openLoadout(index+1)}else{buildMenu();ui.screen('screen-menu')}};$('#back-campaign').onclick=()=>{GAME?.destroy();GAME=null;cancelAnimationFrame(battleTickFrame);battleTickFrame=0;if(level.subLocationId){buildSubLocations();ui.screen('screen-sublocations')}else{currentWorld=Math.floor(index/10);buildCampaign();ui.screen('screen-campaign')}};
    } else {AUDIO.sfx('lose');card.innerHTML=`<div class="defeat-icon">✕</div><h2>ПОРАЖЕНИЕ</h2><p>Боровы прорвались к воротам. Сменить колоду, усилить ребят и попробовать снова.</p><div class="result-actions"><button class="btn primary" id="retry">Повторить</button><button class="btn" id="back-campaign">Карта</button></div>`;$('#retry').onclick=()=>{GAME?.destroy();GAME=null;cancelAnimationFrame(battleTickFrame);battleTickFrame=0;openLoadout(index)};$('#back-campaign').onclick=()=>{GAME?.destroy();GAME=null;cancelAnimationFrame(battleTickFrame);battleTickFrame=0;currentWorld=Math.floor(index/10);buildCampaign();ui.screen('screen-campaign')}}$('#result-overlay').classList.add('show');}
function loreEntryFor(selected){
  const ext=window.__RPB_LORE__?.[selected?.id]||{};
  return {detailed:selected?.loreDetailed||ext.loreDetailed||selected?.lore||'',hook:selected?.loreHook||ext.canonCore||selected?.lore||'',dialogue:(selected?.loreDialogue||ext.dialogue||[]),connections:(selected?.loreConnections||ext.connections||[]),mystery:selected?.mysteryHooks||ext.mysteryHooks||''};
}
function buildAlmanac(){
  const el=$('#screen-almanac');
  const bossUnlocked=new Set(SAVE.unlockedBosses||[]);for(const b of DATA.bosses){const level=DATA.levels.find(l=>bossIdForLevel(l)===b.id);if(level&&SAVE.completed.includes(level.id))bossUnlocked.add(b.id);}const guyUnlocked=[...new Set([...(SAVE.unlockedGuys||[]),...(SAVE.ownedPremiumGuys||[]),...(SAVE.serviceGrantedTrueDescended===true?['true_descended']:[])])]; const trueVisible=trueDescendedRevealed(); const guyItems=(DATA.characters||[]).filter(x=>x.id!=='true_descended'||trueVisible); const tabMeta={guys:['🌱','РЕБЯТА',guyItems,guyUnlocked],enemies:['🐗','БОРОВЫ',DATA.enemies,SAVE.unlockedEnemies],bosses:['👑','БОССЫ',DATA.bosses,[...bossUnlocked]]};
  const meta=tabMeta[currentAlmanacKind]||tabMeta.guys;
  playScene('almanac');
  const [kindIcon,kindName,items,unlocked]=meta;
  if(!items.some(x=>x.id===currentAlmanac))currentAlmanac=items[0]?.id;
  const selected=items.find(x=>x.id===currentAlmanac)||items[0];
  const isUnlocked=!!selected&&(unlocked.includes(selected.id)||(selected.id==='true_descended'&&trueVisible));
  const list=items.map(x=>{const ok=unlocked.includes(x.id)||(x.id==='true_descended'&&trueVisible),special=x.id==='true_descended';return `<button class="almanac-list-item ${currentAlmanac===x.id?'active':''} ${ok?'':'locked'} ${special?'unobtainable-entry':''}" data-almanac="${x.id}"><span class="mini-icon">${special?x.icon:(ok?(currentAlmanacKind==='guys'?skinVisual(x):x.icon):'?' )}</span><span>${special?x.name:(ok?x.name:'???')}</span><small>${special?(SAVE.serviceGrantedTrueDescended===true?'☀ СЛУЖЕБНО ВЫДАН':'☀ НЕПОЛУЧАЕМЫЙ'):(kindIcon+' '+(currentAlmanacKind==='guys'?`Lv.${SAVE.plantLevels[x.id]||1}`:ok?'ОТКРЫТО':'LOCK'))}</small></button>`}).join('');
  const guy=isUnlocked&&currentAlmanacKind==='guys';
  const lvl=SAVE.plantLevels[selected?.id]||1,seeds=SAVE.seedCards[selected?.id]||0;
  const req=upgradeRequirements(lvl),coinCost=req.coinCost,cardCost=req.cardCost,levelCap=getPlantLevelCap(SAVE);
  let detail='';
  if(selected?.unobtainable&&selected.id!=='true_descended'&&currentAlmanacKind==='guys'){detail=`<div class="detail-hero boss-detail unobtainable-hero"><div class="big-art">${selected.icon}</div><div><div class="tag">☀ ОСОБАЯ ЗАПИСЬ</div><h2>${selected.name}</h2><p>${selected.description}</p><div class="lore"><b>СТАТУС</b><span>Эта форма не может быть получена, куплена, открыта через сундук или выдана служебной панелью.</span></div></div></div><div class="almanac-lore-grid"><div><b>ПОЛНОЕ ДОСЬЕ</b><span>${selected.loreDetailed}</span></div><div><b>ДИАЛОГИ</b><span>${selected.loreDialogue.map(x=>`<q>${x}</q>`).join(' ')}</span></div><div><b>СВЯЗИ</b><span>${selected.loreConnections.map(x=>`<em>${x}</em>`).join(' · ')}</span></div><div><b>ТЕОРЕТИЧЕСКИЙ СЛЕД</b><span>${selected.mysteryHooks}</span></div></div><div class="detail-stats"><div><b>500</b><span>урон</span></div><div><b>2с</b><span>интервал</span></div><div><b>15с</b><span>сюжетное проявление</span></div><div><b>☀</b><span>неполучаемый</span></div></div>`}
  else if(!selected||!isUnlocked){detail=`<div class="locked-detail"><div class="unknown-seal">?</div><div class="tag">${kindName}</div><h2>???</h2><p>Эта запись пока скрыта. Открывай новые уровни, чтобы узнать больше.</p></div>`}
  else if(guy){
    const pu=DATA.progression.plantUpgrade||{},ms=pu.milestones||{};let healthMult=1+(pu.healthPerLevel||.05)*(lvl-1),damageMult=1+(pu.damagePerLevel||.05)*(lvl-1);for(const [lv,b] of Object.entries(ms))if(lvl>=Number(lv)){healthMult+=Number(b.health||0);damageMult+=Number(b.damage||0)}const health=Math.round(selected.health*healthMult),damage=Math.round(selected.damage*damageMult),atk=Math.max(.25,selected.attackSpeed*(1-(pu.attackSpeedReductionPerLevel||.015)*(lvl-1))),effectiveCost=getLevelCost(selected);
    const progress=Math.min(100,seeds/(cardCost)*100);
    detail=`<div class="detail-hero"><div class="big-art">${currentAlmanacKind==='guys'?skinVisual(selected):selected.icon}</div><div><div class="tag">${selected.rarity}</div><h2>${selected.name}</h2><p>${selected.description}</p><div class="lore"><b>ЛОР</b><span>${selected.lore||'История этого героя пока состоит из слухов и нескольких очень странных заметок.'}</span></div></div></div><div class="almanac-story"><div><b>ПОДРОБНОЕ ДОСЬЕ</b><span>${almanacNotes[selected.id]||'Ребятёнок раскрывается постепенно: сначала кажется простым, но правильная позиция и сочетание с другими защитниками позволяют использовать его намного эффективнее.'}</span></div><div><b>КАК ИГРАТЬ</b><span>${selected.type==='producer'?'Ставь под защитой и следи за экономикой.':selected.type==='tank'?'Используй как передовую опору и выигрывай время для дальних атак.':selected.type==='melee'?'Ставь ближе к маршруту боровых и прикрывай от дальних атак.':selected.type==='chain'?'Старайся ловить несколько боровых одной цепью.':'Комбинируй его с защитными и экономическими ребятами, чтобы раскрыть сильные стороны.'}</span></div><div><b>ПРОГРЕССИЯ</b><span>Предел уровня зависит от открытых миров: первый мир — до Lv.5, после открытия второго — до Lv.10, третьего — до Lv.15, четвёртого и пятого — до Lv.20. Урон растёт умеренно, чтобы разные ребята сохраняли разные роли.</span></div><div><b>СВЯЗИ</b><span>${selected.type==='link'?'Особенно силён рядом со вторым Сырником, потому что создаёт контролируемую электрическую зону.':selected.type==='producer'?'Сочетай с защитником: задача такого ребятёнка — пережить несколько циклов генерации.':selected.type==='tank'?'Подставляй под него дальнюю атаку и используй свободное пространство позади.':'Комбинируй с контрмерой к тем типам боровых, которые сильнее всего мешают этой роли.'}</span></div><div><b>ИСТОРИЯ</b><span>${selected.lore||almanacNotes[selected.id]}</span></div></div><div class="detail-stats"><div><b>Lv.${lvl}/${levelCap}</b><span>уровень</span></div><div><b>${health}</b><span>здоровье</span></div><div><b>${damage}</b><span>урон</span></div><div><b>${atk.toFixed(2)}с</b><span>интервал атаки</span></div><div><b>💊 ${effectiveCost}</b><span>стоимость</span></div></div><div class="seed-progress"><div><span>Карточки семян</span><b>🌱 ${seeds}/${cardCost}</b></div><i><em style="width:${progress}%"></em></i></div><div class="upgrade-box"><div><b>Прокачка героя</b><span>🪙 ${coinCost} + 🌱 ${cardCost} · максимум Lv.20</span></div><button class="btn primary" id="upgrade-btn" ${lvl>=levelCap||SAVE.currency<coinCost||seeds<cardCost?'disabled':''}>${lvl>=levelCap?(levelCap>=20?'МАКС. УРОВЕНЬ':`ДОСТИГНУТ КАП ДЛЯ МИРА (${levelCap})`):'УЛУЧШИТЬ'}</button></div><div class="milestones"><span>Lv.5 · +1.5% урон / +4% HP</span><span>Lv.10 · +2% урон / +6% HP</span><span>Lv.15 · +2.5% урон / +8% HP</span><span>Lv.20 · +3.5% урон / +10% HP</span></div>`;
  } else if(currentAlmanacKind==='enemies'){
    const le=loreEntryFor(selected);
    detail=`<div class="detail-hero"><div class="big-art">${selected.icon}</div><div><div class="tag">Боров</div><h2>${selected.name}</h2><p>${selected.description}</p><div class="lore"><b>ЛОРНАЯ КАНВА</b><span>${le.hook}</span></div></div></div><div class="detail-stats"><div><b>${selected.health}</b><span>здоровье</span></div><div><b>${selected.damage}</b><span>урон</span></div><div><b>${selected.speed}</b><span>скорость</span></div><div><b>+${selected.reward}</b><span>награда</span></div></div><div class="almanac-lore-grid"><div><b>ПОЛНОЕ ДОСЬЕ</b><span>${le.detailed}</span></div><div><b>РЕПЛИКИ</b><span>${le.dialogue.map(x=>`<q>${x}</q>`).join(' ')}</span></div><div><b>СВЯЗИ</b><span>${le.connections.map(x=>`<em>${x}</em>`).join(' · ')||'Связи пока не раскрыты.'}</span></div><div><b>ЗАГАДКА</b><span>${le.mystery}</span></div></div><div class="counterplay"><b>Тактика</b><span>${selected.counterplay}</span></div>`;
  } else {
    const le=loreEntryFor(selected);
    detail=`<div class="detail-hero boss-detail"><div class="big-art">${selected.icon}</div><div><div class="tag">БОСС МИРА ${selected.world+1}</div><h2>${selected.name}</h2><p>${selected.description}</p><div class="lore"><b>КАНОН</b><span>${le.hook}</span></div></div></div><div class="detail-stats"><div><b>${selected.health}</b><span>база HP</span></div><div><b>${selected.damage}</b><span>база урон</span></div><div><b>${selected.speed}</b><span>база скорость</span></div><div><b>${selected.phases}</b><span>фаз</span></div><div><b>×${Number(selected.difficultyScale||1).toFixed(2)}</b><span>масштаб мира</span></div></div><div class="counterplay"><b>Фазы</b><span>${(selected.phaseNames||[]).map((x,i)=>`Фаза ${i+1}: ${x}`).join(' · ')}</span></div><div class="almanac-lore-grid"><div><b>ПОЛНОЕ ДОСЬЕ</b><span>${le.detailed}</span></div><div><b>ДИАЛОГИ</b><span>${le.dialogue.map(x=>`<q>${x}</q>`).join(' ')}</span></div><div><b>СВЯЗИ</b><span>${le.connections.map(x=>`<em>${x}</em>`).join(' · ')||'Связи скрыты до дальнейшего прохождения.'}</span></div><div><b>ЗАГАДКА</b><span>${le.mystery}</span></div></div><div class="counterplay"><b>Как выжить</b><span>${selected.counterplay}</span></div>`;
  }
  el.innerHTML=`<div class="center-stage">${menuTop('АЛЬМАНАХ','Карточки, характеристики, лор и прокачка')}<div class="almanac-tabs">${Object.entries(tabMeta).map(([k,m])=>`<button class="tab ${currentAlmanacKind===k?'active':''}" data-kind="${k}">${m[0]} ${m[1]}</button>`).join('')}</div><section class="almanac-layout"><aside class="panel almanac-list">${list}</aside><article class="panel almanac-detail">${detail}</article></section></div>`;
  el.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{currentAlmanacKind=b.dataset.kind;const m=tabMeta[currentAlmanacKind];currentAlmanac=m[2][0]?.id;buildAlmanac()});
  el.querySelectorAll('[data-almanac]').forEach(b=>b.onclick=()=>{currentAlmanac=b.dataset.almanac;buildAlmanac()});
  el.querySelector('#upgrade-btn')?.addEventListener('click',()=>{const r=upgradePlant(SAVE,selected.id);if(r.ok){AUDIO.sfx('upgrade');buildAlmanac()}else AUDIO.sfx('error')});
  ui.bind();
}
function buildShop(){
  const el=$('#screen-shop');playScene('shop_'+currentShopTab);
  const pack=ensureSeedPack(SAVE,DATA.characters),offers=ensureDailySkins(SAVE),skins=getSkinCatalog();const dailyIds=new Set(offers.map(s=>s.id));
  const tabs=[['seeds','🌱 Семена'],['chests','🎁 Сундуки'],['skins','🎨 Скины'],['premium','💎 Ребята']];
  syncPremiumOwnership();
  const premium=DATA.characters.filter(c=>c.rarity==='legendary'||PREMIUM_IDS.has(c.id));
  const seedView=`<section class="shop-feature panel reveal-card"><div class="feature-icon">🌱</div><div class="feature-copy"><span class="eyebrow">ЕЖЕЧАСНЫЙ ПАК</span><h2>${icon(pack.plantId)} ${DATA.characters.find(c=>c.id===pack.plantId)?.name||'Ребятёнок'}</h2><p>${pack.amount} карточек одного случайного открытого ребятёнка. Обновление через ${Math.max(1,Math.ceil((pack.expiresAt-Date.now())/60000))} мин.</p><strong>${pack.price} 🪙</strong></div><button class="btn primary big" id="buy-seeds">Купить ${pack.amount} 🌱</button></section>`;
  const chestView=`<div class="shop-grid compact-grid"><article class="shop-card panel reveal-card"><div class="shop-icon">🎁</div><h3>Обычный сундук</h3><p>Карточки семян и монеты.</p><strong>120 🪙</strong><button class="btn primary" id="buy-basic">Купить</button></article><article class="shop-card panel reveal-card"><div class="shop-icon">💠</div><h3>Большой сундук</h3><p>Больше карточек, монет и небольшой шанс на кристаллы.</p><strong>300 🪙</strong><button class="btn primary" id="buy-premium">Купить</button></article></div><div class="chest-open-row"><button class="btn warn" id="open-basic" ${SAVE.chests.basic?'':'disabled'}>Открыть обычный (${SAVE.chests.basic})</button><button class="btn" id="open-premium" ${SAVE.chests.premium?'':'disabled'}>Открыть большой (${SAVE.chests.premium})</button></div>`;
  const skinToolbar=`<section class="skin-catalog-tools panel"><div class="skin-tools-top"><div><span class="eyebrow">УМНЫЙ КАТАЛОГ</span><h3>Скины</h3></div><span class="skin-results-count" id="skin-results-count"></span></div><div class="skin-tools-grid"><label class="skin-search"><span>Поиск</span><input id="skin-search" type="search" placeholder="Имя скина или ребятёнка…" value="${skinShopState.search.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}"></label><label><span>Персонаж</span><select id="skin-char-filter"><option value="all">Все персонажи</option>${DATA.characters.map(c=>`<option value="${c.id}" ${skinShopState.char===c.id?'selected':''}>${c.name}</option>`).join('')}</select></label><label><span>Состояние</span><select id="skin-status-filter"><option value="all" ${skinShopState.status==='all'?'selected':''}>Все</option><option value="available" ${skinShopState.status==='available'?'selected':''}>Не куплены</option><option value="owned" ${skinShopState.status==='owned'?'selected':''}>Куплены</option><option value="equipped" ${skinShopState.status==='equipped'?'selected':''}>Надеты</option></select></label><label><span>Сортировка</span><select id="skin-sort"><option value="daily" ${skinShopState.sort==='daily'?'selected':''}>Сначала сегодняшние</option><option value="name" ${skinShopState.sort==='name'?'selected':''}>По названию</option><option value="character" ${skinShopState.sort==='character'?'selected':''}>По персонажу</option><option value="priceAsc" ${skinShopState.sort==='priceAsc'?'selected':''}>Цена ↑</option><option value="priceDesc" ${skinShopState.sort==='priceDesc'?'selected':''}>Цена ↓</option></select></label></div><div class="skin-filter-chips"><button class="skin-filter-chip ${skinShopState.status==='all'?'active':''}" data-skin-status="all">Все</button><button class="skin-filter-chip ${skinShopState.status==='available'?'active':''}" data-skin-status="available">Не куплены</button><button class="skin-filter-chip ${skinShopState.status==='owned'?'active':''}" data-skin-status="owned">Куплены</button><button class="skin-filter-chip ${skinShopState.status==='equipped'?'active':''}" data-skin-status="equipped">Надеты</button></div></section>`;
  const skinsView=`<section class="skin-shop-head panel"><div><span class="eyebrow">ЕЖЕДНЕВНАЯ ВИТРИНА</span><h2>Все скины в одном каталоге</h2><p>Три предложения на сегодня. Каталог можно фильтровать, искать и сортировать без потери визуала.</p></div><div class="today-pills">${offers.map(s=>`<span>${skinVisual(DATA.characters.find(c=>c.id===s.charId),s)} ${s.name}</span>`).join('')}</div><div class="daily-reroll"><button class="btn primary" id="reroll-skins" ${SAVE.crystals<15?'disabled':''}>↻ Реранить витрину · 15 💎</button><small>Текущие предложения будут заменены.</small></div></section>${skinToolbar}<div class="skin-catalog" id="skin-catalog-list"></div>`;
  const premiumView=`<section class="premium-hero panel"><div><span class="eyebrow">КРИСТАЛЬНЫЙ ШКАФ</span><h2>Донатные ребята</h2><p>Покупай особых ребят за 💎. Кристаллы больше не выдаются рекламой в обычном интерфейсе.</p></div><strong>💎 ${SAVE.crystals||0}</strong></section><div class="shop-grid premium-grid">${premium.map(c=>{const owned=isGuyOwned(c);return `<article class="shop-card panel premium-product"><div class="premium-art">${skinVisual(c)}</div><h3>${c.name}</h3><p>${c.description}</p><div class="premium-buy-row"><strong>💎 120</strong><button class="btn primary" data-buy-premium-guy="${c.id}" ${owned?'disabled':''}>${owned?'Куплен':'Купить'}</button></div></article>`}).join('')}</div>`;
  const content=currentShopTab==='seeds'?seedView:currentShopTab==='chests'?chestView:currentShopTab==='skins'?skinsView:premiumView;
  el.innerHTML=`<div class="center-stage">${menuTop('МАГАЗИН','Витрина, семена, сундуки, скины и кристаллы')}<div class="shop-balance"><span>🪙 ${SAVE.serviceInfiniteCurrency?'∞':SAVE.currency}</span><span>💎 ${SAVE.serviceInfiniteCrystals?'∞':(SAVE.crystals||0)}</span><span>🎁 ${SAVE.chests.basic}</span><span>💠 ${SAVE.chests.premium}</span></div><div class="shop-tabs">${tabs.map(([id,label])=>`<button class="tab ${currentShopTab===id?'active':''}" data-shop-tab="${id}">${label}</button>`).join('')}</div>${content}</div>`;
  el.querySelectorAll('[data-shop-tab]').forEach(b=>b.onclick=()=>{currentShopTab=b.dataset.shopTab;buildShop();ui.screen('screen-shop')});
  const spend=amount=>{if(SAVE.currency<amount){AUDIO.sfx('error');return false;}SAVE.currency-=amount;return true;};
  el.querySelector('#buy-seeds')?.addEventListener('click',()=>{const r=buySeedPack(SAVE,DATA.characters);if(!r.ok){AUDIO.sfx('error');return;}AUDIO.sfx('chest');buildShop();ui.screen('screen-shop')});
  el.querySelector('#buy-basic')?.addEventListener('click',()=>{if(!spend(120))return;SAVE.chests.basic++;saveGame(SAVE);buildShop();ui.screen('screen-shop')});
  el.querySelector('#buy-premium')?.addEventListener('click',()=>{if(!spend(300))return;SAVE.chests.premium++;saveGame(SAVE);buildShop();ui.screen('screen-shop')});
  el.querySelector('#open-basic')?.addEventListener('click',()=>showChestOpen('basic'));el.querySelector('#open-premium')?.addEventListener('click',()=>showChestOpen('premium'));
  el.querySelector('#reroll-skins')?.addEventListener('click',()=>{const r=rerollDailySkins(SAVE);if(!r.ok){AUDIO.sfx('error');return;}AUDIO.sfx('unlock');buildShop();ui.screen('screen-shop')});
  const renderSkinCatalog=()=>{
    const q=skinShopState.search.trim().toLowerCase();
    let rows=skins.filter(s=>{const c=DATA.characters.find(x=>x.id===s.charId);const owned=!!SAVE.shop.ownedSkins[s.id];const equipped=SAVE.shop.equippedSkins[s.charId]===s.id;const daily=dailyIds.has(s.id);if(skinShopState.char!=='all'&&s.charId!==skinShopState.char)return false;if(skinShopState.status==='available'&&owned)return false;if(skinShopState.status==='owned'&&!owned)return false;if(skinShopState.status==='equipped'&&!equipped)return false;if(q&&!`${s.name} ${c?.name||''}`.toLowerCase().includes(q))return false;return true;});
    rows.sort((a,b)=>{const ac=DATA.characters.find(x=>x.id===a.charId)?.name||'',bc=DATA.characters.find(x=>x.id===b.charId)?.name||'';const ad=dailyIds.has(a.id),bd=dailyIds.has(b.id);if(skinShopState.sort==='daily'&&ad!==bd)return ad?-1:1;if(skinShopState.sort==='name')return a.name.localeCompare(b.name,'ru');if(skinShopState.sort==='character')return ac.localeCompare(bc,'ru')||a.name.localeCompare(b.name,'ru');if(skinShopState.sort==='priceAsc')return a.price-b.price;if(skinShopState.sort==='priceDesc')return b.price-a.price;return a.name.localeCompare(b.name,'ru');});
    const list=el.querySelector('#skin-catalog-list');if(!list)return;const counter=el.querySelector('#skin-results-count');if(counter)counter.textContent=`Показано ${rows.length} из ${skins.length}`;
    list.innerHTML=rows.length?rows.map(s=>{const c=DATA.characters.find(x=>x.id===s.charId),owned=!!SAVE.shop.ownedSkins[s.id],equipped=SAVE.shop.equippedSkins[s.charId]===s.id,daily=dailyIds.has(s.id);return `<article class="skin-product panel ${daily?'is-daily':''} ${owned?'is-owned':''}"><div class="skin-product-art"><div class="skin-art-badge">${daily?'СЕГОДНЯ':owned?(equipped?'НАДЕТ':'ПОЛУЧЕН'):'КАТАЛОГ'}</div>${skinVisual(c,s)}</div><div class="skin-product-info"><span class="skin-state">${c?.name||''}</span><h3>${s.name}</h3><p>${daily?'Входит в сегодняшнюю витрину · ':''}${s.price} 🪙</p><div class="skin-product-actions">${owned?`<button class="btn ${equipped?'warn':'primary'}" data-equip-skin="${s.id}">${equipped?'Снять':'Надеть'}</button>`:`<strong>${s.price} 🪙</strong><button class="btn ${daily?'primary':'ghost'}" data-buy-skin="${s.id}" ${daily?'':'disabled'}>${daily?'Купить':'Не сегодня'}</button>`}</div></div></article>`}).join(''):`<div class="empty-panel panel skin-empty">Ничего не найдено по текущим фильтрам.</div>`;
    list.querySelectorAll('[data-buy-skin]').forEach(b=>b.onclick=()=>{const r=buyDailySkin(SAVE,b.dataset.buySkin);if(!r.ok){AUDIO.sfx('error');return;}AUDIO.sfx('unlock');buildShop();ui.screen('screen-shop')});
    list.querySelectorAll('[data-equip-skin]').forEach(b=>b.onclick=()=>{const id=b.dataset.equipSkin;const skin=getSkinById(id);if(!skin)return;if(SAVE.shop.equippedSkins[skin.charId]===id)unequipSkin(SAVE,skin.charId);else equipSkin(SAVE,id);AUDIO.sfx('click');renderSkinCatalog();});
  };
  if(currentShopTab==='skins'){
    el.querySelector('#skin-search')?.addEventListener('input',e=>{skinShopState.search=e.target.value;renderSkinCatalog()});
    el.querySelector('#skin-char-filter')?.addEventListener('change',e=>{skinShopState.char=e.target.value;renderSkinCatalog()});
    el.querySelector('#skin-status-filter')?.addEventListener('change',e=>{skinShopState.status=e.target.value;renderSkinCatalog()});
    el.querySelector('#skin-sort')?.addEventListener('change',e=>{skinShopState.sort=e.target.value;renderSkinCatalog()});
    el.querySelectorAll('[data-skin-status]').forEach(b=>b.onclick=()=>{skinShopState.status=b.dataset.skinStatus;buildShop()});
    renderSkinCatalog();
  }
  el.querySelectorAll('[data-buy-premium-guy]').forEach(b=>b.onclick=()=>{const r=buyPremiumGuy(SAVE,b.dataset.buyPremiumGuy,DATA.characters);if(!r.ok){AUDIO.sfx('error');return;}AUDIO.sfx('unlock');buildShop();ui.screen('screen-shop')});
  ui.bind();
}
function showChestOpen(type){const r=openChest(SAVE,type,DATA.characters);if(!r.ok)return;AUDIO.sfx('chest');const el=$('#screen-shop');el.innerHTML=`<div class="center-stage chest-screen"><div class="chest-opening">🎁<span>СУНДУК ОТКРЫВАЕТСЯ</span></div><div class="chest-reveal panel"><h2>НАГРАДА</h2><div class="chest-rewards">${r.rewards.map(x=>x.kind==='coins'?`<div class="reward-tile coin">🪙<b>+${x.amount}</b></div>`:`<div class="reward-tile seed">${x.icon}<b>🌱 +${x.amount}</b><small>${x.name}</small></div>`).join('')}</div><button class="btn primary" id="chest-back">Забрать</button></div></div>`;el.querySelector('#chest-back').onclick=()=>{buildShop();ui.screen('screen-shop')};}
function buildZen(){
  const el=$('#screen-zen');playScene('garden');const now=Date.now();if(!SAVE.zen.slots)SAVE.zen.slots=[];while(SAVE.zen.slots.length<6)SAVE.zen.slots.push({charId:null,readyAt:0});
  el.innerHTML=`<div class="center-stage">${menuTop('САД ДЗЕН','Меняй ребятёнка в любом горшке и собирай семена')}<section class="zen-board panel"><div class="zen-sky"><span>☀️</span><span>🌤️</span><span>🌙</span><span>✨</span></div><div class="zen-grid">${SAVE.zen.slots.map((slot,i)=>{const c=slot.charId?DATA.characters.find(x=>x.id===slot.charId):null;const remaining=Math.max(0,Math.ceil((slot.readyAt-now)/1000));const options=DATA.characters.filter(x=>!x.unobtainable&&(SAVE.unlockedGuys.includes(x.id)||SAVE.ownedPremiumGuys?.includes(x.id))).map(x=>`<option value="${x.id}" ${slot.charId===x.id?'selected':''}>${x.name}</option>`).join('');return `<article class="zen-pot"><div class="zen-plant">${c?.icon||'🌱'}</div><b>${c?.name||'Свободный горшок'}</b><select data-plant="${i}"><option value="">${c?'Убрать из горшка':'Выбрать ребятёнка'}</option>${options}</select><small>${remaining?'Готово через '+remaining+'с':'Готов к уходу'}</small><button class="btn ${remaining||!c?'':'primary'}" data-care="${i}" ${remaining||!c?'disabled':''}>${remaining?'Отдыхает':c?'Ухаживать':'Сначала выбери'}</button></article>`}).join('')}</div><div class="zen-note">Смена ребятёнка не сбрасывает время отдыха. Уход даёт 1–3 карточки семян и становится доступен через короткое время.</div></section></div>`;
  el.querySelectorAll('[data-care]').forEach(b=>b.onclick=()=>{const i=+b.dataset.care,slot=SAVE.zen.slots[i],c=DATA.characters.find(x=>x.id===slot.charId);if(!c)return;const amount=1+Math.floor(Math.random()*3);addSeedCards(SAVE,c.id,amount);slot.readyAt=Date.now()+((DATA.progression.zenGarden?.careCooldownSec||60)*1000);saveGame(SAVE);AUDIO.sfx('pill');buildZen();});
  el.querySelectorAll('[data-plant]').forEach(s=>s.onchange=()=>{const i=+s.dataset.plant;const next=s.value||null;SAVE.zen.slots[i].charId=next;saveGame(SAVE);buildZen();});ui.bind();}

function buildQuests(){ensureDaily(SAVE);const el=$('#screen-quests');playScene('quests');const qs=dailyTemplatesList();el.innerHTML=`<div class="center-stage">${menuTop('ЕЖЕДНЕВНЫЕ КВЕСТЫ','Обновляются раз в день')}<div class="quest-board panel"><div class="quest-date">Сегодня · ${SAVE.daily.date}</div>${qs.map(q=>{const progress=Math.min(q.goal,SAVE.daily.progress[q.type]||0),done=progress>=q.goal,claimed=SAVE.daily.claimed.includes(q.id);return `<article class="quest"><div class="quest-icon">${q.type==='levels'?'⚔':q.type==='kills'?'🐗':'⚡'}</div><div class="quest-body"><b>${q.title}</b><span>${q.desc}</span><div class="quest-bar"><i style="width:${progress/q.goal*100}%"></i></div><small>${progress}/${q.goal} · ${q.reward.coins?'🪙 '+q.reward.coins:''}${q.reward.chest?' · 🎁 сундук':''}</small></div><button class="btn ${done&&!claimed?'primary':''}" data-claim="${q.id}" ${!done||claimed?'disabled':''}>${claimed?'Получено':done?'Забрать':'В процессе'}</button></article>`}).join('')}</div></div>`;el.querySelectorAll('[data-claim]').forEach(b=>b.onclick=()=>{if(claimDaily(SAVE,b.dataset.claim)){AUDIO.sfx('coin');buildQuests()}});ui.bind();}
function buildSkins(){
  const el=$('#screen-skins');playScene('skins');const skins=getSkinCatalog();
  const owned=skins.filter(s=>SAVE.shop.ownedSkins[s.id]);
  const grouped=getPlayableGuys().map(c=>({c,skins:owned.filter(s=>s.charId===c.id)})).filter(x=>x.skins.length);
  el.innerHTML=`<div class="center-stage skins-room">${menuTop('СКИНЫ','Выбор внешнего вида без изменения игровой логики')}<section class="skin-room-hero panel"><div><span class="eyebrow">ВНЕШНИЙ ВИД</span><h2>Скины остаются твоими</h2><p>Выбери вариант для каждого открытого ребятёнка. Скины меняют визуальный цвет, но не характеристики. Их отображение можно полностью выключить.</p></div><button id="skins-toggle" class="toggle-chip ${SAVE.settings.skinsEnabled!==false?'on':''}">${SAVE.settings.skinsEnabled!==false?'СКИНЫ: ВКЛ':'СКИНЫ: ВЫКЛ'}</button></section><div class="skin-select-grid">${grouped.length?grouped.map(({c,skins})=>{const equipped=SAVE.shop.equippedSkins[c.id];return `<article class="skin-select-card panel"><div class="skin-select-head"><div class="skin-select-art">${skinVisual(c)}</div><div><b>${c.name}</b><small>${equipped?'Надет: '+getSkinById(equipped).name:'Базовый внешний вид'}</small></div></div><div class="skin-variants"><button class="skin-variant ${!equipped?'active':''}" data-base-skin="${c.id}">${c.icon}<span>База</span></button>${skins.map(s=>`<button class="skin-variant ${equipped===s.id?'active':''}" data-room-skin="${s.id}">${skinVisual(c,s)}<span>${s.name}</span></button>`).join('')}</div></article>`}).join(''):`<div class="empty-panel panel">Пока нет купленных скинов. Открой «Магазин → Скины», чтобы получить первый вариант.</div>`}</div></div>`;
  el.querySelector('#skins-toggle').onclick=()=>{SAVE.settings.skinsEnabled=SAVE.settings.skinsEnabled===false;saveGame(SAVE);applyTheme();buildSkins()};
  el.querySelectorAll('[data-base-skin]').forEach(b=>b.onclick=()=>{unequipSkin(SAVE,b.dataset.baseSkin);buildSkins()});
  el.querySelectorAll('[data-room-skin]').forEach(b=>b.onclick=()=>{equipSkin(SAVE,b.dataset.roomSkin);buildSkins()});
  ui.bind();
}

const SERVICE_PASSWORD='8790.Po';
let serviceAuthenticated=false;
let servicePlantSearch='';
function servicePlantOwned(id){if(id==='true_descended')return SAVE.serviceGrantedTrueDescended===true && SAVE.unlockedGuys?.includes(id);return SAVE.unlockedGuys?.includes(id)||SAVE.ownedPremiumGuys?.includes(id)||SAVE.shop?.ownedPremiumGuys?.includes(id)||SAVE.shop?.premiumPurchases?.includes(id);}
function serviceAddToArray(obj,key,id){if(!obj)return;if(!Array.isArray(obj[key]))obj[key]=[];if(!obj[key].includes(id))obj[key].push(id);}
function serviceRemoveFromArray(obj,key,id){if(!obj)return;if(Array.isArray(obj[key]))obj[key]=obj[key].filter(x=>x!==id);else if(obj[key]&&typeof obj[key]==='object')obj[key][id]=false;}
function serviceGrantPlant(id){const c=DATA.characters.find(x=>x.id===id);if(!c)return;if(id==='true_descended'){SAVE.serviceGrantedTrueDescended=true;serviceAddToArray(SAVE,'unlockedGuys',id);if(!SAVE.plantLevels[id])SAVE.plantLevels[id]=1;if(!Number.isFinite(Number(SAVE.seedCards[id])))SAVE.seedCards[id]=0;saveGame(SAVE);return;}if(c.unobtainable)return;serviceAddToArray(SAVE,'unlockedGuys',id);if(c.rarity==='legendary'||PREMIUM_IDS.has(id))serviceAddToArray(SAVE,'ownedPremiumGuys',id);if(!SAVE.plantLevels[id])SAVE.plantLevels[id]=1;if(!Number.isFinite(Number(SAVE.seedCards[id])))SAVE.seedCards[id]=0;saveGame(SAVE);}
function serviceRevokePlant(id){const c=DATA.characters.find(x=>x.id===id);if(c?.unobtainable&&id!=='true_descended')return;if(id==='true_descended')SAVE.serviceGrantedTrueDescended=false;serviceRemoveFromArray(SAVE,'unlockedGuys',id);serviceRemoveFromArray(SAVE,'ownedPremiumGuys',id);serviceRemoveFromArray(SAVE,'premiumGuys',id);serviceRemoveFromArray(SAVE,'purchasedPremiumGuys',id);serviceRemoveFromArray(SAVE.shop,'ownedPremiumGuys',id);serviceRemoveFromArray(SAVE.shop,'premiumPurchases',id);serviceRemoveFromArray(SAVE.shop,'premiumGuys',id);for(const key of Object.keys(SAVE.decks||{}))SAVE.decks[key]=(SAVE.decks[key]||[]).filter(x=>x!==id);for(const slot of (SAVE.zen?.slots||[]))if(slot.charId===id)slot.charId=null;saveGame(SAVE);}
function serviceGrantAllPlants(){for(const c of DATA.characters)if(!c.unobtainable)serviceGrantPlant(c.id);saveGame(SAVE);}
function serviceRevokeAllPlants(){const keep=new Set(['dimasik','kovsh']);for(const c of DATA.characters){if(keep.has(c.id))continue;if(c.id==='true_descended'||!c.unobtainable)serviceRevokePlant(c.id);}saveGame(SAVE);}
function serviceFullProgression(){
  if(!confirm('Открыть ПОЛНУЮ ПРОГРЕССИЮ? Это изменит текущий прогресс: все уровни, ребята, боровы, боссы, описания, уровни, скины, монеты и кристаллы.'))return;
  const allLevelIds=(DATA.levels||[]).map(x=>x.id).filter(Boolean);
  const allGuyIds=(DATA.characters||[]).map(x=>x.id).filter(Boolean);
  const allEnemyIds=(DATA.enemies||[]).map(x=>x.id).filter(Boolean);
  const allBossIds=(DATA.bosses||[]).map(x=>x.id).filter(Boolean);
  SAVE.completed=[...new Set(allLevelIds)];
  SAVE.unlockedGuys=[...new Set(allGuyIds)];
  SAVE.unlockedEnemies=[...new Set(allEnemyIds)];
  SAVE.unlockedBosses=[...new Set(allBossIds)];
  SAVE.cheatUnlockedWorlds=worldInfo.map((_,i)=>i);
  SAVE.subKeys={hope:true,dream:true,reality:true};
  SAVE.serviceGrantedTrueDescended=true;
  SAVE.currency=Number.MAX_SAFE_INTEGER;
  SAVE.crystals=Number.MAX_SAFE_INTEGER;
  SAVE.serviceInfiniteCurrency=true;
  SAVE.serviceInfiniteCrystals=true;
  if(!SAVE.plantLevels||typeof SAVE.plantLevels!=='object')SAVE.plantLevels={};
  if(!SAVE.seedCards||typeof SAVE.seedCards!=='object')SAVE.seedCards={};
  for(const c of DATA.characters||[]){SAVE.plantLevels[c.id]=20;SAVE.seedCards[c.id]=999999;}
  if(!Array.isArray(SAVE.ownedPremiumGuys))SAVE.ownedPremiumGuys=[];
  if(!SAVE.shop||typeof SAVE.shop!=='object')SAVE.shop={};
  if(!Array.isArray(SAVE.shop.ownedPremiumGuys))SAVE.shop.ownedPremiumGuys=[];
  if(!Array.isArray(SAVE.shop.premiumPurchases))SAVE.shop.premiumPurchases=[];
  for(const c of DATA.characters||[]){if(c.rarity==='legendary'&&!c.unobtainable){serviceAddToArray(SAVE,'ownedPremiumGuys',c.id);serviceAddToArray(SAVE.shop,'ownedPremiumGuys',c.id);serviceAddToArray(SAVE.shop,'premiumPurchases',c.id);}}
  SAVE.shop.ownedSkins={...(SAVE.shop.ownedSkins||{})};
  for(const skin of (getSkinCatalog?.()||[]))SAVE.shop.ownedSkins[skin.id]=true;
  SAVE.stats={...(SAVE.stats||{}),levels:Math.max(Number(SAVE.stats?.levels)||0,allLevelIds.length)};
  SAVE.daily=SAVE.daily||{date:todayKey(),progress:{levels:0,kills:0,powers:0},claimed:[]};
  SAVE.daily.progress={levels:allLevelIds.length,kills:Math.max(Number(SAVE.daily.progress?.kills)||0,allEnemyIds.length),powers:Math.max(Number(SAVE.daily.progress?.powers)||0,3)};
  SAVE.daily.claimed=[...new Set(SAVE.daily.claimed||[])];
  saveGame(SAVE);
  AUDIO.sfx('unlock');
}
function serviceGiveAdReward(type){if(type==='coins')SAVE.currency+=120;if(type==='crystals')SAVE.crystals=(SAVE.crystals||0)+5;saveGame(SAVE);AUDIO.sfx(type==='coins'?'coin':'unlock');buildServiceMenu();ui.screen('screen-service');}

function serviceFormatSlotDate(ts){if(!ts)return 'ПУСТО';try{return new Date(ts).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});}catch{return 'СОХРАНЕНО';}}
function serviceRefreshAfterSaveChange(){syncPremiumOwnership();saveGame(SAVE);AUDIO.apply(SAVE.settings);buildServiceMenu();ui.screen('screen-service');}
function serviceSaveSlot(slot){if(!saveToSlot(slot,SAVE)){AUDIO.sfx('error');return;}AUDIO.sfx('unlock');buildServiceMenu();ui.screen('screen-service');}
function serviceLoadSlot(slot){const loaded=loadFromSlot(slot);if(!loaded){AUDIO.sfx('error');return;}SAVE=loaded;if(!Array.isArray(SAVE.cheatUnlockedWorlds))SAVE.cheatUnlockedWorlds=[];AUDIO.apply(SAVE.settings);syncPremiumOwnership();saveGame(SAVE);AUDIO.sfx('unlock');buildServiceMenu();ui.screen('screen-service');}
function serviceDeleteSlot(slot){if(!deleteSaveSlot(slot))return;AUDIO.sfx('click');buildServiceMenu();ui.screen('screen-service');}
function serviceResetCurrentProgress(){if(!confirm('Сбросить ТЕКУЩИЙ прогресс? Слоты сохранений останутся нетронутыми.'))return;SAVE=resetSave();saveGame(SAVE);AUDIO.apply(SAVE.settings);currentWorld=0;servicePlantSearch='';AUDIO.sfx('error');buildServiceMenu();ui.screen('screen-service');}
function buildServiceGate(){const el=$('#screen-service');playScene('settings');el.innerHTML=`<div class="center-stage service-room"><section class="panel service-gate"><div class="service-lock-icon">🔐</div><span class="eyebrow">СЛУЖЕБНЫЙ ДОСТУП</span><h1>Закрытая панель</h1><p>Введите пароль, чтобы открыть тестовые инструменты игры.</p><label class="service-password-label"><span>Пароль</span><input id="service-password" type="password" autocomplete="off" inputmode="text" placeholder="Введите пароль"></label><div class="service-gate-actions"><button class="btn primary big" id="service-login">ВОЙТИ</button><button class="btn ghost" id="service-back">← В меню</button></div><div class="service-error" id="service-error"></div></section></div>`;const input=el.querySelector('#service-password'),err=el.querySelector('#service-error');const submit=()=>{if(input.value===SERVICE_PASSWORD){serviceAuthenticated=true;servicePlantSearch='';buildServiceMenu();ui.screen('screen-service');return;}err.textContent='Неверный пароль.';input.select();AUDIO.sfx('error');};el.querySelector('#service-login').onclick=submit;input.addEventListener('keydown',e=>{if(e.key==='Enter')submit()});el.querySelector('#service-back').onclick=()=>{serviceAuthenticated=false;buildMenu();ui.screen('screen-menu')};setTimeout(()=>input.focus(),0);}
function buildServiceMenu(){
  const el=$('#screen-service');
  if(!serviceAuthenticated){buildServiceGate();return;}
  playScene('settings');
  const q=servicePlantSearch.trim().toLowerCase();
  const plants=DATA.characters.filter(c=>!q||`${c.name} ${c.id}`.toLowerCase().includes(q));
  const ownedCount=DATA.characters.filter(c=>servicePlantOwned(c.id)).length;
  const slots=getSaveSlots();
  el.innerHTML=`<div class="center-stage service-room">${menuTop('СЛУЖЕБНАЯ ПАНЕЛЬ','Тестовые инструменты: читы, выдача растений, реклама и сохранения','service-exit')}
    <div class="service-grid">
      <section class="panel service-panel service-full-progress">
        <div class="service-panel-head"><div><span class="eyebrow">ПОЛНЫЙ РЕЖИМ</span><h2>Полная прогрессия</h2><p>Открывает весь контент, максимальный уровень всех ребят, все уровни, все описания, все скины, все локации и неограниченные монеты и кристаллы.</p></div><span class="service-ad-badge">MAX</span></div>
        <button class="btn primary big" id="service-full-progression">⚡ ПОЛНАЯ ПРОГРЕССИЯ</button>
      </section>
      <section class="panel service-panel">
        <div class="service-panel-head"><div><span class="eyebrow">ЧИТЫ</span><h2>Локации</h2><p>Открытие мира через эту панель не засчитывает прохождение уровней.</p></div><strong>${(SAVE.cheatUnlockedWorlds||[]).length}/${worldInfo.length}</strong></div>
        <div class="service-world-list">${worldInfo.map((w,i)=>{const active=(SAVE.cheatUnlockedWorlds||[]).includes(i);return `<article class="service-world"><span class="service-world-icon">${w[0]}</span><div><b>${w[1]}</b><small>${i===0?'Стартовая локация':active?'Открыта через читы':isWorldUnlocked(i)?'Открыта обычным прогрессом':'Закрыта'}</small></div><button class="btn ${active?'danger':'primary'}" data-service-world="${i}" ${i===0?'disabled':''}>${active?'ЗАБРАТЬ':'ВЫДАТЬ'}</button></article>`}).join('')}</div>
      </section>
      <section class="panel service-panel">
        <div class="service-panel-head"><div><span class="eyebrow">РАСТЕНИЯ / РЕБЯТА</span><h2>Выдать или забрать</h2><p>Выдача открывает персонажа без прохождения. Забор убирает его из доступных колод и горшков Дзен.</p></div><strong>${ownedCount}/${DATA.characters.length}</strong></div>
        <div class="service-plant-actions"><button class="btn primary" id="service-give-all">ВЫДАТЬ ВСЕ</button><button class="btn danger" id="service-take-all">ЗАБРАТЬ ВСЕ</button></div>
        <label class="service-search"><span>Поиск растения</span><input id="service-plant-search" type="search" placeholder="Имя или id…" value="${servicePlantSearch.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}"></label>
        <div class="service-plant-list">${plants.map(c=>{const owned=servicePlantOwned(c.id);return `<article class="service-plant ${owned?'owned':''}"><span class="service-plant-icon">${c.icon}</span><div><b>${c.name}</b><small>${c.id} · ${owned?'ВЫДАН':'НЕ ВЫДАН'}</small></div><button class="btn ${owned?'danger':'primary'}" data-service-plant="${c.id}">${owned?'ЗАБРАТЬ':'ВЫДАТЬ'}</button></article>`}).join('')||'<div class="empty-panel">Ничего не найдено.</div>'}</div>
      </section>
      <section class="panel service-panel service-ads">
        <div class="service-panel-head"><div><span class="eyebrow">РЕКЛАМА</span><h2>Тестовые рекламные награды</h2><p>В обычном магазине рекламных кнопок больше нет. Здесь остаются служебные тесты наград.</p></div><span class="service-ad-badge">DEV</span></div>
        <div class="service-ad-grid"><article><span>📺</span><b>Реклама → монетки</b><small>+120 🪙</small><button class="btn primary" data-service-ad="coins">ИМИТИРОВАТЬ ПРОСМОТР</button></article><article><span>💎</span><b>Реклама → кристаллы</b><small>+5 💎</small><button class="btn primary" data-service-ad="crystals">ИМИТИРОВАТЬ ПРОСМОТР</button></article></div>
      </section>
      <section class="panel service-panel service-robert-ai">
        <div class="service-panel-head"><div><span class="eyebrow">РОБЕРТ AI</span><h2>Тактический разум</h2><p>Необязательный мозг на DeepSeek через RouterAI. Пока функция выключена — запросов к API нет.</p></div><span class="service-ad-badge">DEEPSEEK</span></div>
        <div class="robert-ai-controls">
          <label class="service-ai-toggle"><span><b>Включить ИИ Роберта</b><small>Решения принимаются во время финального боя.</small></span><input id="robert-ai-enabled" type="checkbox"></label>
          <label class="service-search"><span>API ключ RouterAI</span><input id="robert-ai-key" type="password" autocomplete="off" placeholder="Вставь ключ RouterAI"></label>
          <div class="robert-ai-row"><label class="service-search"><span>Модель</span><select id="robert-ai-model"><option value="deepseek/deepseek-r1-0528">DeepSeek R1 0528 — reasoning</option><option value="deepseek/deepseek-chat">DeepSeek Chat</option><option value="deepseek/deepseek-v4-pro-0813">DeepSeek V4 Pro 0813</option></select></label><label class="service-search"><span>Температура</span><input id="robert-ai-temp" type="number" min="0" max="1.2" step="0.05"></label></div>
          <div class="service-ai-status" id="robert-ai-status"></div>
          <div class="service-plant-actions"><button class="btn primary" id="robert-ai-save">СОХРАНИТЬ НАСТРОЙКИ</button><button class="btn ghost" id="robert-ai-clear">УДАЛИТЬ КЛЮЧ</button></div>
          <p class="muted">Ключ хранится только в localStorage этого браузера и не входит в игровые слоты сохранений. Прямой браузерный запрос зависит от CORS-настроек RouterAI.</p>
        </div>
      </section>
      <section class="panel service-panel service-saves">
        <div class="service-panel-head"><div><span class="eyebrow">СОХРАНЕНИЯ</span><h2>5 слотов прогресса</h2><p>Можно сохранить текущий прогресс в слот, сбросить текущий прогресс и затем восстановить любую сохранённую версию.</p></div><span class="service-ad-badge">5 SLOTS</span></div>
        <div class="service-save-list">${slots.map(s=>`<article class="service-save-slot ${s.exists?'filled':'empty'}"><div class="service-save-slot-head"><div><span class="service-save-number">СЛОТ ${s.slot}</span><h3>${s.exists?serviceFormatSlotDate(s.savedAt):'Пустой слот'}</h3></div><span class="service-save-state">${s.exists?'СОХРАНЕНО':'ПУСТО'}</span></div>${s.exists?`<div class="service-save-meta"><span>⚔ ${s.completed} уровней</span><span>🌿 ${s.guys} ребят</span><span>🪙 ${s.currency}</span><span>💎 ${s.crystals}</span></div>`:'<p class="muted">В этот слот ещё ничего не записано.</p>'}<div class="service-save-actions"><button class="btn primary" data-save-slot="${s.slot}">СОХРАНИТЬ СЮДА</button><button class="btn ${s.exists?'':'ghost'}" data-load-slot="${s.slot}" ${s.exists?'':'disabled'}>ЗАГРУЗИТЬ</button><button class="btn danger ghost" data-delete-slot="${s.slot}" ${s.exists?'':'disabled'}>УДАЛИТЬ</button></div></article>`).join('')}</div>
        <div class="service-reset-progress"><div><b>Сброс текущего прогресса</b><small>Удаляет только активный прогресс. Пять слотов при этом сохраняются.</small></div><button class="btn danger" id="service-reset-progress">СБРОСИТЬ ПРОГРЕСС</button></div>
      </section>
    </div>
  </div>`;
  el.querySelectorAll('[data-service-world]').forEach(b=>b.onclick=()=>{const i=+b.dataset.serviceWorld;if(i===0)return;const set=new Set(SAVE.cheatUnlockedWorlds||[]);if(set.has(i))set.delete(i);else set.add(i);SAVE.cheatUnlockedWorlds=[...set].sort((a,b)=>a-b);if(currentWorld===i&&!set.has(i))currentWorld=0;saveGame(SAVE);buildServiceMenu();ui.screen('screen-service')});
  el.querySelector('#service-give-all').onclick=()=>{serviceGrantAllPlants();buildServiceMenu();ui.screen('screen-service')};
  el.querySelector('#service-full-progression').onclick=()=>{serviceFullProgression();buildServiceMenu();ui.screen('screen-service')};
  el.querySelector('#service-take-all').onclick=()=>{serviceRevokeAllPlants();buildServiceMenu();ui.screen('screen-service')};
  el.querySelector('#service-plant-search').oninput=e=>{servicePlantSearch=e.target.value;buildServiceMenu();ui.screen('screen-service');const n=$('#service-plant-search');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}};
  el.querySelectorAll('[data-service-plant]').forEach(b=>b.onclick=()=>{const id=b.dataset.servicePlant;if(servicePlantOwned(id))serviceRevokePlant(id);else serviceGrantPlant(id);buildServiceMenu();ui.screen('screen-service')});
  el.querySelectorAll('[data-service-ad]').forEach(b=>b.onclick=()=>serviceGiveAdReward(b.dataset.serviceAd));
  el.querySelectorAll('[data-save-slot]').forEach(b=>b.onclick=()=>serviceSaveSlot(+b.dataset.saveSlot));
  el.querySelectorAll('[data-load-slot]').forEach(b=>b.onclick=()=>{if(confirm(`Загрузить слот ${b.dataset.loadSlot}? Текущий прогресс будет заменён сохранением из слота.`))serviceLoadSlot(+b.dataset.loadSlot)});
  el.querySelectorAll('[data-delete-slot]').forEach(b=>b.onclick=()=>{if(confirm(`Удалить сохранение из слота ${b.dataset.deleteSlot}?`))serviceDeleteSlot(+b.dataset.deleteSlot)});
  const aiCfg=window.RobertAI?.getConfig?.()||{};
  const aiEnabled=el.querySelector('#robert-ai-enabled'); if(aiEnabled) aiEnabled.checked=!!aiCfg.enabled;
  const aiKey=el.querySelector('#robert-ai-key'); if(aiKey) aiKey.placeholder=aiCfg.apiKey?'Ключ сохранён ••••••••':'Вставь ключ RouterAI';
  const aiModel=el.querySelector('#robert-ai-model'); if(aiModel&&aiCfg.model)aiModel.value=aiCfg.model;
  const aiTemp=el.querySelector('#robert-ai-temp'); if(aiTemp)aiTemp.value=Number(aiCfg.temperature??.35).toFixed(2);
  const aiStatus=el.querySelector('#robert-ai-status');
  const renderAiStatus=()=>{const st=window.RobertAI?.getStatus?.()||{};aiStatus.textContent=st.enabled?(st.configured?`● ИИ ВКЛЮЧЁН · ${st.model} · запросов: ${st.requestCount||0}${st.lastDecision?' · последнее: '+String(st.lastDecision.action||'none'):''}`:'● ВКЛЮЧЁН, НО API КЛЮЧ НЕ ЗАДАН'):`○ ИИ ВЫКЛЮЧЕН`;aiStatus.className='service-ai-status '+(st.enabled&&st.configured?'on':'');if(st.lastError)aiStatus.textContent+=` · ${st.lastError}`;};
  renderAiStatus();
  el.querySelector('#robert-ai-save')?.addEventListener('click',()=>{if(window.RobertAI){window.RobertAI.setConfig({enabled:!!aiEnabled.checked,apiKey:aiKey.value.trim()||window.RobertAI.getConfig().apiKey,model:aiModel.value,temperature:+aiTemp.value});}buildServiceMenu();ui.screen('screen-service');});
  el.querySelector('#robert-ai-clear')?.addEventListener('click',()=>{window.RobertAI?.clearKey?.();buildServiceMenu();ui.screen('screen-service');});
  el.querySelector('#service-reset-progress').onclick=serviceResetCurrentProgress;
  ui.bind();
}
function buildSettings(){const el=$('#screen-settings');playScene('settings');el.innerHTML=`<div class="center-stage">${menuTop('НАСТРОЙКИ','Аудио и сохранение')}<section class="panel settings-grid"><div><div class="row"><span>Музыка</span><input id="music" type="checkbox" ${SAVE.settings.music?'checked':''}></div><div class="row"><span>SFX</span><input id="sfx" type="checkbox" ${SAVE.settings.sfx?'checked':''}></div><div class="row"><span>Громкость музыки</span><input id="mv" class="range" type="range" min="0" max="1" step="0.01" value="${SAVE.settings.musicVolume}"></div><div class="row"><span>Громкость SFX</span><input id="sv" class="range" type="range" min="0" max="1" step="0.01" value="${SAVE.settings.sfxVolume}"></div><div class="row"><span>Скины на поле</span><input id="skins" type="checkbox" ${SAVE.settings.skinsEnabled!==false?'checked':''}></div><div class="row"><span>Тема интерфейса</span><select id="theme">${getThemes().map(t=>`<option value="${t.id}" ${SAVE.settings.theme===t.id?'selected':''}>${t.name}</option>`).join('')}</select></div></div><div><div class="row"><span>Сохранение</span><button id="reset" class="btn danger">Сбросить</button></div><p class="muted">Прогресс хранится в localStorage: уровни, колоды, семена, уровни ребят, сундуки, монеты, Дзен-сад, квесты и настройки.</p></div></section></div>`;el.querySelector('#music').onchange=e=>{SAVE.settings.music=e.target.checked;AUDIO.apply(SAVE.settings);saveGame(SAVE)};el.querySelector('#sfx').onchange=e=>{SAVE.settings.sfx=e.target.checked;AUDIO.apply(SAVE.settings);saveGame(SAVE)};el.querySelector('#mv').oninput=e=>{SAVE.settings.musicVolume=+e.target.value;AUDIO.apply(SAVE.settings);saveGame(SAVE)};el.querySelector('#sv').oninput=e=>{SAVE.settings.sfxVolume=+e.target.value;AUDIO.apply(SAVE.settings);saveGame(SAVE)};el.querySelector('#skins').onchange=e=>{SAVE.settings.skinsEnabled=e.target.checked;saveGame(SAVE)};el.querySelector('#theme').onchange=e=>{SAVE.settings.theme=e.target.value;applyTheme();saveGame(SAVE)};el.querySelector('#reset').onclick=()=>{if(confirm('Точно сбросить прогресс?')){SAVE=resetSave();AUDIO.apply(SAVE.settings);buildMenu();ui.screen('screen-menu')}};ui.bind();}
function startEndless(){
  playScene('endless');
  const level={
    id:'endless',world:14,number:0,name:'БЕСКОНЕЧНЫЙ НАТИСК',background:'assets/backgrounds/world15.png',music:null,
    lanes:5,columns:9,startingPills:350,
    availableGuys:DATA.characters.map(c=>c.id),
    availableEnemies:DATA.enemies.filter(e=>e&&!e.boss).map(e=>e.id),
    waves:[],specialRules:['Бесконечные волны','Первые секунды — спокойное начало','Каждые 6 секунд — обычный поток','Каждые 75 волн — смена колоды'],
    boss:null,eventBoss:null,miniBoss:null,victoryCondition:'survive',rewards:{pills:0,currency:0},unlocks:[],chest:false,deckSize:7,
    endless:true,durationTargetSec:Infinity,hazard:null,hazardDescription:'Собственная бесконечная система волн.',worldRule:'Натиск',
    spawnBalance:'Спокойный старт → постоянный поток каждые 6 секунд → большой натиск → финальный рывок.'
  };
  openLoadoutEndless(level);
}

function openLoadoutEndless(level){
  let deck=(SAVE.endlessDeck||[]).filter(id=>getPlayableGuys().some(c=>c.id===id)).slice(0,deckSize);
  if(!deck.length)deck=getPlayableGuys().slice(0,deckSize).map(c=>c.id);
  const render=()=>{
    const el=$('#screen-game'); const available=getPlayableGuys();
    el.innerHTML=`<div class="center-stage endless-loadout">
      <div class="loadout-header"><div><div class="brand">♾ БЕСКОНЕЧНЫЙ НАТИСК</div><h2>Собери колоду</h2><p>Спокойное начало, затем постоянный поток. Большие натиски добавляются поверх обычных выходов.</p></div>
      <div class="loadout-stats"><span>💊 ${level.startingPills}</span><span>🏆 Рекорд ${SAVE.endlessBest||0}</span></div></div>
      <section class="loadout panel"><div class="loadout-title"><div><b>ВЫБЕРИ ${deckSize} РЕБЯТ</b><span>${deck.length}/${deckSize}</span></div><small>Колоду можно менять на каждом 75-м рубеже.</small></div>
      <div class="selection-grid">${available.map(c=>{const sel=deck.includes(c.id);return `<button class="pick-card ${sel?'selected':''}" data-endless-pick="${c.id}"><div class="pick-icon">${skinVisual(c)}</div><div><b>${c.name}</b><small>Lv.${SAVE.plantLevels[c.id]||1} · 💊 ${getLevelCost(c)}</small></div></button>`}).join('')}</div>
      <div class="deck-strip">${Array.from({length:deckSize},(_,i)=>`<div class="deck-slot">${deck[i]?skinVisual(DATA.characters.find(x=>x.id===deck[i])):'+'}</div>`).join('')}</div>
      <div class="loadout-actions"><button class="btn ghost" id="back-endless">← В меню</button><button class="btn primary big" id="start-endless" ${deck.length===deckSize?'':'disabled'}>♾ НАЧАТЬ НАТИСК</button></div></section></div>`;
    el.querySelectorAll('[data-endless-pick]').forEach(b=>b.onclick=()=>{const id=b.dataset.endlessPick;if(deck.includes(id))deck=deck.filter(x=>x!==id);else if(deck.length<deckSize)deck.push(id);render()});
    el.querySelector('#back-endless').onclick=()=>{buildMenu();ui.screen('screen-menu')};
    el.querySelector('#start-endless').onclick=()=>{SAVE.endlessDeck=deck.slice();saveGame(SAVE);startEndlessBattle(level,deck)};
  };
  ui.screen('screen-game');render();
}

function startEndlessBattle(level,deck){
  const chars=deck.map(id=>DATA.characters.find(c=>c.id===id)).filter(Boolean);
  const el=$('#screen-game');
  el.innerHTML=`<div class="game-wrap endless-battle-wrap"><div class="hud">
    <div class="hud-currency"><span>💊 <b id="hud-pills">${level.startingPills}</b></span><span>🪙 <b id="hud-coins">${SAVE.currency}</b></span></div>
    <div class="wavebox">♾ <span id="hud-wave">1</span></div><div class="endless-stage" id="endless-stage">СТАРТ</div>
    <button id="endless-swap" class="btn ghost" disabled>🧩 СМЕНИТЬ КОЛОДУ</button><div class="hud-spacer"></div>
    <div class="power-row">${DATA.progression.powers.map(p=>`<button class="power" data-power="${p.id}" title="${p.name}: ${p.desc}"><span>${p.icon}</span><b>${p.cost}</b></button>`).join('')}</div>
    <button id="pause-btn" class="btn">⏸</button><button id="shovel-btn" class="tool-btn btn">🪏<span>ЛОПАТА</span></button><button id="quit-btn" class="btn ghost">✕</button>
  </div><div class="canvas-shell"><canvas id="game-canvas" class="game-canvas"></canvas>
    <div id="pause-overlay" class="overlay-screen"><div class="panel result-card"><h2>ПАУЗА</h2><p>Натиск остановлен.</p><div class="result-actions"><button id="resume-btn" class="btn primary">Продолжить</button><button id="quit-from-pause" class="btn">В меню</button></div></div></div>
    <div id="result-overlay" class="overlay-screen"><div id="result-card" class="panel result-card"></div></div>
  </div><div class="cardbar">${chars.map(c=>cardHTML(c,false)).join('')}</div></div>`;
  ui.screen('screen-game');
  GAME=new EndlessModeEngine({canvas:$('#game-canvas'),level,characters:DATA.characters,enemies:DATA.enemies,bosses:DATA.bosses,save:SAVE,audio:AUDIO,progression:DATA.progression,persist:setPersist,onEnd:res=>{
    SAVE.currency=res.coins;SAVE.endlessBest=Math.max(SAVE.endlessBest||0,res.score||0);SAVE.endlessBestWave=Math.max(SAVE.endlessBestWave||0,res.wave||0);saveGame(SAVE);
    const c=$('#result-card');c.innerHTML=`<div class="victory-burst">♾</div><h2>НАТИСК ЗАВЕРШЁН</h2><p>Рекорд: <b>${SAVE.endlessBestWave||0} волн</b> · Уничтожено: ${res.kills||0}</p><div class="result-actions"><button class="btn primary" id="again">Ещё раз</button><button class="btn" id="back">В меню</button></div>`;$('#result-overlay').classList.add('show');
    $('#again').onclick=()=>{GAME?.destroy();GAME=null;cancelAnimationFrame(battleTickFrame);battleTickFrame=0;startEndless()};
    $('#back').onclick=()=>{GAME?.destroy();GAME=null;cancelAnimationFrame(battleTickFrame);battleTickFrame=0;buildMenu();ui.screen('screen-menu')};
  }});
  GAME.activeDeck=deck.slice();GAME.selected=chars[0]?.id||null;bindBattle(chars);GAME.start();
}

function openEndlessDeckSwap(){
  if(!GAME||!GAME.level?.endless||!GAME.endlessDeckSwapReady)return;
  const el=$('#screen-game');const available=getPlayableGuys();let deck=(GAME.activeDeck||[]).slice(0,deckSize);
  const render=()=>{
    const overlay=document.createElement('div');overlay.className='overlay-screen show';overlay.id='endless-deck-overlay';
    overlay.innerHTML=`<div class="panel result-card deck-swap-card"><span class="eyebrow">РУБЕЖ ${GAME.endlessWave}</span><h2>СМЕНА КОЛОДЫ</h2><p>Выбери новый состав. Уже установленные ребята остаются на поле.</p><div class="selection-grid">${available.map(c=>`<button class="pick-card ${deck.includes(c.id)?'selected':''}" data-swap-pick="${c.id}"><div class="pick-icon">${skinVisual(c)}</div><div><b>${c.name}</b><small>Lv.${SAVE.plantLevels[c.id]||1}</small></div></button>`).join('')}</div><div class="deck-strip">${Array.from({length:deckSize},(_,i)=>`<div class="deck-slot">${deck[i]?skinVisual(DATA.characters.find(x=>x.id===deck[i])):'+'}</div>`).join('')}</div><div class="result-actions"><button class="btn ghost" id="swap-cancel">Отмена</button><button class="btn primary" id="swap-confirm" ${deck.length===deckSize?'':'disabled'}>Применить</button></div></div>`;
    el.appendChild(overlay);
    overlay.querySelectorAll('[data-swap-pick]').forEach(b=>b.onclick=()=>{const id=b.dataset.swapPick;if(deck.includes(id))deck=deck.filter(x=>x!==id);else if(deck.length<deckSize)deck.push(id);overlay.remove();render()});
    overlay.querySelector('#swap-cancel').onclick=()=>overlay.remove();
    overlay.querySelector('#swap-confirm').onclick=()=>{GAME.activeDeck=deck.slice();GAME.endlessDeckSwapReady=false;SAVE.endlessDeck=deck.slice();saveGame(SAVE);const chosen=deck.map(id=>DATA.characters.find(c=>c.id===id)).filter(Boolean);const bar=document.querySelector('.cardbar');if(bar)bar.innerHTML=chosen.map(c=>cardHTML(c,false)).join('');overlay.remove();bindBattle(chosen);refreshBattleHUD();AUDIO.sfx('unlock')};
  };render();
}

function buildTierList(){const el=$('#screen-tier');el.innerHTML=`<div class="tier-embed-screen tier-embed-shell"><button class="tier-back" id="tier-back">← МЕНЮ</button><iframe src="tier_list.html?v=24.16_tier_list" title="Tier List Studio"></iframe></div>`;el.querySelector('#tier-back').onclick=()=>{buildMenu();ui.screen('screen-menu')};}

function hook(){ensureDaily(SAVE);applyTheme();document.addEventListener('click',e=>{const t=e.target?.closest?.('#endless-swap');if(t)openEndlessDeckSwap();});app.handlers={menu:()=>{buildMenu();ui.screen('screen-menu')},campaign:()=>{buildCampaign();ui.screen('screen-campaign')},tier:()=>{buildTierList();ui.screen('screen-tier')},almanac:()=>{buildAlmanac();ui.screen('screen-almanac')},shop:()=>{buildShop();ui.screen('screen-shop')},zen:()=>{buildZen();ui.screen('screen-zen')},quests:()=>{buildQuests();ui.screen('screen-quests')},settings:()=>{buildSettings();ui.screen('screen-settings')},sublocations:()=>{buildSubLocations();ui.screen('screen-sublocations')},skins:()=>{buildSkins();ui.screen('screen-skins')},service:()=>{buildServiceGate();ui.screen('screen-service')},'service-exit':()=>{serviceAuthenticated=false;buildMenu();ui.screen('screen-menu')},endless:startEndless};buildMenu();ui.screen('screen-menu');}
window.RPBGame={get DATA(){return DATA},get SAVE(){return SAVE},save(){saveGame(SAVE)},get AUDIO(){return AUDIO}};
const loadData = async () => window.__RPB_DATA__;
(async()=>{try{DATA=await loadData();hook();}catch(e){app.innerHTML=`<div class="fatal"><h1>РЕБЯТА ПРОТИВ БОРОВЫХ</h1><p>${e.message}</p><p>Проект нужно открыть через HTTP-сервер. Используй start.bat.</p></div>`;console.error(e)}})();
