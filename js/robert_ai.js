/* Robert AI — optional DeepSeek brain via RouterAI.
 * The API key is entered locally in the admin panel and is never written into
 * the game save slots. AI is completely dormant until the admin toggle is on.
 */
(function(){
  'use strict';
  const STORAGE_KEY='rpb_robert_ai_v1';
  const API_URL='https://routerai.ru/api/v1/chat/completions';
  const DEFAULT_MODEL='deepseek/deepseek-r1-0528';
  const DEFAULTS={enabled:false,apiKey:'',model:DEFAULT_MODEL,maxTokens:700,temperature:0.35};
  let busy=false;
  let lastRequestAt=0;
  let lastDecision=null;
  let lastError='';
  let requestCount=0;

  const read=()=>{try{const x=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');return {...DEFAULTS,...(x&&typeof x==='object'?x:{})};}catch{return {...DEFAULTS};}};
  const write=x=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(x));}catch{}};
  const normalize=x=>{const c={...DEFAULTS,...(x||{})};c.enabled=!!c.enabled;c.apiKey=String(c.apiKey||'').trim();c.model=String(c.model||DEFAULT_MODEL);c.maxTokens=Math.max(200,Math.min(1800,Number(c.maxTokens)||700));c.temperature=Math.max(0,Math.min(1.2,Number(c.temperature)||.35));return c;};

  function getConfig(){return normalize(read());}
  function setConfig(patch){const c=normalize({...read(),...patch});write(c);return {...c,apiKey:c.apiKey?'••••••••':'',hasKey:!!c.apiKey};}
  function clearKey(){const c=read();c.apiKey='';write(normalize(c));return true;}
  function getStatus(){const c=getConfig();return {enabled:c.enabled,configured:!!c.apiKey,model:c.model,busy,lastDecision,lastError,requestCount};}

  function compactState(state){
    return {
      phase:state.phase,hp:state.hp,maxHp:state.maxHp,hpRatio:state.hpRatio,
      time:Math.round(state.time*10)/10,pills:state.pills,
      guys:(state.guys||[]).slice(0,18),
      enemies:(state.enemies||[]).slice(0,18),
      blocked:(state.blocked||[]).slice(0,14),
      recent:(state.recent||[]).slice(-5)
    };
  }

  const SYSTEM=`Ты — тактический мозг Роберта в игре «Ребята против Боровых».
Твоя задача — принимать решения за босса Роберта на основе состояния поля.
Ты не управляешь кодом и не можешь выполнять произвольные команды. Выбирай только одну допустимую игровую акцию.
Главная цель — вести бой разумно: учитывать количество и расположение ребят, их здоровье, свободные клетки, текущую фазу и уже использованные действия. Не повторяй бессмысленно одну и ту же атаку. Не делай бой невозможным для прохождения. Новые специальные атаки допустимы по фазам: разрушительный огонь/стужа с 1-й, электро-катаклизм/коллизия со 2-й, сила четырёх теней с 3-й, власть Роберта с 4-й.
Верни ТОЛЬКО JSON без markdown и без пояснений в формате:
{"action":"...","rows":[0],"cells":[{"row":0,"col":0}],"targets":[0],"spawnRows":[0],"spawnTypes":["boar"],"message":"..."}
Допустимые action:
row_barrage — ударить выбранные строки;
focus_fire — сфокусировать урон на выбранных индексах ребят;
fracture — заблокировать выбранные клетки и повредить ребят на них;
spawn_pressure — призвать 1-4 врагов в выбранные строки;
rewind — перемотать бой примерно на 4.5 секунды;
side_view — перевернуть поле боком на короткое время;
rave — временно усилить боровых;
destructive_fire — РАЗРУШИТЕЛЬНЫЙ ОГОНЬ, глобальный удар 100;
frost_storm — МОРОЗНАЯ СТУЖА, заморозить ребят на 20 секунд;
electro_cataclysm — ЭЛЕКТРО-КАТАКЛИЗМ, ухудшить работу и 10 урона/с 10 секунд;
collision — РАЗРУШИТЕЛЬНАЯ КОЛЛИЗИЯ, слить две свободные клетки в гору (макс. 5);
four_shadows — СИЛА ЧЕТЫРЁХ ТЕНЕЙ, случайные жертвы и 15-секундный истинный Сошедший;
robert_authority — ВЛАСТЬ РОБЕРТА, забрать случайный столб к боссу и вернуть;
none — ничего не делать.
rows: индексы строк 0..4.
cells: максимум 6 клеток, col 0..8.
targets: индексы ребят из входного списка, максимум 3.
spawnTypes: только boar, boarfast, gunboar, armored, muborov, saefag.
message: короткая фраза Роберта до 70 символов, без раскрытия внутренних рассуждений.`;

  async function decide(state){
    const c=getConfig();
    if(!c.enabled||!c.apiKey)return {ok:false,skipped:true};
    if(busy)return {ok:false,busy:true};
    const now=Date.now();
    if(now-lastRequestAt<6500)return {ok:false,rateLimited:true};
    busy=true;lastRequestAt=now;requestCount++;
    lastError='';
    try{
      const body={model:c.model,messages:[
        {role:'system',content:SYSTEM},
        {role:'user',content:`Состояние боя:\n${JSON.stringify(compactState(state))}`}
      ],max_tokens:c.maxTokens,temperature:c.temperature};
      const res=await fetch(API_URL,{method:'POST',headers:{'Authorization':`Bearer ${c.apiKey}`,'Content-Type':'application/json'},body:JSON.stringify(body)});
      if(!res.ok){const t=await res.text();throw new Error(`RouterAI HTTP ${res.status}${t?`: ${t.slice(0,180)}`:''}`);}
      const data=await res.json();
      const content=data?.choices?.[0]?.message?.content;
      if(!content)throw new Error('RouterAI не вернул текст решения');
      let txt=String(content).trim().replace(/^```(?:json)?/i,'').replace(/```$/,'').trim();
      const a=txt.indexOf('{'),b=txt.lastIndexOf('}');if(a>=0&&b>a)txt=txt.slice(a,b+1);
      const decision=JSON.parse(txt);
      lastDecision=decision;return {ok:true,decision};
    }catch(err){lastError=String(err?.message||err);return {ok:false,error:lastError};}
    finally{busy=false;}
  }

  window.RobertAI={getConfig,setConfig,clearKey,getStatus,decide,get API_URL(){return API_URL}};
})();
