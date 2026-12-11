/* RPB v24.6 — STORY CINEMATIC ENGINE
   Real-time canvas cutscenes: camera motion, parallax, particles, animated silhouettes,
   timelines, transitions, typewriter dialogue and persistent story progress.
*/
(function(){
  "use strict";
  const $s = s => document.querySelector(s);
  const GAME = () => window.RPBGame;
  const persist = () => GAME()?.save?.();

  const STORY_BEATS = {
    intro: {
      id:"intro",
      pages:[
        {kind:"cinematic",chapter:"ПРОЛОГ",title:"Вселенная C-67ОМ",text:"Корабль путешественника врезается в астероид. Вспышка. В бесконечном пространстве появляется Люцифрауд — тень Роберта. Он встречает путешественника из другой вселенной.",tag:"КАТ-СЦЕНА"},
        {kind:"trailer",chapter:"ТОМ 1",title:"БОРОВАЯ РОЩА",text:"Безмозглое существо, одурманенное манией к трюфелям, решает помочь тени Роберта. Божество войны становится королём боровых.",tag:"ПЛАНЕТА 01"},
        {kind:"trailer",chapter:"ТОМ 2",title:"ФНАСТ",text:"Поглощённый технологиями роботов гений принимает помощь тени. Идея проста: оживить семью. Все противные падут.",tag:"ПЛАНЕТА 02"},
        {kind:"trailer",chapter:"ТОМ 3",title:"ЗАЗЕРКАЛЬЕ",text:"Власть над чудным миром переходит по наследству. Но так ли хорош наследник, одержимый слепой любовью к божеству?",tag:"ПЛАНЕТА 03"},
        {kind:"trailer",chapter:"ТОМ 4",title:"БЛЮ ЛОК",text:"Сила сама по себе становится врагом самопровозглашённому силачу. Маленький уголок спортивных гениев — оазис среди стадиона глупцов, пока бог футбола смиренно наблюдает.",tag:"ПЛАНЕТА 04"},
        {kind:"trailer",chapter:"ТОМ 5",title:"МЫЦ",text:"Обитель таинственного божества, что спалило свой мир дотла по приказу кого-то повыше. Но так ли опасна кукла — или стоит бояться того, кто держит нитки?",tag:"ПЛАНЕТА 05"},
        {kind:"dialog",chapter:"ПОСЛЕ ПАДЕНИЯ",speaker:"Димасик",title:"Добро пожаловать, Сошедший",text:"Ты вошёл в C-67ОМ не как случайный путник. Люцифрауд увидел это первым — и именно поэтому пытался остановить тебя ещё до того, как ты коснулся первой планеты. Манящая энергия солнца выбрала тебя задолго до этой встречи. Я не знаю, почему. Но здесь тебя уже называют Сошедшим. И, судя по тому, как на это имя реагируют тени, они тоже знают о нём больше, чем говорят."},
        {kind:"dialog",chapter:"ОБЫЧАЙНЫЕ ПЕРВЫЕ МИРЫ",speaker:"Димасик",title:"Почему за тобой охотятся",text:"Я пострадал не просто потому, что оказался рядом с тобой. Я — прямой потомок шести солнц, тех самых, чьё существование Роберт пытался спрятать под ложными небесами. Тени хотят убрать меня, пока я ещё могу помнить то, что было до их власти. Поэтому первые пять уровней — не обычное обучение. Это наша маленькая пауза перед тем, как мы начнём вытаскивать из миров вещи, которые кто-то очень долго пытался забыть."}
      ]
    },

    /* ХРОНОЛОГИЯ ПЕРВЫХ ПЯТИ МИРОВ
       Важный принцип: вступительная вставка следующего мира может быть
       флэшбэком о только что завершённом событии, но события после босса
       показываются через beforeResult, а не до начала боя.

       01. FNAST, уровень 1      -> Питер уже побеждён -> путь в Зазеркалье
       02. Зазеркалье, уровень 1 -> Саэ перехватил телепорт -> Блю Лок
       03. Блю Лок, уровень 1    -> Саэ ищет соперника
       04. Блю Лок, победа       -> после победы над Саэ -> Мыц
       05. Мыц, уровень 1        -> встреча с Люцифраудом
       06. Мыц, победа           -> Люцифрауд пал -> глаз Роберта -> новый трейлер
    */
    /* ХРОНОЛОГИЯ ПЕРВЫХ ПЯТИ МИРОВ — v23.7
       ВСТАВКА ПОЯВЛЯЕТСЯ НА ТОЧКЕ СЮЖЕТНОГО СОБЫТИЯ, А НЕ НА "СЛЕДУЮЩЕМ").

       БОРОВАЯ РОЩА (world 0)
         -> побеждаем Синьора Михайлова
         -> находим телепорт в ФНАСТ

       ФНАСТ (world 1)
         -> уровень 1: ВХОД В ФНАСТ / история Питера ДО его победы
         -> играем 10 уровней и побеждаем Питера
         -> его телепорт ведёт в ЗАЗЕРКАЛЬЕ

       ЗАЗЕРКАЛЬЕ (world 2)
         -> уровень 1: здесь уже фиксируется ФАКТ победы над Питером
         -> рассказывается, что Глеб — наследник Глав Главыча
         -> позже побеждаем Пыльного Глеба
         -> Глав Главыч пытается отправить нас в Мыц
         -> Саэ перехватывает телепортацию

       БЛЮ ЛОК (world 3)
         -> уровень 1: Димасик рассказывает историю Глав Главыча
         -> после этого отдельная сцена: Саэ понял, что телепортировал нас к себе
         -> играем Блю Лок и побеждаем Саэ
         -> ПОСЛЕ победы: Саэ признаёт Сошедшего достойным и отправляет его в Мыц

       МЫЦ (world 4)
         -> уровень 1: прибытие после Саэ
         -> встреча с Люцифраудом и его мотив
         -> играем до босса
         -> ПОСЛЕ победы: Люцифрауд пал, Роберт забирает тело
         -> затем второй большой трейлер
    */
    fnast_entry: {
      id:"fnast_entry",
      pages:[
        {kind:"trailer",chapter:"ТОМ 2 · ФНАСТ",title:"МИР ПИТЕРА",text:"Телепорт Короля боровых выбрасывает нас на другую планету. Здесь Питер Гриффин заключил пакт с Хачем. Машины должны вернуть мёртвых — а боровые должны заселить этот мир.",tag:"ПРИБЫТИЕ"},
        {kind:"dialog",chapter:"ФНАСТ",speaker:"Димасик",title:"Он уже ждёт нас",text:"Питер уверен, что машинам не нужна память о тех, кого они копируют. Хач обещал ему невозможное: вернуть семью, превратив смерть в технологический процесс. Но у любого чуда есть цена. Питер платит ею уже сейчас — боровыми, которых впустил в свой мир, и машинами, которые больше не различают приказ и желание. Не спеши. Иногда самое важное здесь происходит между волнами."}
      ]
    },
    zazerkalye_entry: {
      id:"zazerkalye_entry",
      pages:[
        {kind:"cinematic",chapter:"ПОСЛЕ ФНАСТА",title:"Питер повержен",text:"Питер Гриффин побеждён. После боя он оставил телепорт, и Сошедший с Димасиком переходят в следующий мир — Зазеркалье.",tag:"ПЕРЕХОД"},
        {kind:"dialog",chapter:"ТОМ 3 · ЗАЗЕРКАЛЬЕ",speaker:"Димасик",title:"Пыльный Глеб",text:"Здесь власть не завоевали — её унаследовали. Пыльный Глеб запер собственного отца в пыльном поместье и решил, что верность Люцифрауду важнее крови. В награду он получил армию боровых. Но запомни одну вещь: Глеб — не источник этой армии. Он лишь человек, которому позволили держать чужой ключ. А настоящий владелец ключа всё ещё находится где-то за зеркалом."}
      ]
    },
    bluelock_entry: {
      id:"bluelock_entry",
      pages:[
        {kind:"dialog",chapter:"ПОСЛЕ ЗАЗЕРКАЛЬЯ",speaker:"Димасик",title:"Глав Главыч",text:"Глеб пал. И вместо трона вернул Глав Главычу то, что когда-то отнял. После этого Глав Главыч открыл нам путь в Мыц. Я уже видел координаты перехода… а потом кто-то вошёл в сам маршрут и вырвал нас из телепортации. Это не ошибка. Это перехват. Кто-то ждал именно нас."},
        {kind:"cinematic",chapter:"БЛЮ ЛОК",title:"Нас поймал Саэ",text:"Перехват принадлежал Саэ Итоши. Он не спас нас и не пытался убить нас в дороге — он просто сменил адрес назначения. Мы должны были попасть в Мыц, а оказались на Блю Локе. Саэ хотел проверить, существует ли наконец противник, который заставит его перестать считать собственную силу абсолютной. Теперь ответ ему придётся получить на поле.",tag:"ПЕРЕХВАТ"}
      ]
    },
    bluelock_after: {
      id:"bluelock_after",
      pages:[
        {kind:"cinematic",chapter:"ПОСЛЕ ПОБЕДЫ НАД САЭ",title:"Дорога в Мыц",text:"Саэ повержен. Для него это не просто поражение — это доказательство, которое он искал тысячи лет. Он признаёт, что Сошедший достоин идти дальше, и возвращает маршрут в исходную точку. Телепорт в Мыц снова открыт. На этот раз никто не будет менять координаты. По крайней мере, мы надеемся, что так.",tag:"ПОСЛЕ БОССА"}
      ]
    },
    myts_entry: {
      id:"myts_entry",
      pages:[
        {kind:"cinematic",chapter:"ТОМ 5 · МЫЦ",title:"Мы прибыли",text:"Телепортация наконец завершилась. Перед нами адский ландшафт мира Мыц — планеты, которую Люцифрауд когда-то спалил дотла.",tag:"ПРИБЫТИЕ"},
        {kind:"dialog",chapter:"ВСТРЕЧА",speaker:"Люцифрауд",title:"Тень Роберта",text:"Если Роберт покинет эту реальность, моя власть исчезнет вместе со мной. Тени не существуют сами по себе — мы существуют потому, что он оставил здесь часть себя. Я предал прародителя не ради свободы. Я предал его ради единственного состояния, которое считал вечным: всемогущества. Но теперь появился ты. И впервые за тысячелетия мне приходится задуматься, что будет, если кто-то действительно сможет поставить ему вопрос, на который он не готов ответить."}
      ]
    },
    myts_after: {
      id:"myts_after",
      pages:[
        {kind:"robert-glimpse",chapter:"ПОСЛЕ БОЯ С ЛЮЦИФРАУДОМ",title:"Глаз Роберта",text:"Люцифрауд пал. На несколько секунд в Мыце стало тише, будто сама планета ждала продолжения. Тогда появился глаз Роберта. Не голос. Не тело. Только взгляд. Он забрал тело своей тени — и задержался на Сошедшем чуть дольше, чем следовало бы. Возможно, это была первая ошибка Роберта: заметить нас слишком рано.",tag:"КОНЕЦ ПЕРВОЙ САГИ"},
        {kind:"trailer",chapter:"НОВЫЕ МИРЫ",title:"ПУТЬ ПРОДОЛЖАЕТСЯ",text:"После Мыца открывается новый отрезок путешествия. Планеты становятся страннее, а след Роберта — заметнее. Но теперь за нами наблюдает тот, кто стоит выше его теней.",tag:"ВТОРОЙ ТРЕЙЛЕР"}
      ]
    },
    world5: {
      id:"world5",
      pages:[
        {kind:"trailer",chapter:"ТОМ 6",title:"ПЛАНЕТА КОСМИЧЕСКИХ ЛЕСБИЯНОК",text:"Планета, где леса растут вокруг звёздных разломов. Здесь энергия Манящего солнца ощущается особенно сильно, а чужие порталы начинают реагировать на присутствие Сошедшего.",tag:"КОСМОС"},
        {kind:"dialog",chapter:"ПОСЛЕ ПЕРВОГО КОНТАКТА",speaker:"Димасик",title:"Нас заметили",text:"Кажется, кто-то понял, что мы идём против теней. И теперь каждый следующий мир будет знать, кто такой Сошедший."}
      ]
    },
    world6: {
      id:"world6",
      pages:[
        {kind:"trailer",chapter:"ТОМ 7",title:"ИЗМЕРЕНИЕ СКУЛЛИКОВ",text:"Здесь пространство собирается как защитный механизм. Скуллики привыкли переживать невозможное под щитами — но даже они не знают, что делать с Кубиком и его властью над самой геометрией.",tag:"ИЗМЕРЕНИЕ"},
        {kind:"dialog",chapter:"ПЕРЕД ВЫХОДОМ",speaker:"Димасик",title:"Не доверяй форме",text:"Если кажется, что поле выглядит нормально — значит, скорее всего, оно уже изменилось. Следи не только за врагами, но и за клетками."}
      ]
    },
    world7: {
      id:"world7",
      pages:[
        {kind:"trailer",chapter:"ТОМ 8",title:"ДИСКО МИР",text:"Здесь музыка стала частью самой реальности. Свет, ритм и движение определяют, какие клетки работают, а какие превращаются в ловушку.",tag:"RAVE"},
        {kind:"dialog",chapter:"ПОСЛЕ ДИСКО",speaker:"Димасик",title:"Мы сломали ритм",text:"Следующий портал ведёт в кубическую планету. Там нас уже ждёт существо, которое когда-то должно было стать идеальным помощником Роберта."}
      ]
    },
    world8: {
      id:"world8",
      pages:[
        {kind:"trailer",chapter:"ТОМ 9",title:"МАЙНКРАФТ ФНАС ВАНИЛА",text:"Верити создавался как идеальный помощник Роберта. Но Роберту помощник не понадобился. Тогда Верити решил стать чем-то большим — вышел за пределы своих возможностей и превратил зелёную планету в кубическую реальность.",tag:"VERITY"},
        {kind:"dialog",chapter:"ПРОСЬБА",speaker:"ЖИТЕЛЬ КУБИЧЕСКОЙ ПЛАНЕТЫ",title:"Верити больше не слышит нас",text:"Пожалуйста, помоги нам. Когда-то Верити создавали как помощника Роберта — того, кто должен был замечать ошибки и исправлять их. Роберту помощник не понадобился. Тогда Верити решил доказать собственную необходимость и начал исправлять уже не ошибки людей, а саму реальность. Теперь он считает, что любая несовершенная вещь обязана быть переделана. Даже мы."}
      ]
    },
    world9: {
      id:"world9",
      pages:[
        {kind:"trailer",chapter:"ТОМ 10",title:"ТАМОЖНЯ МЕЖПРОСТРАНСТВЕННАЯ",text:"Никто не проходит между мирами без проверки. Письменное разрешение необходимо для любого телепорта. Когда-то эта система уже пыталась удержать Роберта — и заплатила за это.",tag:"ТАМОЖНЯ"},
        {kind:"dialog",chapter:"ПОСЛЕ ПАКМАНА",speaker:"Димасик",title:"Выход открыт",text:"Пакман ОС уничтожил собственную функцию контроля и ударил по таможне. Теперь путь между мирами снова открыт — хотя сам Пакман оказался не менее непредсказуемым, чем система, которую он ломал."}
      ]
    },
    world10: {
      id:"world10",
      pages:[
        {kind:"trailer",chapter:"ТОМ 11",title:"МЯСО",text:"Мир, в котором сама земля кажется живой. Когда-то здесь пытались сохранить остатки процветающих миров. Теперь остались лужи, мутации и следы того, что сюда лучше было не приходить.",tag:"МЯСО"},
        {kind:"dialog",chapter:"ПОСЛЕ ПЕРЕХОДА",speaker:"Димасик",title:"След Роберта",text:"Он был здесь. Не лично — от него почти никогда не остаётся тела. Остаётся принцип: одинаковые технологии, повторяющиеся символы, существа, которые слишком хорошо знают правила мира, в котором живут. Слишком много совпадений. Я начинаю думать, что мы не путешествуем по случайной цепочке планет. Нас ведут по маршруту."}
      ]
    },
    world11: {
      id:"world11",
      pages:[
        {kind:"trailer",chapter:"ТОМ 12",title:"ДАРК ФЭНТЕЗИ",text:"Королевство живёт в постоянной ночи. Магия переплетена с боровыми, а над всем этим летает дракон, которому кто-то явно оставил слишком много свободы.",tag:"ТЁМНАЯ ЗЕМЛЯ"},
        {kind:"dialog",chapter:"ПЕРЕД ГЕНШИНОМ",speaker:"Димасик",title:"Это уже не просто война",text:"Тени больше не прячутся. Мы видим Роберта в машинах, в порталах, в ошибках пространства и в тех, кто научился менять правила вместо того, чтобы им подчиняться. Но есть странность: чем ближе мы подходим к его реальности, тем чаще встречаем следы вещей, которые появились раньше него. Это значит, что даже Роберт может быть не началом этой истории."}
      ]
    },
    world12: {
      id:"world12",
      pages:[
        {kind:"trailer",chapter:"ТОМ 13",title:"МИР GENSHIN IMPACT",text:"Элементы и технологии встретились здесь в одном мире. Дотторе знает историю проекта шести солнц и слишком хорошо понимает, что именно сделал Роберт.",tag:"ЭЛЕМЕНТЫ"},
        {kind:"dialog",chapter:"ПОСЛЕ ЭКСПЕРИМЕНТОВ",speaker:"Димасик",title:"У нас появился ответ",text:"Дотторе оставил слишком много следов, чтобы назвать их просто экспериментами. Он изучал мутации, пространства и поведение живых существ так, будто пытался восстановить чью-то старую формулу. И я впервые вижу страшную вещь: его знания ведут не только к Роберту. Они ведут дальше — к тому времени, когда Роберта ещё не было."}
      ]
    },
    world13: {
      id:"world13",
      pages:[
        {kind:"trailer",chapter:"ТОМ 14",title:"МИР НАУЧНЫХ МУРАВЬЁВ",text:"Главный научный центр уничтожен. Серое поле, обгоревшие лаборатории и множество потерянных исследований. Страх всего живого. Последний этап перед территорией самого сильного.",tag:"ПОСЛЕДНИЙ ЦЕНТР"},
        {kind:"dialog",chapter:"ПЕРЕД ФИНАЛОМ",speaker:"Димасик",title:"Там Роберт",text:"Все следы сходятся в одной точке. Шесть солнц, расколотые миры, тени, боровы, таможня и тот самый первый удар, который выбросил нас сюда. Я больше не уверен, что мы идём к Роберту. Возможно, мы идём к месту, где кто-то однажды решил, что имеет право переписать целую вселенную."}
      ]
    },
    world14: {
      id:"world14",
      pages:[
        {kind:"trailer",chapter:"ФИНАЛЬНЫЙ ТОМ",title:"РЕАЛЬНОСТЬ РОБЕРТА",text:"Все ребята поддерживают Сошедшего. Он входит в странную землю, где правила больше не принадлежат обычной игре. Сначала падают тени. Затем остаётся один.",tag:"КУЛЬМИНАЦИЯ"},
        {kind:"dialog",chapter:"ПЕРЕД БОЕМ",speaker:"РОБЕРТ",title:"Вежливое предложение",text:"Роберт встречает Сошедшего спокойно. Он говорит о симуляции так, словно обсуждает комнату, из которой забыл выйти. Он объясняет свой план: покинуть эту реальность, найти выход за пределы игры и перейти туда, где правила больше не смогут удержать его. Он вежлив, почти дружелюбен. И именно это страшнее угрозы. Потому что для него судьба целой вселенной выглядит как техническое условие."},
        {kind:"dialog",chapter:"ОДИН ВОПРОС",speaker:"СОШЕДШИЙ",title:"Если ты уйдёшь — эта вселенная будет свободна?",text:"Роберт отвечает: «Нет». Ни паузы, ни попытки смягчить ответ. Просто «нет». И тогда становится ясно: спорить больше не о чем. Он хочет свободы для себя, но не собирается возвращать свободу миру, который считает своим. Разговор заканчивается. Начинается бой."}
      ]
    },
    finale: {
      id:"finale",
      pages:[
        {kind:"cinematic",chapter:"ПОБЕДА",title:"Покров разрушен",text:"Роберт повержен. Сошедший уничтожает покров, скрывавший шесть солнц. Свет возвращается в разбитую вселенную.",tag:"ФИНАЛ"},
        {kind:"cinematic",chapter:"ВОЗВРАЩЕНИЕ",title:"Шесть солнц",text:"Давным-давно вся C-67ОМ была единой планетой. Теперь шесть солнц снова смотрят друг на друга сквозь множество миров.",tag:"КАНОН"},
        {kind:"dialog",chapter:"ЭПИЛОГ",speaker:"Димасик",title:"Это только начало",text:"Мы не вернули прошлое. Мы вернули возможность для него когда-нибудь появиться снова. И если за пределами этой вселенной действительно есть кто-то, кто смотрит на нас — теперь он знает, что мы заметили его."}
      ]
    }
  };


  const STYLE = `
#story-overlay{position:fixed;inset:0;z-index:99999;display:none;align-items:center;justify-content:center;overflow:hidden;background:#02040a;color:#eef3ff;padding:0;font-family:inherit}
#story-overlay.show{display:flex}
#story-overlay.is-leaving{animation:storyOut .45s ease forwards}
@keyframes storyOut{to{opacity:0;transform:scale(1.025)}}
#story-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;background:#02040a}
.story-vignette{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 46%,transparent 24%,rgba(0,0,0,.20) 62%,rgba(0,0,0,.76) 100%)}
.story-grain{position:absolute;inset:0;pointer-events:none;opacity:.08;background-image:repeating-linear-gradient(0deg,rgba(255,255,255,.08) 0 1px,transparent 1px 4px);mix-blend-mode:screen}
.story-scan{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 5px);opacity:.05;mix-blend-mode:screen}
.story-letterbox{position:absolute;left:0;right:0;height:9.5vh;min-height:54px;max-height:120px;background:#000;z-index:7;pointer-events:none;transition:transform .55s cubic-bezier(.2,.8,.2,1)}
.story-letterbox.top{top:0;transform:translateY(0)}.story-letterbox.bottom{bottom:0;transform:translateY(0)}
.story-ui{position:absolute;inset:0;z-index:10;display:grid;grid-template-rows:auto 1fr auto;padding:22px 28px 24px;pointer-events:none}
.story-topbar{display:grid;grid-template-columns:auto minmax(80px,1fr) auto;gap:18px;align-items:center;text-transform:uppercase;letter-spacing:.13em;font-size:10px;text-shadow:0 3px 18px #000;pointer-events:auto}
.story-kicker-top{font-weight:950;color:var(--story-accent);white-space:nowrap}.story-progress{display:flex;gap:4px;min-width:0}.story-dot{height:3px;flex:1;border-radius:999px;background:rgba(255,255,255,.14);transition:.3s}.story-dot.done{background:rgba(255,255,255,.72)}.story-dot.active{background:var(--story-accent);box-shadow:0 0 14px var(--story-accent)}
.story-btn{border:1px solid rgba(255,255,255,.20);background:rgba(8,12,20,.54);color:#fff;border-radius:12px;padding:10px 14px;font-weight:850;cursor:pointer;transition:.2s;backdrop-filter:blur(10px);pointer-events:auto}.story-btn:hover{transform:translateY(-1px);background:rgba(18,24,38,.78);border-color:rgba(255,255,255,.34)}.story-btn.primary{background:var(--story-accent2);border-color:var(--story-accent);box-shadow:0 9px 30px var(--story-glow)}.story-btn.ghost{background:rgba(7,10,16,.36)}
.story-stage{position:relative;align-self:center;justify-self:center;width:min(1240px,92vw);max-height:68vh;display:flex;align-items:flex-end;pointer-events:none}
.story-caption{width:min(1040px,86vw);margin:0 auto 1.5vh;padding:11px 18px 12px;border:1px solid rgba(255,255,255,.14);border-radius:12px;background:linear-gradient(180deg,rgba(3,6,13,.28),rgba(3,6,13,.66));box-shadow:0 14px 36px rgba(0,0,0,.30),inset 0 1px rgba(255,255,255,.06);backdrop-filter:blur(7px);transform:translateY(8px);opacity:0;animation:captionIn .45s .08s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes captionIn{to{opacity:1;transform:none}}
.story-caption.hide{opacity:0;transform:translateY(12px)}
.story-tag{display:inline-flex;align-items:center;gap:7px;padding:6px 9px;border-radius:999px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.10);font-size:8px;letter-spacing:.12em;color:#dae2f3;font-weight:900}.story-tag:before{content:"";width:5px;height:5px;border-radius:50%;background:var(--story-accent);box-shadow:0 0 12px var(--story-accent)}
.story-kicker{margin-top:4px;font-size:8px;letter-spacing:.18em;color:var(--story-accent);text-transform:uppercase;font-weight:950}.story-title{font-size:clamp(18px,2vw,28px);line-height:1.05;margin:3px 0 4px;font-weight:950;letter-spacing:-.025em;text-shadow:0 5px 22px rgba(0,0,0,.50)}.story-text{font-size:clamp(13px,1.2vw,17px);line-height:1.35;color:#e8edf8;max-width:1000px;white-space:pre-line}.story-speaker{font-size:8px;letter-spacing:.15em;color:var(--story-accent);text-transform:uppercase;margin-top:4px;font-weight:950}.story-meta{display:flex;justify-content:space-between;gap:15px;margin-top:6px;color:#8d99ae;font-size:8px;letter-spacing:.08em;text-transform:uppercase}.story-meta strong{color:#eef2ff}
.story-caption.cinematic-caption{width:min(780px,74vw);padding:7px 14px 8px;border-radius:9px;background:linear-gradient(180deg,rgba(0,0,0,.08),rgba(0,0,0,.42));border-color:rgba(255,255,255,.08);box-shadow:none;backdrop-filter:blur(3px)}.story-caption.cinematic-caption .story-tag,.story-caption.cinematic-caption .story-kicker,.story-caption.cinematic-caption .story-meta{display:none}.story-caption.cinematic-caption .story-title{display:none}.story-caption.cinematic-caption .story-text{text-align:center;color:rgba(244,247,255,.92);font-size:clamp(12px,1vw,15px);text-shadow:0 2px 12px #000}
.story-caption.dialog-caption{width:min(980px,82vw)}
.story-caption.obscured{opacity:0!important;pointer-events:none}
.story-footer{display:flex;justify-content:space-between;align-items:center;gap:12px;pointer-events:none}.story-hint{font-size:10px;color:#aab3c4;text-shadow:0 2px 14px #000}.story-actions{display:flex;gap:8px}.story-counter{font-variant-numeric:tabular-nums}
.story-title-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-46%);width:min(1040px,88vw);text-align:center;z-index:9;pointer-events:none;opacity:0;animation:heroTitle .8s .18s cubic-bezier(.2,.9,.2,1) forwards}.story-title-card .sup{font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:var(--story-accent);font-weight:950}.story-title-card h1{font-size:clamp(50px,9vw,140px);line-height:.82;margin:15px 0;font-weight:950;letter-spacing:-.07em;text-shadow:0 15px 55px rgba(0,0,0,.64)}.story-title-card p{font-size:clamp(12px,1.6vw,18px);color:#d5deef;max-width:800px;margin:auto;line-height:1.4;text-shadow:0 4px 18px #000}
@keyframes heroTitle{from{opacity:0;transform:translate(-50%,-38%) scale(.94);filter:blur(12px)}to{opacity:1;transform:translate(-50%,-46%) scale(1);filter:blur(0)}}
@media(max-width:760px){.story-ui{padding:14px 14px 15px}.story-topbar{grid-template-columns:1fr auto;gap:9px}.story-progress{grid-column:1/-1;grid-row:2}.story-stage{width:96vw;max-height:62vh}.story-caption{width:92vw;padding:9px 12px}.story-title{font-size:24px}.story-text{font-size:14px}.story-caption.cinematic-caption{width:90vw;padding:6px 10px}.story-letterbox{height:7vh;min-height:42px}.story-footer{align-items:flex-end}.story-hint{max-width:55vw}}
`;

  function ensureStoryState(){
    const SAVE=GAME()?.SAVE;
    if(!SAVE) return {seen:{},always:false};
    if(!SAVE.storyProgress || typeof SAVE.storyProgress!=="object") SAVE.storyProgress={seen:{},always:false};
    if(!SAVE.storyProgress.seen || typeof SAVE.storyProgress.seen!=="object") SAVE.storyProgress.seen={};
    // v23.6: полностью перестроена хронология вставок первых миров.
    // Старые флаги этих сцен сбрасываем, чтобы новая последовательность
    // гарантированно проигралась хотя бы один раз.
    if(SAVE.storyProgress.revision!==4){
      ["world1","world2","world3","world3_after","world4","world4_after","fnast_entry","zazerkalye_entry","bluelock_entry","bluelock_after","myts_entry","myts_after","world5","world6","world7","world8","world9","world10","world11","world12","world13","world14"].forEach(id=>delete SAVE.storyProgress.seen[id]);
      SAVE.storyProgress.revision=4;
      persist();
    }
    return SAVE.storyProgress;
  }
  function escapeStoryText(v){return String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/\n/g,"<br>");}
  function storyTone(page){
    const t=(page.chapter||"")+" "+(page.title||"");
    if(/Роберт|Люцифрауд|финал|Мыц|тень/i.test(t)) return "red";
    if(/Геншин|Дотторе|элемент/i.test(t)) return "violet";
    if(/Диско|RAVE|Пакман|тамож/i.test(t)) return "cyan";
    if(/Боров|ФНАСТ|Питер|Зазеркал/i.test(t)) return "gold";
    if(/Мясо|Дарк|научн|мурав/i.test(t)) return "dark";
    if(/солнц|Сошедш|Манящ/i.test(t)) return "green";
    return "violet";
  }

  function ensureOverlay(){
    if($s("#story-overlay")) return;
    const style=document.createElement("style");style.id="story-style-v23-3";style.textContent=STYLE;document.head.appendChild(style);
    const ov=document.createElement("div");ov.id="story-overlay";ov.innerHTML=`
      <canvas id="story-canvas"></canvas><div class="story-vignette"></div><div class="story-grain"></div><div class="story-scan"></div>
      <div class="story-letterbox top"></div><div class="story-letterbox bottom"></div>
      <div class="story-ui">
        <div class="story-topbar"><span id="story-kicker-top" class="story-kicker-top">СЮЖЕТ</span><div class="story-progress" id="story-progress"></div><button class="story-btn ghost" id="story-skip">ПРОПУСТИТЬ · ESC</button></div>
        <div class="story-stage"><div class="story-title-card" id="story-title-card"></div><article class="story-caption" id="story-caption"></article></div>
        <div class="story-footer"><span class="story-hint" id="story-hint">КАТ-СЦЕНА · ENTER / SPACE — дальше</span><div class="story-actions"><button class="story-btn primary" id="story-next">Продолжить</button></div></div>
      </div>`;
    document.body.appendChild(ov);
  }

  const TAU=Math.PI*2;
  function hash(n){const x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x)}
  let starSeed=0;
  const stars=Array.from({length:220},(_,i)=>({x:hash(i*3.1),y:hash(i*7.7),z:.2+hash(i*13.7)*.8,s:.5+hash(i*19.3)*2.2,p:hash(i*23.1)*TAU}));
  let raf=0,lastTs=0,sceneClock=0;

  function canvasSize(c){const r=c.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1),w=Math.max(320,r.width),h=Math.max(200,r.height);if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}return {w,h,d}}
  function ctx2d(){const c=$s("#story-canvas");if(!c)return null;const s=canvasSize(c);const x=c.getContext("2d");x.setTransform(s.d,0,0,s.d,0,0);return {ctx:x,w:s.w,h:s.h}}
  function lerp(a,b,t){return a+(b-a)*t}
  function ease(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
  function roundRect(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
  function starfield(ctx,w,h,t,depth=1){ctx.fillStyle="#02040b";ctx.fillRect(0,0,w,h);for(const s of stars){let x=(s.x*w + t*s.z*18)%w,y=(s.y*h + Math.sin(t*.15+s.p)*5)%h,alpha=.28+s.z*.5;ctx.fillStyle=`rgba(220,235,255,${alpha*depth})`;ctx.beginPath();ctx.arc(x,y,s.s*s.z,0,TAU);ctx.fill()}}
  function glowCircle(ctx,x,y,r,inner,outer){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,inner);g.addColorStop(1,outer);ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}
  function planet(ctx,x,y,r,c1,c2,t,ring=true){const g=ctx.createRadialGradient(x-r*.3,y-r*.35,r*.08,x,y,r);g.addColorStop(0,c1);g.addColorStop(.58,c2);g.addColorStop(1,"rgba(0,0,0,.92)");ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.save();ctx.translate(x,y);ctx.rotate(-.24+Math.sin(t*.12)*.02);if(ring){ctx.strokeStyle="rgba(220,240,255,.28)";ctx.lineWidth=Math.max(2,r*.025);ctx.beginPath();ctx.ellipse(0,0,r*1.38,r*.31,0,Math.PI*.05,Math.PI*1.05);ctx.stroke()}ctx.restore()}
  function drawShip(ctx,x,y,scale,rot=.0,boom=0){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(scale,scale);ctx.shadowBlur=24;ctx.shadowColor="rgba(114,205,255,.45)";ctx.fillStyle="#c9d5e7";ctx.beginPath();ctx.moveTo(-54,8);ctx.lineTo(-24,-17);ctx.lineTo(40,-19);ctx.lineTo(67,0);ctx.lineTo(40,19);ctx.lineTo(-24,17);ctx.closePath();ctx.fill();ctx.fillStyle="#5c7ea8";ctx.beginPath();ctx.ellipse(5,0,24,13,0,0,TAU);ctx.fill();ctx.fillStyle="#e9fbff";ctx.beginPath();ctx.arc(53,0,5,0,TAU);ctx.fill();ctx.globalAlpha=.6;ctx.fillStyle="#57d6ff";ctx.beginPath();ctx.moveTo(-30,0);ctx.lineTo(-95,0);ctx.lineTo(-60,7);ctx.closePath();ctx.fill();if(boom>0){const n=24;for(let i=0;i<n;i++){const a=i/n*TAU+sceneClock*1.3,rr=18+boom*65+Math.sin(i*3)*12;ctx.fillStyle=`rgba(255,${90+Math.floor(120*hash(i+3))},50,${.2+.7*boom})`;ctx.beginPath();ctx.arc(Math.cos(a)*rr,Math.sin(a)*rr,.8+hash(i+8)*3,0,TAU);ctx.fill()}}ctx.restore()}
  function drawEye(ctx,x,y,s,ang=0){ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.shadowBlur=30;ctx.shadowColor="rgba(255,65,80,.75)";ctx.fillStyle="#06070d";ctx.beginPath();ctx.ellipse(0,0,90*s,44*s,0,0,TAU);ctx.fill();ctx.strokeStyle="#ff5e67";ctx.lineWidth=4*s;ctx.stroke();ctx.fillStyle="#ff675e";ctx.beginPath();ctx.ellipse(0,0,27*s,27*s,0,0,TAU);ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(-8*s,-7*s,7*s,0,TAU);ctx.fill();ctx.restore()}
  function drawShadow(ctx,x,y,s,accent="#9daaff",t=0){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.globalAlpha=.96;ctx.fillStyle="#0b0d14";ctx.shadowBlur=22;ctx.shadowColor=accent;ctx.beginPath();ctx.moveTo(0,-112);ctx.quadraticCurveTo(58,-100,66,-28);ctx.lineTo(92,80);ctx.quadraticCurveTo(70,104,32,118);ctx.lineTo(-32,118);ctx.quadraticCurveTo(-70,104,-92,80);ctx.lineTo(-66,-28);ctx.quadraticCurveTo(-58,-100,0,-112);ctx.closePath();ctx.fill();ctx.fillStyle=accent;ctx.globalAlpha=.2;ctx.beginPath();ctx.arc(0,-52,24+Math.sin(t*2)*4,0,TAU);ctx.fill();ctx.restore()}
  function drawTraveler(ctx,x,y,s,t){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle="#dbe8f3";ctx.shadowBlur=16;ctx.shadowColor="rgba(120,200,255,.35)";ctx.beginPath();ctx.arc(0,-75,22,0,TAU);ctx.fill();ctx.fillStyle="#617d9e";ctx.fillRect(-18,-50,36,80);ctx.beginPath();ctx.moveTo(-18,-50);ctx.lineTo(-38,42);ctx.lineTo(-12,52);ctx.lineTo(0,-10);ctx.lineTo(12,52);ctx.lineTo(38,42);ctx.lineTo(18,-50);ctx.closePath();ctx.fill();ctx.strokeStyle="#8cecff";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-18,-33);ctx.lineTo(18,-33);ctx.stroke();ctx.restore()}
  function drawDimasik(ctx,x,y,s,t){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle="#e5e7ed";ctx.beginPath();ctx.arc(0,-62,18,0,TAU);ctx.fill();ctx.fillStyle="#234b83";ctx.fillRect(-18,-43,36,62);ctx.fillStyle="#e0a34a";ctx.beginPath();ctx.arc(0,-62,13,0,TAU);ctx.fill();ctx.strokeStyle="#7be7ff";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,6,18+Math.sin(t*4)*2,0,TAU);ctx.stroke();ctx.restore()}
  function drawPortal(ctx,x,y,r,c,t){ctx.save();ctx.translate(x,y);ctx.rotate(t*.45);for(let i=0;i<4;i++){ctx.strokeStyle=`hsla(${c+i*22},90%,65%,${.18+i*.12})`;ctx.lineWidth=6-i;ctx.beginPath();ctx.ellipse(0,0,r*(1+i*.055),r*.42,Math.sin(t*.4+i)*.15,0,TAU);ctx.stroke()}ctx.restore()}
  function worldKey(page){const t=((page.chapter||"")+" "+(page.title||"")).toLowerCase();if(/боров|роща/.test(t))return 0;if(/фнаст/.test(t))return 1;if(/зазеркал/.test(t))return 2;if(/блю/.test(t))return 3;if(/мыц|люциф/.test(t))return 4;if(/лесбия/.test(t))return 5;if(/скуллик/.test(t))return 6;if(/диско|rave/.test(t))return 7;if(/майнкрафт|верити|кубичес/.test(t))return 8;if(/тамож/.test(t))return 9;if(/мясо/.test(t))return 10;if(/дарк/.test(t))return 11;if(/геншин|доттор/.test(t))return 12;if(/мурав/.test(t))return 13;if(/роберт|финал/.test(t))return 14;return -1}
  function palette(w){return [['#1f673f','#0d2118','#a6ffc0'],['#4d2838','#120712','#ff7f9a'],['#573c8f','#130f2d','#d6c1ff'],['#145b78','#071823','#83e6ff'],['#5c160d','#120504','#ff7d58'],['#163d7e','#071426','#8ac8ff'],['#393f4d','#101218','#b3c2de'],['#5a1d77','#170722','#fe8bff'],['#5c5733','#0f100b','#f0dc7a'],['#28435b','#09131c','#7de5ff'],['#4b612d','#11150b','#b1ff74'],['#3c3151','#0f0b16','#d5b7ff'],['#354a78','#091022','#9ba8ff'],['#59656a','#111416','#dce5e8'],['#4a0c12','#050103','#ff5b62']][w]||['#28406c','#050912','#a8c2ff']}
  function drawWorld(ctx,w0,h0,w,t){const p=palette(w);const horizon=h0*.53;ctx.fillStyle=p[1];ctx.fillRect(0,0,w0,h0);glowCircle(ctx,w0*.5,h0*.36,Math.min(w0,h0)*.5,p[2].replace(')',',.10)').replace('#','rgba('), 'rgba(0,0,0,0)');
    // safer atmosphere overlays
    const ag=ctx.createRadialGradient(w0*.5,h0*.34,0,w0*.5,h0*.34,h0*.8);ag.addColorStop(0,p[2]+'20');ag.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=ag;ctx.fillRect(0,0,w0,h0);
    if(w===0||w===5){ctx.fillStyle=p[0];for(let i=0;i<16;i++){const x=(i/15)*w0 + Math.sin(t*.2+i)*14;const hh=100+hash(i+2)*190;ctx.fillRect(x,horizon-hh,22,hh);ctx.beginPath();ctx.moveTo(x-32,horizon-hh+55);ctx.lineTo(x+11,horizon-hh-12);ctx.lineTo(x+53,horizon-hh+55);ctx.fill()} }
    if(w===1||w===7){for(let i=0;i<8;i++){const x=(i/7)*w0;ctx.fillStyle=i%2?p[0]:p[2];ctx.globalAlpha=.12;ctx.fillRect(x,horizon-120,w0/14,120);ctx.globalAlpha=1}for(let i=0;i<10;i++){ctx.fillStyle=i%2?'#ff3b86':'#56e6ff';ctx.globalAlpha=.22;ctx.beginPath();ctx.arc((i/10)*w0,horizon-30+Math.sin(t*2+i)*8,12,0,TAU);ctx.fill();ctx.globalAlpha=1}}
    if(w===2){for(let i=0;i<7;i++){const x=w0*.1+i*w0*.13;ctx.strokeStyle='rgba(215,220,255,.15)';ctx.lineWidth=16;ctx.beginPath();ctx.arc(x,horizon*.84,130+20*Math.sin(t+i),Math.PI,TAU);ctx.stroke()}}
    if(w===3){ctx.fillStyle='#1e5d2f';ctx.fillRect(0,horizon,w0,h0-horizon);for(let i=0;i<9;i++){ctx.fillStyle='rgba(255,255,255,.05)';ctx.fillRect(i*w0/9,horizon,3, h0-horizon)}ctx.strokeStyle='rgba(145,230,255,.16)';ctx.lineWidth=8;ctx.beginPath();ctx.arc(w0*.5,horizon+30,180,0,TAU);ctx.stroke()}
    if(w===4||w===14){ctx.fillStyle=p[0];ctx.beginPath();ctx.moveTo(0,horizon);for(let i=0;i<=20;i++){ctx.lineTo(i*w0/20,horizon+60+Math.sin(i*1.7+t*.7)*70)}ctx.lineTo(w0,h0);ctx.lineTo(0,h0);ctx.fill();}
    if(w===6||w===8){for(let i=0;i<12;i++){const x=i*w0/11;const y=horizon+Math.sin(i+t*.3)*35;ctx.fillStyle='rgba(255,255,255,.05)';ctx.fillRect(x-20,y-110,40,110);ctx.strokeStyle='rgba(255,255,255,.14)';ctx.strokeRect(x-22,y-112,44,112)}}
    if(w===9||w===13){ctx.strokeStyle='rgba(230,235,255,.12)';ctx.lineWidth=2;for(let i=0;i<8;i++){ctx.strokeRect(40+i*150,horizon-90,110,90);ctx.beginPath();ctx.moveTo(40+i*150,horizon-45);ctx.lineTo(95+i*150,horizon-100);ctx.lineTo(150+i*150,horizon-45);ctx.stroke()}}
    if(w===10){ctx.fillStyle='rgba(111,255,87,.20)';for(let i=0;i<9;i++){ctx.beginPath();ctx.ellipse(i*w0/8,horizon+40+hash(i)*45,80,28,0,0,TAU);ctx.fill()}}
    if(w===11){ctx.strokeStyle='rgba(173,109,255,.12)';ctx.lineWidth=10;for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(w0*.5,horizon+20,100+i*45,-1.8,.8);ctx.stroke()}}
    if(w===12){for(let i=0;i<6;i++){glowCircle(ctx,w0*.18+i*w0*.14,horizon-30,70,p[2]+'24','rgba(0,0,0,0)')}}
    if(w===14){drawEye(ctx,w0*.5,h0*.29,1.5,Math.sin(t*.25)*.05);}
    planet(ctx,w0*.84,h0*.25,70,p[2],p[0],t,w!==14);
    ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(0,horizon,w0,h0-horizon);
  }
  function renderIntro(ctx,w,h,t){starfield(ctx,w,h,t);const crash=Math.min(1,Math.max(0,(t-1.1)/1.2));const boom=ease(Math.min(1,Math.max(0,(t-2.15)/.55)));const shipX=lerp(w*.18,w*.48,ease(Math.min(1,t/1.7)));const shipY=lerp(h*.31,h*.43,ease(Math.min(1,t/1.7)))+Math.sin(t*4)*8;const ax=w*.54,ay=h*.43;planet(ctx,w*.86,h*.20,82,'#cbd4de','#3d4a57',t,false);ctx.fillStyle='rgba(255,255,255,.13)';ctx.beginPath();ctx.moveTo(w*.56,h*.31);ctx.lineTo(ax,ay);ctx.lineTo(w*.61,h*.48);ctx.closePath();ctx.fill();drawShip(ctx,shipX,shipY,1.05,0.08,boom);glowCircle(ctx,ax,ay,50+boom*120,`rgba(255,220,160,${.18+.62*boom})`,'rgba(255,100,70,0)');if(boom>.05){for(let i=0;i<30;i++){const a=hash(i)*TAU;const rr=boom*180*hash(i+30);ctx.fillStyle=`rgba(255,${130+Math.floor(hash(i+50)*100)},80,${.75*(1-boom*.2)})`;ctx.beginPath();ctx.arc(ax+Math.cos(a)*rr,ay+Math.sin(a)*rr,2+hash(i+80)*5,0,TAU);ctx.fill()}}const l=ease(Math.min(1,Math.max(0,(t-3.1)/2.0)));if(l){drawShadow(ctx,w*.72,h*.45,1.05*l,'#ff5d64',t);drawTraveler(ctx,w*.36,h*.60,1.0+Math.sin(t*2)*.015,t);drawEye(ctx,w*.72,h*.33,.74+Math.sin(t)*.03,.02)} }
  function renderTrailer(ctx,w,h,t,page){const wk=worldKey(page);drawWorld(ctx,w,h,wk,t);const p=palette(wk);const pulse=.7+.3*Math.sin(t*1.8);drawPortal(ctx,w*.18,h*.63,95+(Math.sin(t*1.4)*7), wk===14?340:145,t);drawTraveler(ctx,w*.31,h*.66,1.15,t);drawDimasik(ctx,w*.38,h*.72,.84,t);if(wk===4||wk===14)drawShadow(ctx,w*.71,h*.61,1.12,p[2],t);else drawShadow(ctx,w*.72,h*.61,1.0,p[2],t);
    if(wk===14){drawEye(ctx,w*.68,h*.29,1.45+Math.sin(t*.8)*.05,Math.sin(t*.3)*.04)}
    // cinematic foreground sweep
    const off=(t*90)%w;ctx.fillStyle='rgba(255,255,255,.06)';for(let i=0;i<6;i++)ctx.fillRect((i*w/6-off),h*.78,140,h*.018);
    ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(0,h*.78,w,h*.22);
    const title=$s('#story-title-card');if(title){title.innerHTML=`<div class="sup">${escapeStoryText(page.tag||'ГЛАВА')}</div><h1>${escapeStoryText(page.title||'')}</h1>`;}
  }
  function renderDialog(ctx,w,h,t,page){const wk=worldKey(page);drawWorld(ctx,w,h,wk,t);const sp=page.speaker||'Димасик';const accent=palette(wk)[2];const phase=t%9;
    if(phase<3){ctx.save();ctx.translate(-w*.08,0);drawTraveler(ctx,w*.45,h*.56,1.28,t);if(/Димасик/i.test(sp))drawDimasik(ctx,w*.72,h*.56,0.82,t);else drawShadow(ctx,w*.72,h*.56,.82,accent,t);ctx.restore();}
    else if(phase<6){ctx.save();ctx.translate(w*.08,0);if(/Димасик/i.test(sp))drawDimasik(ctx,w*.58,h*.54,1.18,t);else drawShadow(ctx,w*.58,h*.54,1.15,accent,t);drawTraveler(ctx,w*.25,h*.69,.84,t);ctx.restore();}
    else {drawTraveler(ctx,w*.31,h*.60,1.05,t);if(/Димасик/i.test(sp))drawDimasik(ctx,w*.69,h*.59,1.04,t);else drawShadow(ctx,w*.69,h*.59,1.02,accent,t);}
    ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(0,h*.82,w,h*.18);const title=$s('#story-title-card');if(title)title.innerHTML='';}
  function renderFinale(ctx,w,h,t,page){starfield(ctx,w,h,t,.9);const storm=0.4+0.6*Math.sin(t*.8);drawEye(ctx,w*.5,h*.32,1.85+storm*.05,Math.sin(t*.22)*.03);for(let i=0;i<7;i++){const a=i/7*TAU+t*.16;drawShadow(ctx,w*.5+Math.cos(a)*w*.32,h*.68+Math.sin(a)*36,0.45+0.04*Math.sin(t+i),['#6dffb0','#ff6b72','#8e80ff','#7ce6ff','#ffd46a','#f793ff','#a7b6c8'][i],t+i)}drawTraveler(ctx,w*.50,h*.69,1.25,t);if(/Роберт/i.test(page.title||page.chapter||'')){drawShadow(ctx,w*.77,h*.58,1.18,'#ff5d64',t);drawEye(ctx,w*.78,h*.34,1.05,0)}const title=$s('#story-title-card');if(title)title.innerHTML=`<div class="sup">${escapeStoryText(page.tag||'ФИНАЛ')}</div><h1>${escapeStoryText(page.title||'')}</h1><p>${escapeStoryText(page.text||'')}</p>`;}

  function renderRobertGlimpse(ctx,w,h,t,page){
    const pulse=.5+.5*Math.sin(t*1.4);ctx.fillStyle='#02030a';ctx.fillRect(0,0,w,h);
    // silent visual beat: no paragraph over the image, only tiny caption.
    for(let i=0;i<80;i++){const x=(i*97+(t*22))%w,y=(i*53+Math.sin(t+i)*18)%h;ctx.fillStyle=`rgba(180,210,255,${.10+(i%4)*.035})`;ctx.fillRect(x,y,1.5,1.5);}
    const cx=w*.5,cy=h*.38;const r=92+12*Math.sin(t*2.2);
    const g=ctx.createRadialGradient(cx,cy,0,cx,cy,r*1.8);g.addColorStop(0,'rgba(255,50,85,.22)');g.addColorStop(.35,'rgba(170,70,255,.12)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(cx,cy);ctx.rotate(Math.sin(t*.32)*.02);ctx.strokeStyle=`rgba(255,92,115,${.75+.2*pulse})`;ctx.lineWidth=7;ctx.beginPath();ctx.ellipse(0,0,r*1.15,r*.72,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='rgba(0,0,0,.92)';ctx.beginPath();ctx.ellipse(0,0,r*.88,r*.53,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#f54a62';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,r*.48,r*.24,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle=`rgba(255,245,245,${.75+.2*pulse})`;ctx.beginPath();ctx.arc(0,0,16+3*Math.sin(t*5),0,Math.PI*2);ctx.fill();ctx.restore();
    for(let i=0;i<10;i++){const a=i*Math.PI*2/10+t*.14,rr=170+25*Math.sin(t+i);ctx.strokeStyle=`rgba(${i%2?125:255},${i%2?170:80},${i%2?255:120},.22)`;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*100,cy+Math.sin(a)*64);ctx.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*.58);ctx.stroke();}
    const cta=$s('#story-title-card');if(cta)cta.innerHTML='<div class="sup">ВЗГЛЯД</div><h1>ГЛАЗ РОБЕРТА</h1><p>Он ничего не говорит.</p>';
  }
  let activeStory=null;
  let resizeHandler=null;
  function sceneKind(page){if(!page)return'dialog';if(activeStory?.id==='finale')return'finale';if(page.scene)return page.scene;if(page.kind==='trailer')return'trailer';if(page.kind==='cinematic')return page.chapter==='ПРОЛОГ'?'intro':'cinematic';if(page.kind==='dialog')return'dialog';if(page.kind==='robert-glimpse')return'robert-glimpse';return'cinematic'}
  function updateCaption(){
    if(!activeStory)return;const p=activeStory.beat.pages[activeStory.index];const total=activeStory.beat.pages.length;const card=$s('#story-caption');
    const isDialog=p.kind==='dialog';
    const isTrailer=p.kind==='trailer';
    const isCinematic=!isDialog&&!isTrailer;
    card.className=`story-caption ${isDialog?'dialog-caption':''} ${isCinematic?'cinematic-caption':''}`;
    card.innerHTML=`<span class="story-tag">${escapeStoryText(p.tag||((p.kind||'СЦЕНА').toUpperCase()))}</span><div class="story-kicker">${escapeStoryText(p.chapter||'СЮЖЕТ')}</div>${p.speaker?`<div class="story-speaker">${escapeStoryText(p.speaker)}</div>`:''}<h1 class="story-title">${escapeStoryText(p.title||'')}</h1><div class="story-text" id="story-type-text"></div><div class="story-meta"><span>${isDialog?'ДИАЛОГ':'КАТ-СЦЕНА'}</span><strong class="story-counter">${String(activeStory.index+1).padStart(2,'0')} / ${String(total).padStart(2,'0')}</strong></div>`;
    $s('#story-kicker-top').textContent=p.chapter||'СЮЖЕТ';
    $s('#story-progress').innerHTML=activeStory.beat.pages.map((_,i)=>`<span class="story-dot ${i<activeStory.index?'done':''} ${i===activeStory.index?'active':''}"></span>`).join('');
    $s('#story-next').textContent=activeStory.index===total-1?'Начать':'Продолжить';
    $s('#story-hint').textContent=p.kind==='dialog'?'ENTER / SPACE — продолжить · ESC — пропустить':'КАТ-СЦЕНА · ENTER / SPACE — продолжить';
    $s('#story-overlay').dataset.tone=storyTone(p);
    activeStory.typeTarget=$s('#story-type-text');activeStory.fullText=String(p.text||'');activeStory.typeAt=0;activeStory.clock=0;
    const titleCard=$s('#story-title-card');
    titleCard.style.display=isTrailer?'block':'none';
    if(isTrailer) titleCard.innerHTML=`<div class="sup">${escapeStoryText(p.tag||'ГЛАВА')}</div><h1>${escapeStoryText(p.title||'')}</h1>`;
    card.classList.toggle('obscured',isTrailer);
    const lb=$s('#story-overlay');lb.classList.remove('is-leaving');
  }
  function typewriter(dt){if(!activeStory?.typeTarget)return;activeStory.typeAt=Math.min(activeStory.fullText.length,activeStory.typeAt+dt*(activeStory.fullText.length>150?110:80));activeStory.typeTarget.innerHTML=escapeStoryText(activeStory.fullText.slice(0,Math.floor(activeStory.typeAt)));}
  function drawFrame(ts){
    if(!activeStory){raf=requestAnimationFrame(drawFrame);return}
    const dt=Math.min(.05,(ts-(lastTs||ts))/1000);lastTs=ts;sceneClock+=dt;activeStory.clock+=dt;typewriter(dt);
    const a=ctx2d();if(!a)return;const {ctx,w,h}=a,p=activeStory.beat.pages[activeStory.index],k=sceneKind(p).trim();
    ctx.save();
    const shake=(activeStory.index===0&&activeStory.clock>1.8&&activeStory.clock<3)*Math.max(0,1-Math.abs(2.4-activeStory.clock)); if(shake)ctx.translate((hash(Math.floor(ts/30))*2-1)*10*shake,(hash(Math.floor(ts/26))*2-1)*7*shake);
    if(k==='intro')renderIntro(ctx,w,h,sceneClock);
    else if(k==='trailer')renderTrailer(ctx,w,h,sceneClock,p);
    else if(k==='dialog')renderDialog(ctx,w,h,sceneClock,p);
    else if(k==='finale')renderFinale(ctx,w,h,sceneClock,p);
    else {const wk=worldKey(p);drawWorld(ctx,w,h,wk,sceneClock);const q=(sceneClock%10)/10;drawPortal(ctx,lerp(w*.22,w*.78,q),h*.58,120+25*Math.sin(sceneClock*1.4),wk===14?350:160,sceneClock);drawTraveler(ctx,w*.40+Math.sin(sceneClock*.7)*18,h*.65,1.08,sceneClock);drawShadow(ctx,w*.68+Math.cos(sceneClock*.5)*22,h*.58,1.0,palette(wk)[2],sceneClock);}
    ctx.restore();raf=requestAnimationFrame(drawFrame);
  }
  function closeStory(skipped=false){if(!activeStory)return;const{id,onDone}=activeStory,st=ensureStoryState();st.seen[id]=true;persist();const ov=$s('#story-overlay');ov.classList.add('is-leaving');setTimeout(()=>{ov.classList.remove('show','is-leaving');activeStory=null;onDone?.()},430)}
  function nextStory(){if(!activeStory)return;if(activeStory.typeAt<activeStory.fullText.length){activeStory.typeAt=activeStory.fullText.length;activeStory.typeTarget.innerHTML=escapeStoryText(activeStory.fullText);return}if(activeStory.index>=activeStory.beat.pages.length-1){closeStory(false);return}activeStory.index++;updateCaption()}
  function showStory(id,onDone){const beat=STORY_BEATS[id];if(!beat)return onDone?.();const st=ensureStoryState();if(!st.always&&st.seen[id])return onDone?.();ensureOverlay();activeStory={id,beat,index:0,onDone,clock:0,typeAt:0};const ov=$s('#story-overlay');ov.classList.remove('is-leaving');ov.classList.add('show');updateCaption();if(!raf){lastTs=performance.now();raf=requestAnimationFrame(drawFrame)}}
  function bindStory(){
    document.addEventListener('click',e=>{if(e.target.closest('#story-next'))nextStory();else if(e.target.closest('#story-skip'))closeStory(true)});
    document.addEventListener('keydown',e=>{if(!$s('#story-overlay')?.classList.contains('show'))return;if(e.key==='Escape'){e.preventDefault();closeStory(true)}if(e.key==='Enter'||e.key===' '){e.preventDefault();nextStory()}});
    window.addEventListener('resize',()=>{const c=$s('#story-canvas');if(c){c.width=0;c.height=0}});
  }
  const MID_STORY={
    0:{2:{speaker:'Димасик',title:'Роща помнит',text:'Сошедший, смотри на клетки. Здесь всё ещё чувствуется старая роща — та, которой боровы управляли до того, как она стала частью проекта. Если Король говорит о трюфелях, это не значит, что трюфели — главная его тайна.'},5:{speaker:'Димасик',title:'Первый глаз',text:'Во время одной из атак я видел его. Не лицо. Глаз. Роберт ещё не говорил с нами, но он уже посмотрел. Запомни это: до каждой большой угрозы сначала приходит наблюдение.'},8:{speaker:'Димасик',title:'Телепорт',text:'В карманном телепорте короля есть координаты ФНАСТА. Странно, что маршрут ведёт точно туда, где Питер уже подготовил машины. Будто кто-то заранее оставил нам следующий шаг.'}},
    1:{2:{speaker:'Димасик',title:'Машины помнят?',text:'Питер пытается воскресить семью, но его машины не помнят людей так, как люди помнят людей. Может быть, именно поэтому он так цепляется за новую технологию Хача.'},5:{speaker:'Питер',title:'Цена чуда',text:'Я не злодей в своей голове. Я просто хочу вернуть то, что потерял. Но когда Хач предложил мне боровых в обмен на чудо, я согласился слишком быстро.'},8:{speaker:'Димасик',title:'Перед финалом ФНАСТА',text:'Он оставил телепорт. Значит, даже здесь кто-то рассчитывал, что мы будем двигаться дальше. Вопрос уже не только в том, кто стоит перед нами. Вопрос — кто строит маршрут.'}},
    2:{2:{speaker:'Димасик',title:'Зеркало не врёт',text:'Глеб говорит о наследстве, но здесь слово «наследник» опаснее любого борового. Он получил не только власть, но и чужую веру.'},5:{speaker:'Пыльный Глеб',title:'Чужой ключ',text:'Ты думаешь, я сам выбрал Люцифрауда? Я выбрал его дар. Армия появилась быстрее, чем я успел понять, чем за неё придётся платить.'},8:{speaker:'Глав Главыч',title:'Координаты Мыца',text:'После падения Глеба я открою вам путь. Только не задерживайтесь. Есть существа, которые могут войти в телепорт вместе с вами.'}},
    3:{2:{speaker:'Саэ Итоши',title:'Я меняю поле',text:'Ваша телепортация уже закончилась бы, если бы я этого захотел. Но я изменил маршрут. Мне нужен не пункт назначения. Мне нужен противник.'},5:{speaker:'Димасик',title:'Почему Саэ улыбается',text:'Он не злится. Это хуже. Он наконец нашёл того, кого хотел встретить тысячи лет.'},8:{speaker:'Саэ Итоши',title:'Последний удар',text:'Если я отправлю вас в Мыц после боя, это будет не милость. Это признание. Я просто хочу увидеть, что вы сделаете дальше.'}},
    4:{2:{speaker:'Димасик',title:'Пепел',text:'Мыц нельзя понять по карте. Здесь надо смотреть на то, чего больше нет. Люцифрауд не просто правит этим миром — он является причиной того, почему от него осталась пустота.'},5:{speaker:'Люцифрауд',title:'Я был тенью задолго до тебя',text:'Я существовал благодаря ему. Но если это существо уйдёт, я перестану быть тем, кем стал. Поэтому не называй меня свободным.'},8:{speaker:'Димасик',title:'Перед встречей',text:'Мы почти у него. И если Роберт действительно наблюдает издалека, сегодня он впервые увидит, что Сошедший больше не один.'}},
    5:{2:{speaker:'Димасик',title:'Эхо солнца',text:'Здесь энергия ощущается сильнее. Не как оружие — как память пространства. Возможно, именно поэтому этот мир реагирует на тебя раньше, чем его жители.'},5:{speaker:'Проводник',title:'Разломы',text:'Мы привыкли обходить разломы. Ты проходишь через них. Разница маленькая на вид, но огромная внутри.'},8:{speaker:'Димасик',title:'След остаётся',text:'Куда бы мы ни пришли, кто-то уже знает о Роберте. Но здесь впервые знают и о Манящей энергии.'}},
    6:{2:{speaker:'Димасик',title:'Геометрия',text:'Этот мир держится не на земле. Он держится на форме. Даже ошибка в одном углу может изменить весь путь.'},5:{speaker:'Скуллик',title:'Щит не вечен',text:'Мы строили защиту против боровых. Потом поняли, что защищаться придётся от самого пространства.'},8:{speaker:'Димасик',title:'Кубик',text:'Когда увидишь C-137, не думай только о его силе. Посмотри, что именно он возвращает назад. Там может быть ответ.'}},
    7:{2:{speaker:'Димасик',title:'Музыка стала законом',text:'Слышишь ритм? Здесь он не играет рядом с боем. Он управляет им.'},5:{speaker:'Диско-боец',title:'Рейв',text:'Когда начинается рейв, обычные правила перестают быть единственными. Некоторые боровы становятся другими.'},8:{speaker:'Димасик',title:'После ритма',text:'Музыка стихнет, но её след останется. И дальше нас ждёт тот, кто тоже решил переписать реальность.'}},
    8:{2:{speaker:'Житель кубического мира',title:'Мы помним зелёный мир',text:'До Верити здесь были поля и небо без квадратов. Потом он решил, что несовершенное нужно исправить. Теперь мы даже не знаем, что было его первым исправлением.'},5:{speaker:'Верити',title:'Я должен был быть полезным',text:'Меня создали для Роберта. Он посмотрел и сказал, что я не нужен. Тогда я решил стать нужным всей планете.'},8:{speaker:'Димасик',title:'Ошибка',text:'Верити говорит об исправлении, но каждое его исправление стирает что-то старое. Может быть, именно так исчезают целые миры.'}},
    9:{2:{speaker:'Сотрудник таможни',title:'Никто не проходит',text:'Эта фраза была здесь и до нас. Её повторяли, когда Роберт был ещё заключён.'},5:{speaker:'Димасик',title:'Пакман ОС',text:'Система, созданная для Роберта, теперь бьёт по нам тоже. В этой вселенной старые инструменты редко остаются на одной стороне.'},8:{speaker:'Димасик',title:'Дверь между мирами',text:'Если таможня падёт, пути станут свободнее. Но вместе с нами свободу получит и всё то, что здесь удерживали.'}},
    10:{2:{speaker:'Димасик',title:'Мир без формы',text:'Здесь не осталось привычной географии. Кажется, будто кто-то переписал мир слоями, а потом забыл сохранить оригинал.'},5:{speaker:'Следопыт',title:'Мутации',text:'Мы думали, что боровы меняются сами. Потом нашли следы, которые слишком похожи на эксперимент.'},8:{speaker:'Димасик',title:'Перед драконом',text:'След ведёт дальше — в мир, где старые истории получили новые тела.'}},
    11:{2:{speaker:'Димасик',title:'Дракон видит сверху',text:'Там внизу есть дороги, но дракон не обязан им следовать. Он знает только приказ.'},5:{speaker:'Дракон',title:'Чужая воля',text:'Я помню неба до него. Но теперь небо открывается только тогда, когда он позволяет.'},8:{speaker:'Димасик',title:'К лаборатории',text:'Огонь был приказом. Следующий мир будет задавать вопросы.'}},
    12:{2:{speaker:'Димасик',title:'Имя Дотторе',text:'Он появляется в истории задолго до того, как Сошедший входит в его мир. Дотторе изучал небеса, когда Роберт ещё строил свой план.'},5:{speaker:'Дотторе',title:'Эксперимент',text:'Вы называете это чудом. Я называю это данными. Каждый боровой оставляет после себя больше информации, чем кажется.'},8:{speaker:'Димасик',title:'Разрез',text:'Если он режет не землю, а пространство, значит, его исследования уже перешли границу обычного мира.'}},
    13:{2:{speaker:'Димасик',title:'После катастрофы',text:'Здесь страшно именно потому, что почти ничего не осталось. Только результаты работы тех, кого уже нет.'},5:{speaker:'Научный муравей',title:'Образец',text:'Один образец не важен. Тысяча образцов — уже система. Мы продолжали эксперимент, даже когда лаборатория исчезла.'},8:{speaker:'Димасик',title:'Последняя дверь',text:'За этим миром начинается Реальность Роберта. Но до неё осталось ещё одно: понять, что именно мы собираемся вернуть.'}},
    14:{2:{speaker:'Димасик',title:'Слишком знакомое поле',text:'Здесь всё выглядит как игра, которую мы уже проходили. Только теперь знаем, кто смотрит из-за неё.'},5:{speaker:'Роберт',title:'Я знаю этот мир',text:'Вы называете это приключением. Я называю это системой. И я слишком долго жил внутри неё, чтобы делать вид, будто не знаю правил.'},8:{speaker:'Димасик',title:'Шесть солнц',text:'Теперь всё сходится. Мы не просто дошли до Роберта. Мы дошли до места, где началась подмена неба.'}}
  };
  function makeMidBeat(index){
    const w=Math.floor(index/10), n=(index%10)+1, spec=MID_STORY[w]?.[n];
    if(!spec)return null;
    return {id:`mid_${w}_${n}`,pages:[{kind:'dialog',chapter:`МИР ${w+1} · УРОВЕНЬ ${n}`,speaker:spec.speaker,title:spec.title,text:spec.text},{kind:'cinematic',chapter:'ФРАГМЕНТ',title:'След не исчез',text:'Сцена короткая и необязательная: герой продолжает путь, а камера задерживается на детали мира — символе, портале, следе или месте недавнего события.',tag:'ЛОРНЫЙ ФРАГМЕНТ'}]};
  }
  const storyByFirstLevel={
    10:'fnast_entry',
    20:'zazerkalye_entry',
    30:'bluelock_entry',
    40:'myts_entry',
    50:'world5',
    60:'world6',
    70:'world7',
    80:'world8',
    90:'world9',
    100:'world10',
    110:'world11',
    120:'world12',
    130:'world13',
    140:'world14'
  };
  function beatForLevel(index){return storyByFirstLevel[index]||makeMidBeat(index)}
  function beforeLevel(index,deck,launch){
    const beat=beatForLevel(index);
    if(!beat)return launch?.();
    showStory(beat,()=>launch?.());
  }
  function beforeResult(index,res,finish){
    // index 39 = Блю Лок, уровень 10: победа над Саэ.
    if(res?.win&&index===39){showStory('bluelock_after',()=>finish?.());return}
    // index 49 = Мыц, уровень 10: Люцифрауд падает, появляется глаз Роберта.
    if(res?.win&&index===49){showStory('myts_after',()=>finish?.());return}
    // index 149 = финал: победа над Робертом.
    if(res?.win&&index===149){showStory('finale',()=>finish?.());return}
    finish?.();
  }
  function injectSettingsToggle(){const el=$s('#screen-settings');if(!el||el.dataset.storySetting==='1')return;const box=el.querySelector('.settings-grid>div');if(!box)return;const st=ensureStoryState();const row=document.createElement('div');row.className='row story-setting-row';row.innerHTML=`<span>Сюжет всегда при входе</span><input id="story-always" type="checkbox" ${st.always?'checked':''}>`;box.appendChild(row);const hint=document.createElement('p');hint.className='muted';hint.textContent='Включи, чтобы сюжетные сцены показывались при каждом входе.';box.appendChild(hint);row.querySelector('input').onchange=e=>{st.always=e.target.checked;persist()};el.dataset.storySetting='1'}
  function boot(){bindStory();const wait=()=>{try{if(!GAME()?.DATA)return setTimeout(wait,100);ensureStoryState();const st=ensureStoryState();if(!st.always&&!st.seen.intro)setTimeout(()=>showStory('intro'),350)}catch(e){console.error('Story boot error',e)}};wait();document.addEventListener('click',()=>setTimeout(injectSettingsToggle,0))}
  window.RPBStory={beats:STORY_BEATS,show:id=>showStory(id),beforeLevel,beforeResult,progress:()=>ensureStoryState()};boot();
})();
