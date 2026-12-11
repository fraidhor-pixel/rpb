const KEY = 'rpb_td_save_v10_1';
const LEGACY_KEYS = ['rpb_td_save_v10_2','rpb_td_save_v10_3','rpb_td_save_v10_4','rpb_td_save_v10_5','rpb_td_save_v10_6','rpb_td_save_v10_7','rpb_td_save_v10','rpb_td_save_v6','rpb_td_save_v5','rpb_td_save'];
const IDS = [
  'dimasik','kirieshka','freidhor','kovsh','sol','hammer','skullik','dich','misha','lev','esp32','syrnik','denis','daniil','catgrush',
  'yarik','vietnam','megakopilka','glavglav','samsa','letopis','trikmobile','kirpich','glovefreid','zavod','ice_lulya','prostrel','saharoza','smololaz','griboed','michaelkaiser','brotacho','snedzhik','kolobot','kuronaranz','hologram','igorround',
  'zhimasik','sukhar','hellhammer','freidjor','skubzik','mne_normal','shkurka','hiyoriyo','solyanovo','flauery','marmeladny','gaster_green','tivi_man','mitya_genshing','vozduhan_1000','true_descended'
];
const todayKey = () => {const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const nextHour = () => Date.now()+3600000;
const defaultPlantLevels = () => Object.fromEntries(IDS.map(id => [id, 1]));
const defaultSeedCards = () => Object.fromEntries(IDS.map(id => [id, id === 'dimasik' || id === 'kovsh' ? 6 : 0]));
const dailyTemplates = [
  {id:'win_one', title:'Первый урожай', desc:'Победи 1 сюжетный уровень.', type:'levels', goal:1, reward:{coins:100, chest:1}},
  {id:'boar_bouncer', title:'Боровы, на выход!', desc:'Уничтожь 22 боровых.', type:'kills', goal:22, reward:{coins:150}},
  {id:'power_trip', title:'Сила монет', desc:'Используй 2 мгновенные способности.', type:'powers', goal:2, reward:{coins:90, chest:1}}
];
const skinCatalog = [
  {
    "id": "dimasik_fiery",
    "charId": "dimasik",
    "name": "Огненный Димасик",
    "price": 120,
    "filter": "hue-rotate(-25deg) saturate(1.55) brightness(1.05)",
    "vfx": {
      "aura": "fire",
      "projectile": "ember",
      "colors": [
        "#ff6b27",
        "#ffd08a"
      ],
      "symbol": "🔥"
    }
  },
  {
    "id": "freidhor_neon",
    "charId": "freidhor",
    "name": "Неоновый Фрейдхор",
    "price": 150,
    "filter": "hue-rotate(75deg) saturate(1.9) brightness(1.12)",
    "vfx": {
      "aura": "neon",
      "projectile": "neon",
      "colors": [
        "#35ffff",
        "#9a7cff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "hammer_gold",
    "charId": "hammer",
    "name": "Золотой Молоток",
    "price": 160,
    "filter": "sepia(1) saturate(2.7) hue-rotate(345deg) brightness(1.18)",
    "vfx": {
      "aura": "gold",
      "projectile": "gold",
      "colors": [
        "#ffd43b",
        "#fff6a6"
      ],
      "symbol": "★"
    }
  },
  {
    "id": "kirieshka_ice",
    "charId": "kirieshka",
    "name": "Ледяная Кириешка",
    "price": 110,
    "filter": "hue-rotate(155deg) saturate(1.5) brightness(1.12)",
    "vfx": {
      "aura": "ice",
      "projectile": "ice",
      "colors": [
        "#7de8ff",
        "#e7fbff"
      ],
      "symbol": "❄"
    }
  },
  {
    "id": "dich_lemon",
    "charId": "dich",
    "name": "Лимонный Дич",
    "price": 130,
    "filter": "hue-rotate(28deg) saturate(1.35) brightness(1.05)",
    "vfx": {
      "aura": "coin",
      "projectile": "coin",
      "colors": [
        "#dfff47",
        "#fff4a0"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "sol_sea",
    "charId": "sol",
    "name": "Морская Соль",
    "price": 100,
    "filter": "hue-rotate(155deg) saturate(1.35) brightness(1.06)",
    "vfx": {
      "aura": "water",
      "projectile": "water",
      "colors": [
        "#39c8ff",
        "#b4f2ff"
      ],
      "symbol": "≈"
    }
  },
  {
    "id": "kovsh_rain",
    "charId": "kovsh",
    "name": "Дождливый Ковш",
    "price": 90,
    "filter": "hue-rotate(185deg) saturate(1.4) brightness(1.04)",
    "vfx": {
      "aura": "rain",
      "projectile": "rain",
      "colors": [
        "#74c9ff",
        "#e7f7ff"
      ],
      "symbol": "•"
    }
  },
  {
    "id": "dimasik_ice",
    "charId": "dimasik",
    "name": "Ледяной Димасик",
    "price": 130,
    "filter": "hue-rotate(165deg) saturate(1.35) brightness(1.10)",
    "vfx": {
      "aura": "ice",
      "projectile": "ice",
      "colors": [
        "#8be7ff",
        "#effcff"
      ],
      "symbol": "❄"
    }
  },
  {
    "id": "dimasik_neon",
    "charId": "dimasik",
    "name": "Неон-кикер Димасик",
    "price": 145,
    "filter": "hue-rotate(92deg) saturate(1.8) brightness(1.12)",
    "vfx": {
      "aura": "neon",
      "projectile": "neon",
      "colors": [
        "#55f6ff",
        "#b27cff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "dimasik_gold",
    "charId": "dimasik",
    "name": "Золотой Димасик",
    "price": 170,
    "filter": "sepia(1) saturate(2.25) hue-rotate(355deg) brightness(1.15)",
    "vfx": {
      "aura": "gold",
      "projectile": "gold",
      "colors": [
        "#ffd447",
        "#fff3a3"
      ],
      "symbol": "★"
    }
  },
  {
    "id": "kirieshka_fire",
    "charId": "kirieshka",
    "name": "Огненная Кириешка",
    "price": 125,
    "filter": "hue-rotate(-28deg) saturate(1.65) brightness(1.06)",
    "vfx": {
      "aura": "fire",
      "projectile": "fire",
      "colors": [
        "#ff6438",
        "#ffd07a"
      ],
      "symbol": "🔥"
    }
  },
  {
    "id": "kirieshka_shadow",
    "charId": "kirieshka",
    "name": "Теневая Кириешка",
    "price": 135,
    "filter": "grayscale(.55) contrast(1.45) brightness(.82)",
    "vfx": {
      "aura": "shadow",
      "projectile": "shadow",
      "colors": [
        "#b8c2d6",
        "#6d7894"
      ],
      "symbol": "◆"
    }
  },
  {
    "id": "kirieshka_toxic",
    "charId": "kirieshka",
    "name": "Токсичная Кириешка",
    "price": 140,
    "filter": "hue-rotate(78deg) saturate(1.8) brightness(1.02)",
    "vfx": {
      "aura": "toxic",
      "projectile": "toxic",
      "colors": [
        "#9dff39",
        "#d9ff8a"
      ],
      "symbol": "☣"
    }
  },
  {
    "id": "freidhor_plasma",
    "charId": "freidhor",
    "name": "Плазменный Фрейдхор",
    "price": 175,
    "filter": "hue-rotate(35deg) saturate(2.1) brightness(1.13)",
    "vfx": {
      "aura": "plasma",
      "projectile": "plasma",
      "colors": [
        "#ff72ff",
        "#7af7ff"
      ],
      "symbol": "⚡"
    }
  },
  {
    "id": "freidhor_storm",
    "charId": "freidhor",
    "name": "Штормовой Фрейдхор",
    "price": 165,
    "filter": "hue-rotate(205deg) saturate(1.7) brightness(1.1)",
    "vfx": {
      "aura": "storm",
      "projectile": "storm",
      "colors": [
        "#7ab7ff",
        "#e9f6ff"
      ],
      "symbol": "ϟ"
    }
  },
  {
    "id": "freidhor_red",
    "charId": "freidhor",
    "name": "Алый Фрейдхор",
    "price": 155,
    "filter": "hue-rotate(-115deg) saturate(1.65) brightness(1.07)",
    "vfx": {
      "aura": "red",
      "projectile": "red",
      "colors": [
        "#ff405d",
        "#ffb070"
      ],
      "symbol": "♦"
    }
  },
  {
    "id": "kovsh_copper",
    "charId": "kovsh",
    "name": "Медный Ковш",
    "price": 105,
    "filter": "sepia(1) saturate(1.8) hue-rotate(330deg) brightness(1.02)",
    "vfx": {
      "aura": "copper",
      "projectile": "copper",
      "colors": [
        "#ef9b61",
        "#ffd6a7"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "kovsh_midnight",
    "charId": "kovsh",
    "name": "Полуночный Ковш",
    "price": 115,
    "filter": "grayscale(.45) hue-rotate(165deg) saturate(1.55) brightness(.86)",
    "vfx": {
      "aura": "moon",
      "projectile": "moon",
      "colors": [
        "#7080ff",
        "#c8d2ff"
      ],
      "symbol": "☾"
    }
  },
  {
    "id": "kovsh_cherry",
    "charId": "kovsh",
    "name": "Вишнёвый Ковш",
    "price": 115,
    "filter": "hue-rotate(-42deg) saturate(1.55) brightness(1.04)",
    "vfx": {
      "aura": "cherry",
      "projectile": "cherry",
      "colors": [
        "#ff5576",
        "#ffc0cd"
      ],
      "symbol": "✿"
    }
  },
  {
    "id": "sol_lava",
    "charId": "sol",
    "name": "Лавовая Соль",
    "price": 120,
    "filter": "hue-rotate(-18deg) saturate(1.85) brightness(1.03)",
    "vfx": {
      "aura": "lava",
      "projectile": "lava",
      "colors": [
        "#ff5d32",
        "#ffd16e"
      ],
      "symbol": "♨"
    }
  },
  {
    "id": "sol_mint",
    "charId": "sol",
    "name": "Мятная Соль",
    "price": 110,
    "filter": "hue-rotate(118deg) saturate(1.35) brightness(1.08)",
    "vfx": {
      "aura": "mint",
      "projectile": "mint",
      "colors": [
        "#61ffd2",
        "#d8fff3"
      ],
      "symbol": "≈"
    }
  },
  {
    "id": "sol_violet",
    "charId": "sol",
    "name": "Фиолетовая Соль",
    "price": 115,
    "filter": "hue-rotate(235deg) saturate(1.65) brightness(1.08)",
    "vfx": {
      "aura": "violet",
      "projectile": "violet",
      "colors": [
        "#b36bff",
        "#f0d8ff"
      ],
      "symbol": "✧"
    }
  },
  {
    "id": "hammer_obsidian",
    "charId": "hammer",
    "name": "Обсидиановый Молоток",
    "price": 180,
    "filter": "grayscale(.35) contrast(1.55) brightness(.82)",
    "vfx": {
      "aura": "obsidian",
      "projectile": "obsidian",
      "colors": [
        "#8f9bad",
        "#d8dee9"
      ],
      "symbol": "⬟"
    }
  },
  {
    "id": "hammer_rainbow",
    "charId": "hammer",
    "name": "Радужный Молоток",
    "price": 175,
    "filter": "hue-rotate(125deg) saturate(1.8) brightness(1.12)",
    "vfx": {
      "aura": "rainbow",
      "projectile": "rainbow",
      "colors": [
        "#ff6cf5",
        "#70efff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "hammer_chrome",
    "charId": "hammer",
    "name": "Хромированный Молоток",
    "price": 175,
    "filter": "grayscale(.8) contrast(1.35) brightness(1.2)",
    "vfx": {
      "aura": "chrome",
      "projectile": "chrome",
      "colors": [
        "#d8e0eb",
        "#ffffff"
      ],
      "symbol": "✧"
    }
  },
  {
    "id": "skullik_military",
    "charId": "skullik",
    "name": "Военный Скуллик",
    "price": 145,
    "filter": "sepia(.35) hue-rotate(42deg) saturate(1.4) brightness(.95)",
    "vfx": {
      "aura": "military",
      "projectile": "military",
      "colors": [
        "#9fc36d",
        "#ecf3b3"
      ],
      "symbol": "✚"
    }
  },
  {
    "id": "skullik_amethyst",
    "charId": "skullik",
    "name": "Аметистовый Скуллик",
    "price": 155,
    "filter": "hue-rotate(245deg) saturate(1.55) brightness(1.05)",
    "vfx": {
      "aura": "amethyst",
      "projectile": "amethyst",
      "colors": [
        "#b58cff",
        "#ead9ff"
      ],
      "symbol": "◆"
    }
  },
  {
    "id": "skullik_moss",
    "charId": "skullik",
    "name": "Мшистый Скуллик",
    "price": 135,
    "filter": "hue-rotate(70deg) saturate(1.2) brightness(.96)",
    "vfx": {
      "aura": "moss",
      "projectile": "moss",
      "colors": [
        "#7fd06e",
        "#d2f7a4"
      ],
      "symbol": "❖"
    }
  },
  {
    "id": "dich_bronze",
    "charId": "dich",
    "name": "Бронзовый Дич",
    "price": 135,
    "filter": "sepia(1) saturate(2.1) hue-rotate(350deg) brightness(1.08)",
    "vfx": {
      "aura": "bronze",
      "projectile": "bronze",
      "colors": [
        "#e29b51",
        "#ffe0a5"
      ],
      "symbol": "₽"
    }
  },
  {
    "id": "dich_sapphire",
    "charId": "dich",
    "name": "Сапфировый Дич",
    "price": 145,
    "filter": "hue-rotate(175deg) saturate(1.65) brightness(1.08)",
    "vfx": {
      "aura": "sapphire",
      "projectile": "sapphire",
      "colors": [
        "#5cb8ff",
        "#d8f1ff"
      ],
      "symbol": "◆"
    }
  },
  {
    "id": "dich_rose",
    "charId": "dich",
    "name": "Розовый Дич",
    "price": 140,
    "filter": "hue-rotate(305deg) saturate(1.55) brightness(1.06)",
    "vfx": {
      "aura": "rose",
      "projectile": "rose",
      "colors": [
        "#ff79c8",
        "#ffd3ef"
      ],
      "symbol": "✿"
    }
  },
  {
    "id": "misha_autumn",
    "charId": "misha",
    "name": "Осенний Миша",
    "price": 115,
    "filter": "sepia(.45) hue-rotate(330deg) saturate(1.55) brightness(1.02)",
    "vfx": {
      "aura": "autumn",
      "projectile": "autumn",
      "colors": [
        "#ff8c47",
        "#ffe0a8"
      ],
      "symbol": "🍂"
    }
  },
  {
    "id": "misha_venom",
    "charId": "misha",
    "name": "Ядовитый Миша",
    "price": 125,
    "filter": "hue-rotate(70deg) saturate(1.9) brightness(.98)",
    "vfx": {
      "aura": "venom",
      "projectile": "venom",
      "colors": [
        "#a8ff3e",
        "#eaffb0"
      ],
      "symbol": "☠"
    }
  },
  {
    "id": "misha_crystal",
    "charId": "misha",
    "name": "Кристальный Миша",
    "price": 135,
    "filter": "hue-rotate(150deg) saturate(1.25) brightness(1.17)",
    "vfx": {
      "aura": "crystal",
      "projectile": "crystal",
      "colors": [
        "#80efff",
        "#ffffff"
      ],
      "symbol": "◇"
    }
  },
  {
    "id": "lev_solar",
    "charId": "lev",
    "name": "Солнечный Лев",
    "price": 150,
    "filter": "sepia(.8) saturate(2.0) hue-rotate(8deg) brightness(1.12)",
    "vfx": {
      "aura": "solar",
      "projectile": "solar",
      "colors": [
        "#ffb52e",
        "#fff2ad"
      ],
      "symbol": "☀"
    }
  },
  {
    "id": "lev_void",
    "charId": "lev",
    "name": "Пустотный Лев",
    "price": 165,
    "filter": "grayscale(.4) contrast(1.35) brightness(.78) hue-rotate(220deg)",
    "vfx": {
      "aura": "void",
      "projectile": "void",
      "colors": [
        "#8a70ff",
        "#d8cfff"
      ],
      "symbol": "◉"
    }
  },
  {
    "id": "lev_aqua",
    "charId": "lev",
    "name": "Аква-Лев",
    "price": 155,
    "filter": "hue-rotate(170deg) saturate(1.5) brightness(1.08)",
    "vfx": {
      "aura": "aqua",
      "projectile": "aqua",
      "colors": [
        "#42e6ff",
        "#c4f8ff"
      ],
      "symbol": "◌"
    }
  },
  {
    "id": "esp32_cyber",
    "charId": "esp32",
    "name": "Кибер ESP32",
    "price": 150,
    "filter": "hue-rotate(95deg) saturate(1.9) brightness(1.08)",
    "vfx": {
      "aura": "cyber",
      "projectile": "cyber",
      "colors": [
        "#69ff9a",
        "#c9ffd8"
      ],
      "symbol": "▣"
    }
  },
  {
    "id": "esp32_hazard",
    "charId": "esp32",
    "name": "Опасный ESP32",
    "price": 145,
    "filter": "sepia(.55) saturate(2.0) hue-rotate(5deg) brightness(1.03)",
    "vfx": {
      "aura": "hazard",
      "projectile": "hazard",
      "colors": [
        "#ffba28",
        "#fff08b"
      ],
      "symbol": "!"
    }
  },
  {
    "id": "esp32_winter",
    "charId": "esp32",
    "name": "Зимний ESP32",
    "price": 145,
    "filter": "hue-rotate(165deg) saturate(1.25) brightness(1.13)",
    "vfx": {
      "aura": "winter",
      "projectile": "winter",
      "colors": [
        "#9eeaff",
        "#f6fdff"
      ],
      "symbol": "❄"
    }
  },
  {
    "id": "syrnik_cheddar",
    "charId": "syrnik",
    "name": "Чеддер-Сырник",
    "price": 140,
    "filter": "sepia(.65) saturate(1.65) hue-rotate(345deg) brightness(1.06)",
    "vfx": {
      "aura": "cheddar",
      "projectile": "cheddar",
      "colors": [
        "#ffbf4d",
        "#fff0a7"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "syrnik_cyan",
    "charId": "syrnik",
    "name": "Циановый Сырник",
    "price": 150,
    "filter": "hue-rotate(130deg) saturate(1.75) brightness(1.1)",
    "vfx": {
      "aura": "cyan",
      "projectile": "cyan",
      "colors": [
        "#34ffff",
        "#c2ffff"
      ],
      "symbol": "⚡"
    }
  },
  {
    "id": "syrnik_dark",
    "charId": "syrnik",
    "name": "Тёмный Сырник",
    "price": 145,
    "filter": "grayscale(.62) contrast(1.3) brightness(.8)",
    "vfx": {
      "aura": "darkcheese",
      "projectile": "darkcheese",
      "colors": [
        "#8e8f9b",
        "#d5d5dd"
      ],
      "symbol": "◇"
    }
  },
  {
    "id": "denis_ghost",
    "charId": "denis",
    "name": "Призрачный Денис",
    "price": 105,
    "filter": "grayscale(.75) brightness(1.18) contrast(.95)",
    "vfx": {
      "aura": "ghost",
      "projectile": "ghost",
      "colors": [
        "#bce1ff",
        "#ffffff"
      ],
      "symbol": "◌"
    }
  },
  {
    "id": "denis_ninja",
    "charId": "denis",
    "name": "Ниндзя Денис",
    "price": 110,
    "filter": "grayscale(.55) contrast(1.5) brightness(.72)",
    "vfx": {
      "aura": "ninja",
      "projectile": "ninja",
      "colors": [
        "#98a5ff",
        "#d8dcff"
      ],
      "symbol": "◆"
    }
  },
  {
    "id": "denis_desert",
    "charId": "denis",
    "name": "Пустынный Денис",
    "price": 105,
    "filter": "sepia(.55) saturate(1.45) hue-rotate(12deg) brightness(1.02)",
    "vfx": {
      "aura": "desert",
      "projectile": "desert",
      "colors": [
        "#d8a75a",
        "#ffe0a1"
      ],
      "symbol": "~"
    }
  },
  {
    "id": "daniil_sunset",
    "charId": "daniil",
    "name": "Закатный Даниил",
    "price": 135,
    "filter": "sepia(.45) saturate(1.7) hue-rotate(-12deg) brightness(1.08)",
    "vfx": {
      "aura": "sunset",
      "projectile": "sunset",
      "colors": [
        "#ff6e45",
        "#ffd17a"
      ],
      "symbol": "☀"
    }
  },
  {
    "id": "daniil_forest",
    "charId": "daniil",
    "name": "Лесной Даниил",
    "price": 130,
    "filter": "hue-rotate(45deg) saturate(1.25) brightness(.98)",
    "vfx": {
      "aura": "forest",
      "projectile": "forest",
      "colors": [
        "#75e67f",
        "#d7ffba"
      ],
      "symbol": "✤"
    }
  },
  {
    "id": "daniil_mono",
    "charId": "daniil",
    "name": "Монохромный Даниил",
    "price": 125,
    "filter": "grayscale(1) contrast(1.22) brightness(1.05)",
    "vfx": {
      "aura": "mono",
      "projectile": "mono",
      "colors": [
        "#cfd4dc",
        "#ffffff"
      ],
      "symbol": "◈"
    }
  },
  {
    "id": "catgrush_royal",
    "charId": "catgrush",
    "name": "Королевский Кот Груш",
    "price": 190,
    "filter": "sepia(.35) saturate(1.6) hue-rotate(295deg) brightness(1.1)",
    "vfx": {
      "aura": "royal",
      "projectile": "royal",
      "colors": [
        "#c46cff",
        "#ffe0ff"
      ],
      "symbol": "♛"
    }
  },
  {
    "id": "catgrush_toxic",
    "charId": "catgrush",
    "name": "Токсичный Кот Груш",
    "price": 195,
    "filter": "hue-rotate(70deg) saturate(2.0) brightness(1.0)",
    "vfx": {
      "aura": "toxicvoid",
      "projectile": "toxicvoid",
      "colors": [
        "#91ff35",
        "#e2ff9e"
      ],
      "symbol": "☣"
    }
  },
  {
    "id": "catgrush_cosmic",
    "charId": "catgrush",
    "name": "Космический Кот Груш",
    "price": 210,
    "filter": "hue-rotate(210deg) saturate(1.9) brightness(1.12)",
    "vfx": {
      "aura": "cosmic",
      "projectile": "cosmic",
      "colors": [
        "#6aa9ff",
        "#ff8bfa"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "yarik_neon_1",
    "charId": "yarik",
    "name": "Неоновый Ярик",
    "price": 95,
    "filter": "hue-rotate(92deg) saturate(1.9) brightness(1.13)",
    "vfx": {
      "aura": "neon",
      "projectile": "neon",
      "colors": [
        "#55f6ff",
        "#b27cff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "yarik_crystal_2",
    "charId": "yarik",
    "name": "Кристальный Ярик",
    "price": 108,
    "filter": "hue-rotate(150deg) saturate(1.35) brightness(1.18)",
    "vfx": {
      "aura": "crystal",
      "projectile": "ice",
      "colors": [
        "#7feaff",
        "#ffffff"
      ],
      "symbol": "◇"
    }
  },
  {
    "id": "vietnam_fire_1",
    "charId": "vietnam",
    "name": "Пылающий Вьетнам",
    "price": 112,
    "filter": "hue-rotate(-24deg) saturate(1.75) brightness(1.07)",
    "vfx": {
      "aura": "fire",
      "projectile": "fire",
      "colors": [
        "#ff6738",
        "#ffd27a"
      ],
      "symbol": "🔥"
    }
  },
  {
    "id": "vietnam_shadow_2",
    "charId": "vietnam",
    "name": "Теневой Вьетнам",
    "price": 125,
    "filter": "grayscale(.62) contrast(1.42) brightness(.78)",
    "vfx": {
      "aura": "shadow",
      "projectile": "shadow",
      "colors": [
        "#aab4c9",
        "#66728d"
      ],
      "symbol": "◆"
    }
  },
  {
    "id": "megakopilka_toxic_1",
    "charId": "megakopilka",
    "name": "Токсичный Мега копилка",
    "price": 129,
    "filter": "hue-rotate(78deg) saturate(1.9) brightness(1.02)",
    "vfx": {
      "aura": "toxic",
      "projectile": "toxic",
      "colors": [
        "#9dff39",
        "#e0ff96"
      ],
      "symbol": "☣"
    }
  },
  {
    "id": "megakopilka_gold_2",
    "charId": "megakopilka",
    "name": "Золотой Мега копилка",
    "price": 142,
    "filter": "sepia(1) saturate(2.5) hue-rotate(352deg) brightness(1.15)",
    "vfx": {
      "aura": "gold",
      "projectile": "gold",
      "colors": [
        "#ffd447",
        "#fff2a3"
      ],
      "symbol": "★"
    }
  },
  {
    "id": "glavglav_cosmic_1",
    "charId": "glavglav",
    "name": "Космический Глав Главыч",
    "price": 146,
    "filter": "hue-rotate(210deg) saturate(2.0) brightness(1.12)",
    "vfx": {
      "aura": "cosmic",
      "projectile": "cosmic",
      "colors": [
        "#6aa9ff",
        "#ff8bfa"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "glavglav_storm_2",
    "charId": "glavglav",
    "name": "Штормовой Глав Главыч",
    "price": 159,
    "filter": "hue-rotate(205deg) saturate(1.75) brightness(1.10)",
    "vfx": {
      "aura": "storm",
      "projectile": "storm",
      "colors": [
        "#75b9ff",
        "#eef7ff"
      ],
      "symbol": "ϟ"
    }
  },
  {
    "id": "samsa_mint_1",
    "charId": "samsa",
    "name": "Мятный Самса",
    "price": 163,
    "filter": "hue-rotate(118deg) saturate(1.45) brightness(1.09)",
    "vfx": {
      "aura": "mint",
      "projectile": "mint",
      "colors": [
        "#61ffd2",
        "#d8fff3"
      ],
      "symbol": "≈"
    }
  },
  {
    "id": "samsa_sunset_2",
    "charId": "samsa",
    "name": "Закатный Самса",
    "price": 176,
    "filter": "sepia(.42) saturate(1.75) hue-rotate(-14deg) brightness(1.08)",
    "vfx": {
      "aura": "sunset",
      "projectile": "sunset",
      "colors": [
        "#ff6e45",
        "#ffd17a"
      ],
      "symbol": "☀"
    }
  },
  {
    "id": "letopis_void_1",
    "charId": "letopis",
    "name": "Пустотный Летопись",
    "price": 180,
    "filter": "grayscale(.38) contrast(1.38) brightness(.78) hue-rotate(220deg)",
    "vfx": {
      "aura": "void",
      "projectile": "void",
      "colors": [
        "#8b71ff",
        "#d9d0ff"
      ],
      "symbol": "◉"
    }
  },
  {
    "id": "letopis_rainbow_2",
    "charId": "letopis",
    "name": "Радужный Летопись",
    "price": 107,
    "filter": "hue-rotate(125deg) saturate(1.95) brightness(1.13)",
    "vfx": {
      "aura": "rainbow",
      "projectile": "rainbow",
      "colors": [
        "#ff6cf5",
        "#70efff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "trikmobile_neon_1",
    "charId": "trikmobile",
    "name": "Неоновый ТРИК мобиль",
    "price": 111,
    "filter": "hue-rotate(92deg) saturate(1.9) brightness(1.13)",
    "vfx": {
      "aura": "neon",
      "projectile": "neon",
      "colors": [
        "#55f6ff",
        "#b27cff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "trikmobile_crystal_2",
    "charId": "trikmobile",
    "name": "Кристальный ТРИК мобиль",
    "price": 124,
    "filter": "hue-rotate(150deg) saturate(1.35) brightness(1.18)",
    "vfx": {
      "aura": "crystal",
      "projectile": "ice",
      "colors": [
        "#7feaff",
        "#ffffff"
      ],
      "symbol": "◇"
    }
  },
  {
    "id": "kirpich_fire_1",
    "charId": "kirpich",
    "name": "Пылающий Кирпич",
    "price": 128,
    "filter": "hue-rotate(-24deg) saturate(1.75) brightness(1.07)",
    "vfx": {
      "aura": "fire",
      "projectile": "fire",
      "colors": [
        "#ff6738",
        "#ffd27a"
      ],
      "symbol": "🔥"
    }
  },
  {
    "id": "kirpich_shadow_2",
    "charId": "kirpich",
    "name": "Теневой Кирпич",
    "price": 141,
    "filter": "grayscale(.62) contrast(1.42) brightness(.78)",
    "vfx": {
      "aura": "shadow",
      "projectile": "shadow",
      "colors": [
        "#aab4c9",
        "#66728d"
      ],
      "symbol": "◆"
    }
  },
  {
    "id": "glovefreid_toxic_1",
    "charId": "glovefreid",
    "name": "Токсичный Перчатка Фрейдхора",
    "price": 145,
    "filter": "hue-rotate(78deg) saturate(1.9) brightness(1.02)",
    "vfx": {
      "aura": "toxic",
      "projectile": "toxic",
      "colors": [
        "#9dff39",
        "#e0ff96"
      ],
      "symbol": "☣"
    }
  },
  {
    "id": "glovefreid_gold_2",
    "charId": "glovefreid",
    "name": "Золотой Перчатка Фрейдхора",
    "price": 158,
    "filter": "sepia(1) saturate(2.5) hue-rotate(352deg) brightness(1.15)",
    "vfx": {
      "aura": "gold",
      "projectile": "gold",
      "colors": [
        "#ffd447",
        "#fff2a3"
      ],
      "symbol": "★"
    }
  },
  {
    "id": "zavod_cosmic_1",
    "charId": "zavod",
    "name": "Космический Завод",
    "price": 162,
    "filter": "hue-rotate(210deg) saturate(2.0) brightness(1.12)",
    "vfx": {
      "aura": "cosmic",
      "projectile": "cosmic",
      "colors": [
        "#6aa9ff",
        "#ff8bfa"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "zavod_storm_2",
    "charId": "zavod",
    "name": "Штормовой Завод",
    "price": 175,
    "filter": "hue-rotate(205deg) saturate(1.75) brightness(1.10)",
    "vfx": {
      "aura": "storm",
      "projectile": "storm",
      "colors": [
        "#75b9ff",
        "#eef7ff"
      ],
      "symbol": "ϟ"
    }
  },
  {
    "id": "ice_lulya_mint_1",
    "charId": "ice_lulya",
    "name": "Мятный Ледяной Луля",
    "price": 179,
    "filter": "hue-rotate(118deg) saturate(1.45) brightness(1.09)",
    "vfx": {
      "aura": "mint",
      "projectile": "mint",
      "colors": [
        "#61ffd2",
        "#d8fff3"
      ],
      "symbol": "≈"
    }
  },
  {
    "id": "ice_lulya_sunset_2",
    "charId": "ice_lulya",
    "name": "Закатный Ледяной Луля",
    "price": 106,
    "filter": "sepia(.42) saturate(1.75) hue-rotate(-14deg) brightness(1.08)",
    "vfx": {
      "aura": "sunset",
      "projectile": "sunset",
      "colors": [
        "#ff6e45",
        "#ffd17a"
      ],
      "symbol": "☀"
    }
  },
  {
    "id": "prostrel_void_1",
    "charId": "prostrel",
    "name": "Пустотный Прострелыч",
    "price": 110,
    "filter": "grayscale(.38) contrast(1.38) brightness(.78) hue-rotate(220deg)",
    "vfx": {
      "aura": "void",
      "projectile": "void",
      "colors": [
        "#8b71ff",
        "#d9d0ff"
      ],
      "symbol": "◉"
    }
  },
  {
    "id": "prostrel_rainbow_2",
    "charId": "prostrel",
    "name": "Радужный Прострелыч",
    "price": 123,
    "filter": "hue-rotate(125deg) saturate(1.95) brightness(1.13)",
    "vfx": {
      "aura": "rainbow",
      "projectile": "rainbow",
      "colors": [
        "#ff6cf5",
        "#70efff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "saharoza_neon_1",
    "charId": "saharoza",
    "name": "Неоновый Сахароза",
    "price": 127,
    "filter": "hue-rotate(92deg) saturate(1.9) brightness(1.13)",
    "vfx": {
      "aura": "neon",
      "projectile": "neon",
      "colors": [
        "#55f6ff",
        "#b27cff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "saharoza_crystal_2",
    "charId": "saharoza",
    "name": "Кристальный Сахароза",
    "price": 140,
    "filter": "hue-rotate(150deg) saturate(1.35) brightness(1.18)",
    "vfx": {
      "aura": "crystal",
      "projectile": "ice",
      "colors": [
        "#7feaff",
        "#ffffff"
      ],
      "symbol": "◇"
    }
  },
  {
    "id": "smololaz_fire_1",
    "charId": "smololaz",
    "name": "Пылающий Смололаз",
    "price": 144,
    "filter": "hue-rotate(-24deg) saturate(1.75) brightness(1.07)",
    "vfx": {
      "aura": "fire",
      "projectile": "fire",
      "colors": [
        "#ff6738",
        "#ffd27a"
      ],
      "symbol": "🔥"
    }
  },
  {
    "id": "smololaz_shadow_2",
    "charId": "smololaz",
    "name": "Теневой Смололаз",
    "price": 157,
    "filter": "grayscale(.62) contrast(1.42) brightness(.78)",
    "vfx": {
      "aura": "shadow",
      "projectile": "shadow",
      "colors": [
        "#aab4c9",
        "#66728d"
      ],
      "symbol": "◆"
    }
  },
  {
    "id": "griboed_toxic_1",
    "charId": "griboed",
    "name": "Токсичный Грибоед обыкновенный",
    "price": 161,
    "filter": "hue-rotate(78deg) saturate(1.9) brightness(1.02)",
    "vfx": {
      "aura": "toxic",
      "projectile": "toxic",
      "colors": [
        "#9dff39",
        "#e0ff96"
      ],
      "symbol": "☣"
    }
  },
  {
    "id": "griboed_gold_2",
    "charId": "griboed",
    "name": "Золотой Грибоед обыкновенный",
    "price": 174,
    "filter": "sepia(1) saturate(2.5) hue-rotate(352deg) brightness(1.15)",
    "vfx": {
      "aura": "gold",
      "projectile": "gold",
      "colors": [
        "#ffd447",
        "#fff2a3"
      ],
      "symbol": "★"
    }
  },
  {
    "id": "michaelkaiser_cosmic_1",
    "charId": "michaelkaiser",
    "name": "Космический Михаэль Кайзер",
    "price": 178,
    "filter": "hue-rotate(210deg) saturate(2.0) brightness(1.12)",
    "vfx": {
      "aura": "cosmic",
      "projectile": "cosmic",
      "colors": [
        "#6aa9ff",
        "#ff8bfa"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "michaelkaiser_storm_2",
    "charId": "michaelkaiser",
    "name": "Штормовой Михаэль Кайзер",
    "price": 105,
    "filter": "hue-rotate(205deg) saturate(1.75) brightness(1.10)",
    "vfx": {
      "aura": "storm",
      "projectile": "storm",
      "colors": [
        "#75b9ff",
        "#eef7ff"
      ],
      "symbol": "ϟ"
    }
  },
  {
    "id": "brotacho_mint_1",
    "charId": "brotacho",
    "name": "Мятный Бротачо",
    "price": 109,
    "filter": "hue-rotate(118deg) saturate(1.45) brightness(1.09)",
    "vfx": {
      "aura": "mint",
      "projectile": "mint",
      "colors": [
        "#61ffd2",
        "#d8fff3"
      ],
      "symbol": "≈"
    }
  },
  {
    "id": "brotacho_sunset_2",
    "charId": "brotacho",
    "name": "Закатный Бротачо",
    "price": 122,
    "filter": "sepia(.42) saturate(1.75) hue-rotate(-14deg) brightness(1.08)",
    "vfx": {
      "aura": "sunset",
      "projectile": "sunset",
      "colors": [
        "#ff6e45",
        "#ffd17a"
      ],
      "symbol": "☀"
    }
  },
  {
    "id": "snedzhik_void_1",
    "charId": "snedzhik",
    "name": "Пустотный Снеджик",
    "price": 126,
    "filter": "grayscale(.38) contrast(1.38) brightness(.78) hue-rotate(220deg)",
    "vfx": {
      "aura": "void",
      "projectile": "void",
      "colors": [
        "#8b71ff",
        "#d9d0ff"
      ],
      "symbol": "◉"
    }
  },
  {
    "id": "snedzhik_rainbow_2",
    "charId": "snedzhik",
    "name": "Радужный Снеджик",
    "price": 139,
    "filter": "hue-rotate(125deg) saturate(1.95) brightness(1.13)",
    "vfx": {
      "aura": "rainbow",
      "projectile": "rainbow",
      "colors": [
        "#ff6cf5",
        "#70efff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "kolobot_neon_1",
    "charId": "kolobot",
    "name": "Неоновый Колобот",
    "price": 143,
    "filter": "hue-rotate(92deg) saturate(1.9) brightness(1.13)",
    "vfx": {
      "aura": "neon",
      "projectile": "neon",
      "colors": [
        "#55f6ff",
        "#b27cff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "kolobot_crystal_2",
    "charId": "kolobot",
    "name": "Кристальный Колобот",
    "price": 156,
    "filter": "hue-rotate(150deg) saturate(1.35) brightness(1.18)",
    "vfx": {
      "aura": "crystal",
      "projectile": "ice",
      "colors": [
        "#7feaff",
        "#ffffff"
      ],
      "symbol": "◇"
    }
  },
  {
    "id": "kuronaranz_fire_1",
    "charId": "kuronaranz",
    "name": "Пылающий Курона Ранзе",
    "price": 160,
    "filter": "hue-rotate(-24deg) saturate(1.75) brightness(1.07)",
    "vfx": {
      "aura": "fire",
      "projectile": "fire",
      "colors": [
        "#ff6738",
        "#ffd27a"
      ],
      "symbol": "🔥"
    }
  },
  {
    "id": "kuronaranz_shadow_2",
    "charId": "kuronaranz",
    "name": "Теневой Курона Ранзе",
    "price": 173,
    "filter": "grayscale(.62) contrast(1.42) brightness(.78)",
    "vfx": {
      "aura": "shadow",
      "projectile": "shadow",
      "colors": [
        "#aab4c9",
        "#66728d"
      ],
      "symbol": "◆"
    }
  },
  {
    "id": "hologram_toxic_1",
    "charId": "hologram",
    "name": "Токсичный Галограмма Скуллик",
    "price": 177,
    "filter": "hue-rotate(78deg) saturate(1.9) brightness(1.02)",
    "vfx": {
      "aura": "toxic",
      "projectile": "toxic",
      "colors": [
        "#9dff39",
        "#e0ff96"
      ],
      "symbol": "☣"
    }
  },
  {
    "id": "hologram_gold_2",
    "charId": "hologram",
    "name": "Золотой Галограмма Скуллик",
    "price": 104,
    "filter": "sepia(1) saturate(2.5) hue-rotate(352deg) brightness(1.15)",
    "vfx": {
      "aura": "gold",
      "projectile": "gold",
      "colors": [
        "#ffd447",
        "#fff2a3"
      ],
      "symbol": "★"
    }
  },
  {
    "id": "igorround_cosmic_1",
    "charId": "igorround",
    "name": "Космический Игорь Круглый",
    "price": 108,
    "filter": "hue-rotate(210deg) saturate(2.0) brightness(1.12)",
    "vfx": {
      "aura": "cosmic",
      "projectile": "cosmic",
      "colors": [
        "#6aa9ff",
        "#ff8bfa"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "igorround_storm_2",
    "charId": "igorround",
    "name": "Штормовой Игорь Круглый",
    "price": 121,
    "filter": "hue-rotate(205deg) saturate(1.75) brightness(1.10)",
    "vfx": {
      "aura": "storm",
      "projectile": "storm",
      "colors": [
        "#75b9ff",
        "#eef7ff"
      ],
      "symbol": "ϟ"
    }
  },
  {
    "id": "zhimasik_mint_1",
    "charId": "zhimasik",
    "name": "Мятный Жимасик",
    "price": 125,
    "filter": "hue-rotate(118deg) saturate(1.45) brightness(1.09)",
    "vfx": {
      "aura": "mint",
      "projectile": "mint",
      "colors": [
        "#61ffd2",
        "#d8fff3"
      ],
      "symbol": "≈"
    }
  },
  {
    "id": "zhimasik_sunset_2",
    "charId": "zhimasik",
    "name": "Закатный Жимасик",
    "price": 138,
    "filter": "sepia(.42) saturate(1.75) hue-rotate(-14deg) brightness(1.08)",
    "vfx": {
      "aura": "sunset",
      "projectile": "sunset",
      "colors": [
        "#ff6e45",
        "#ffd17a"
      ],
      "symbol": "☀"
    }
  },
  {
    "id": "sukhar_void_1",
    "charId": "sukhar",
    "name": "Пустотный Сухарь",
    "price": 142,
    "filter": "grayscale(.38) contrast(1.38) brightness(.78) hue-rotate(220deg)",
    "vfx": {
      "aura": "void",
      "projectile": "void",
      "colors": [
        "#8b71ff",
        "#d9d0ff"
      ],
      "symbol": "◉"
    }
  },
  {
    "id": "sukhar_rainbow_2",
    "charId": "sukhar",
    "name": "Радужный Сухарь",
    "price": 155,
    "filter": "hue-rotate(125deg) saturate(1.95) brightness(1.13)",
    "vfx": {
      "aura": "rainbow",
      "projectile": "rainbow",
      "colors": [
        "#ff6cf5",
        "#70efff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "hellhammer_neon_1",
    "charId": "hellhammer",
    "name": "Неоновый Молот ада",
    "price": 159,
    "filter": "hue-rotate(92deg) saturate(1.9) brightness(1.13)",
    "vfx": {
      "aura": "neon",
      "projectile": "neon",
      "colors": [
        "#55f6ff",
        "#b27cff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "hellhammer_crystal_2",
    "charId": "hellhammer",
    "name": "Кристальный Молот ада",
    "price": 172,
    "filter": "hue-rotate(150deg) saturate(1.35) brightness(1.18)",
    "vfx": {
      "aura": "crystal",
      "projectile": "ice",
      "colors": [
        "#7feaff",
        "#ffffff"
      ],
      "symbol": "◇"
    }
  },
  {
    "id": "freidjor_fire_1",
    "charId": "freidjor",
    "name": "Пылающий Фрейдjor",
    "price": 176,
    "filter": "hue-rotate(-24deg) saturate(1.75) brightness(1.07)",
    "vfx": {
      "aura": "fire",
      "projectile": "fire",
      "colors": [
        "#ff6738",
        "#ffd27a"
      ],
      "symbol": "🔥"
    }
  },
  {
    "id": "freidjor_shadow_2",
    "charId": "freidjor",
    "name": "Теневой Фрейдjor",
    "price": 103,
    "filter": "grayscale(.62) contrast(1.42) brightness(.78)",
    "vfx": {
      "aura": "shadow",
      "projectile": "shadow",
      "colors": [
        "#aab4c9",
        "#66728d"
      ],
      "symbol": "◆"
    }
  },
  {
    "id": "skubzik_toxic_1",
    "charId": "skubzik",
    "name": "Токсичный Скубзик",
    "price": 107,
    "filter": "hue-rotate(78deg) saturate(1.9) brightness(1.02)",
    "vfx": {
      "aura": "toxic",
      "projectile": "toxic",
      "colors": [
        "#9dff39",
        "#e0ff96"
      ],
      "symbol": "☣"
    }
  },
  {
    "id": "skubzik_gold_2",
    "charId": "skubzik",
    "name": "Золотой Скубзик",
    "price": 120,
    "filter": "sepia(1) saturate(2.5) hue-rotate(352deg) brightness(1.15)",
    "vfx": {
      "aura": "gold",
      "projectile": "gold",
      "colors": [
        "#ffd447",
        "#fff2a3"
      ],
      "symbol": "★"
    }
  },
  {
    "id": "mne_normal_cosmic_1",
    "charId": "mne_normal",
    "name": "Космический Мне норм",
    "price": 124,
    "filter": "hue-rotate(210deg) saturate(2.0) brightness(1.12)",
    "vfx": {
      "aura": "cosmic",
      "projectile": "cosmic",
      "colors": [
        "#6aa9ff",
        "#ff8bfa"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "mne_normal_storm_2",
    "charId": "mne_normal",
    "name": "Штормовой Мне норм",
    "price": 137,
    "filter": "hue-rotate(205deg) saturate(1.75) brightness(1.10)",
    "vfx": {
      "aura": "storm",
      "projectile": "storm",
      "colors": [
        "#75b9ff",
        "#eef7ff"
      ],
      "symbol": "ϟ"
    }
  },
  {
    "id": "shkurka_mint_1",
    "charId": "shkurka",
    "name": "Мятный Шкурка",
    "price": 141,
    "filter": "hue-rotate(118deg) saturate(1.45) brightness(1.09)",
    "vfx": {
      "aura": "mint",
      "projectile": "mint",
      "colors": [
        "#61ffd2",
        "#d8fff3"
      ],
      "symbol": "≈"
    }
  },
  {
    "id": "shkurka_sunset_2",
    "charId": "shkurka",
    "name": "Закатный Шкурка",
    "price": 154,
    "filter": "sepia(.42) saturate(1.75) hue-rotate(-14deg) brightness(1.08)",
    "vfx": {
      "aura": "sunset",
      "projectile": "sunset",
      "colors": [
        "#ff6e45",
        "#ffd17a"
      ],
      "symbol": "☀"
    }
  },
  {
    "id": "hiyoriyo_void_1",
    "charId": "hiyoriyo",
    "name": "Пустотный Хиори Йо",
    "price": 158,
    "filter": "grayscale(.38) contrast(1.38) brightness(.78) hue-rotate(220deg)",
    "vfx": {
      "aura": "void",
      "projectile": "void",
      "colors": [
        "#8b71ff",
        "#d9d0ff"
      ],
      "symbol": "◉"
    }
  },
  {
    "id": "hiyoriyo_rainbow_2",
    "charId": "hiyoriyo",
    "name": "Радужный Хиори Йо",
    "price": 171,
    "filter": "hue-rotate(125deg) saturate(1.95) brightness(1.13)",
    "vfx": {
      "aura": "rainbow",
      "projectile": "rainbow",
      "colors": [
        "#ff6cf5",
        "#70efff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "solyanovo_neon_1",
    "charId": "solyanovo",
    "name": "Неоновый Соляново",
    "price": 175,
    "filter": "hue-rotate(92deg) saturate(1.9) brightness(1.13)",
    "vfx": {
      "aura": "neon",
      "projectile": "neon",
      "colors": [
        "#55f6ff",
        "#b27cff"
      ],
      "symbol": "✦"
    }
  },
  {
    "id": "solyanovo_crystal_2",
    "charId": "solyanovo",
    "name": "Кристальный Соляново",
    "price": 102,
    "filter": "hue-rotate(150deg) saturate(1.35) brightness(1.18)",
    "vfx": {
      "aura": "crystal",
      "projectile": "ice",
      "colors": [
        "#7feaff",
        "#ffffff"
      ],
      "symbol": "◇"
    }
  }
];
const themes = [
  {id:'midnight',name:'Ночная'},
  {id:'arcade',name:'Аркада'},
  {id:'neon',name:'Неон'},
  {id:'paper',name:'Бумажная'}
];
const BOSS_ID_BY_WORLD = ['forest_boss','peter_fnast','dusty_gleb','sae_itoshi','lucifraud','fat_queen','cube_c137','disco_ball_event','verity','pacman_os','hercules_beetle','controlled_dragon','dottore','scientific_ant','robert_great'];
function normalizeBossUnlocks(save){
  const out=new Set(Array.isArray(save.unlockedBosses)?save.unlockedBosses:[]);
  for(const id of [...out]){
    const m=/^world(\d+)$/.exec(String(id));
    if(m && BOSS_ID_BY_WORLD[Number(m[1])]) out.add(BOSS_ID_BY_WORLD[Number(m[1])]);
  }
  BOSS_ID_BY_WORLD.forEach((bossId,world)=>{
    const levelId=`w${world+1}l10`;
    if(save.completed.includes(levelId)) out.add(bossId);
  });
  save.unlockedBosses=[...out].filter(id=>BOSS_ID_BY_WORLD.includes(id));
}
function normalizeSubKeys(save){
  if(!save.subKeys || typeof save.subKeys!=='object') save.subKeys={hope:false,dream:false,reality:false};
  // Retroactive migration for saves created before the v22.0 branch-key system.
  // Completing the corresponding main-story boss level is enough to grant the key.
  const completed=new Set(Array.isArray(save.completed)?save.completed:[]);
  const bosses=new Set(Array.isArray(save.unlockedBosses)?save.unlockedBosses:[]);
  if(completed.has('w5l10') || bosses.has('lucifraud')) save.subKeys.hope=true;
  if(completed.has('w8l10') || bosses.has('disco_ball_event')) save.subKeys.dream=true;
  if(completed.has('w15l10') || bosses.has('robert_great')) save.subKeys.reality=true;
}

function freshDaily(){return {date:todayKey(),progress:{levels:0,kills:0,powers:0},claimed:[]};}
function defaultShop(){return {neonSkin:false,supporterPack:false,seedPack:null,dailySkins:{date:'',offers:[]},ownedSkins:{},equippedSkins:{},ownedPremiumGuys:[],premiumPurchases:[]};}
export const defaultSave = () => ({
  completed: [], unlockedGuys: ['dimasik','kovsh'], serviceGrantedTrueDescended:false, serviceInfiniteCurrency:false, serviceInfiniteCrystals:false, unlockedEnemies: ['boar','gunboar'], unlockedBosses: [], currency: 300, crystals: 8, ownedPremiumGuys: [], cheatUnlockedWorlds: [], subKeys: {hope:false,dream:false,reality:false}, endlessBest: 0,
  plantLevels: defaultPlantLevels(), seedCards: defaultSeedCards(), chests: {basic:1,premium:0}, decks: {},
  zen: {slots:[{charId:'dimasik',readyAt:0},{charId:'kovsh',readyAt:0},{charId:null,readyAt:0},{charId:null,readyAt:0},{charId:null,readyAt:0},{charId:null,readyAt:0}]},
  daily: freshDaily(), stats:{kills:0,powers:0,levels:0},
  minigames:{cups:0,cleared:{},best:{}},
  settings:{music:true,sfx:true,musicVolume:0.22,sfxVolume:0.5,theme:'midnight',skinsEnabled:true}, shop:defaultShop()
});
function premiumIdsFromAny(value){
  if(Array.isArray(value)) return value.filter(v=>typeof v==='string');
  if(typeof value==='string') return [value];
  if(value&&typeof value==='object') return Object.entries(value).filter(([,v])=>v===true||v===1||v==='true').map(([k])=>k);
  return [];
}
function collectPremiumIdsFromSaveObject(d){
  const pools=[
    d?.ownedPremiumGuys,d?.premiumGuys,d?.purchasedPremiumGuys,d?.ownedPremium,
    d?.shop?.ownedPremiumGuys,d?.shop?.premiumGuys,d?.shop?.ownedPremium,d?.shop?.premiumPurchases,
    d?.shop?.purchasedPremiumGuys,d?.purchases?.premiumGuys
  ];
  const ids=new Set();
  for(const pool of pools) for(const id of premiumIdsFromAny(pool)) ids.add(id);
  return [...ids];
}
export function loadSave(){
  try{
    const keys=[...new Set([KEY,...LEGACY_KEYS,...Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(k=>k&&k.startsWith('rpb_td_save'))])];const rawEntries=keys.map(k=>({k,raw:localStorage.getItem(k)})).filter(x=>x.raw);
    if(!rawEntries.length) return defaultSave();
    const d=JSON.parse(rawEntries[0].raw), base=defaultSave();
    const legacyPremium=new Set(collectPremiumIdsFromSaveObject(d));
    for(const entry of rawEntries.slice(1)){ try { for(const id of collectPremiumIdsFromSaveObject(JSON.parse(entry.raw))) legacyPremium.add(id); } catch {} }
    const merged={...base,...d, crystals:Math.max(0,Number(d.crystals)||base.crystals), ownedPremiumGuys:[...new Set(legacyPremium)],
      settings:{...base.settings,...(d.settings||{})},shop:{...base.shop,...(d.shop||{})},
      plantLevels:{...base.plantLevels,...(d.plantLevels||{})},seedCards:{...base.seedCards,...(d.seedCards||{})},
      chests:{...base.chests,...(d.chests||{})},zen:{...base.zen,...(d.zen||{})},stats:{...base.stats,...(d.stats||{})},minigames:{...base.minigames,...(d.minigames||{})}, subKeys:{...base.subKeys,...(d.subKeys||{})}
    };
    for(const key of ['completed','unlockedGuys','unlockedEnemies','unlockedBosses','ownedPremiumGuys']) if(!Array.isArray(merged[key])) merged[key]=[...base[key]];
    merged.crystals=Math.max(0,Number(merged.crystals)||0);
    if(!merged.decks||typeof merged.decks!=='object'||Array.isArray(merged.decks)) merged.decks={};
    if(!Array.isArray(merged.zen.slots)) merged.zen.slots=[...base.zen.slots];
    if(!merged.daily||typeof merged.daily!=='object'||Array.isArray(merged.daily)) merged.daily=freshDaily();
    if(!merged.minigames||typeof merged.minigames!=='object'||Array.isArray(merged.minigames)) merged.minigames={...base.minigames};
    merged.minigames.cups=Math.max(0,Number(merged.minigames.cups)||0);
    merged.ownedPremiumGuys=[...new Set([...merged.ownedPremiumGuys,...premiumIdsFromAny(merged.shop.ownedPremiumGuys),...premiumIdsFromAny(merged.shop.premiumPurchases)])].filter(id=>IDS.includes(id));merged.shop.ownedPremiumGuys=[...merged.ownedPremiumGuys];merged.shop.premiumPurchases=[...merged.ownedPremiumGuys];
    // Premium purchases are permanent ownership: make them available everywhere
    // legacy and current gameplay systems can read the same ownership state.
    for(const id of merged.ownedPremiumGuys) if(!merged.unlockedGuys.includes(id)) merged.unlockedGuys.push(id);
    merged.unlockedGuys=merged.unlockedGuys.filter(id=>IDS.includes(id));
    merged.unlockedEnemies=merged.unlockedEnemies.filter(id=>typeof id==='string');
    if(!merged.minigames.cleared||typeof merged.minigames.cleared!=='object') merged.minigames.cleared={};
    if(!merged.minigames.best||typeof merged.minigames.best!=='object') merged.minigames.best={};
    merged.zen.slots=merged.zen.slots.map(s=>({charId:s?.charId||null,readyAt:Number(s?.readyAt)||0})).slice(0,6); while(merged.zen.slots.length<6)merged.zen.slots.push({charId:null,readyAt:0});
    if(!merged.shop.dailySkins||typeof merged.shop.dailySkins!=='object')merged.shop.dailySkins={date:'',offers:[]};
    if(!Array.isArray(merged.shop.dailySkins.offers))merged.shop.dailySkins.offers=[];
    if(!merged.shop.ownedSkins||typeof merged.shop.ownedSkins!=='object')merged.shop.ownedSkins={};
    if(!merged.shop.equippedSkins||typeof merged.shop.equippedSkins!=='object')merged.shop.equippedSkins={};if(!Array.isArray(merged.shop.ownedPremiumGuys))merged.shop.ownedPremiumGuys=[];if(!Array.isArray(merged.shop.premiumPurchases))merged.shop.premiumPurchases=[];
    normalizeBossUnlocks(merged); normalizeSubKeys(merged); ensureDaily(merged); ensureNumericState(merged); saveGame(merged); return merged;
  }catch{return defaultSave();}
}
function ensureNumericState(save){save.currency=Math.max(0,Number(save.currency)||0);save.crystals=Math.max(0,Number(save.crystals)||0);if(save.serviceInfiniteCurrency)save.currency=Number.MAX_SAFE_INTEGER;if(save.serviceInfiniteCrystals)save.crystals=Number.MAX_SAFE_INTEGER;save.endlessBest=Math.max(0,Number(save.endlessBest)||0);const cap=getPlantLevelCap(save);for(const id of IDS){save.plantLevels[id]=Math.max(1,Math.min(cap,Number(save.plantLevels[id])||1));save.seedCards[id]=Math.max(0,Number(save.seedCards[id])||0);}}
export function saveGame(data){if(data?.serviceInfiniteCurrency)data.currency=Number.MAX_SAFE_INTEGER;if(data?.serviceInfiniteCrystals)data.crystals=Number.MAX_SAFE_INTEGER;localStorage.setItem(KEY,JSON.stringify(data));}

const SAVE_SLOTS_KEY = 'rpb_td_save_slots_v1';
const SAVE_SLOT_COUNT = 5;
function readSaveSlotsStorage(){
  try{
    const raw=localStorage.getItem(SAVE_SLOTS_KEY);
    const parsed=raw?JSON.parse(raw):[];
    return Array.isArray(parsed)?parsed.slice(0,SAVE_SLOT_COUNT):[];
  }catch{return [];}
}
function writeSaveSlotsStorage(slots){localStorage.setItem(SAVE_SLOTS_KEY,JSON.stringify(slots.slice(0,SAVE_SLOT_COUNT)));}
export function getSaveSlots(){
  const slots=readSaveSlotsStorage();
  return Array.from({length:SAVE_SLOT_COUNT},(_,i)=>{
    const slot=slots[i];
    if(!slot?.save)return{slot:i+1,exists:false,savedAt:0,completed:0,currency:0,crystals:0,guys:0};
    return{
      slot:i+1,exists:true,savedAt:Number(slot.savedAt)||0,
      completed:Array.isArray(slot.save.completed)?slot.save.completed.length:0,
      currency:Number(slot.save.currency)||0,crystals:Number(slot.save.crystals)||0,
      guys:Array.isArray(slot.save.unlockedGuys)?slot.save.unlockedGuys.length:0
    };
  });
}
export function saveToSlot(slot,data){
  const n=Number(slot);if(!Number.isInteger(n)||n<1||n>SAVE_SLOT_COUNT)return false;
  const slots=readSaveSlotsStorage();
  slots[n-1]={version:1,savedAt:Date.now(),save:JSON.parse(JSON.stringify(data))};
  writeSaveSlotsStorage(slots);return true;
}
export function loadFromSlot(slot){
  const n=Number(slot);if(!Number.isInteger(n)||n<1||n>SAVE_SLOT_COUNT)return null;
  const slots=readSaveSlotsStorage();const payload=slots[n-1];
  if(!payload?.save)return null;
  localStorage.setItem(KEY,JSON.stringify(payload.save));
  return loadSave();
}
export function deleteSaveSlot(slot){
  const n=Number(slot);if(!Number.isInteger(n)||n<1||n>SAVE_SLOT_COUNT)return false;
  const slots=readSaveSlotsStorage();slots[n-1]=null;writeSaveSlotsStorage(slots);return true;
}
export function resetSave(){for(const k of [KEY,...LEGACY_KEYS])localStorage.removeItem(k);return defaultSave();}
export function completeLevel(save,id,rewards={},unlocks=[]){
  const fresh=!save.completed.includes(id); if(fresh) save.completed.push(id); if(fresh)save.currency += Math.max(0,Number(rewards.currency)||0);
  for(const g of unlocks||[])if(!save.unlockedGuys.includes(g))save.unlockedGuys.push(g); if(fresh&&rewards?.subKey&&save.subKeys)save.subKeys[rewards.subKey]=true;
  save.stats.levels=(save.stats.levels||0)+(fresh?1:0); applyDailyProgress(save,'levels',fresh?1:0); saveGame(save);
}
export function applyDailyProgress(save,type,amount=1){ensureDaily(save);if(amount>0){save.daily.progress[type]=(save.daily.progress[type]||0)+amount;if(save.stats)save.stats[type]=(save.stats[type]||0)+amount;}}
export function ensureDaily(save){
  const fresh=freshDaily(); if(!save.daily||typeof save.daily!=='object'||Array.isArray(save.daily)||save.daily.date!==fresh.date){save.daily=fresh;return save.daily;}
  save.daily.progress={...fresh.progress,...(save.daily.progress||{})};save.daily.claimed=Array.isArray(save.daily.claimed)?save.daily.claimed:[];return save.daily;
}
export function dailyTemplatesList(){return dailyTemplates.map(x=>({...x,reward:{...x.reward}}));}
export function claimDaily(save,id){ensureDaily(save);const q=dailyTemplates.find(x=>x.id===id);if(!q||save.daily.claimed.includes(id)||((save.daily.progress[q.type]||0)<q.goal))return false;save.daily.claimed.push(id);save.currency+=q.reward.coins||0;if(q.reward.chest)save.chests.basic+=q.reward.chest;saveGame(save);return true;}
export function getPlantLevelCap(save){
  const finals=Array.from({length:14},(_,i)=>`w${i+1}l10`);
  let world=0;
  for(let i=0;i<finals.length;i++) if(save.completed.includes(finals[i])) world=i+1;
  const caps=[5,10,15,20,20,20,20,20,20,20,20,20,20,20,20];
  return caps[Math.min(world,caps.length-1)];
}
export function upgradeRequirements(level){
  const l=Math.max(1,Number(level)||1); const cardCost=Math.min(15,Math.floor((l*l)/30)+1+Math.floor(l/3)); const coinCost=75+l*42+Math.floor(l/5)*70; return {cardCost,coinCost};
}
export function upgradePlant(save,id){const level=Math.max(1,save.plantLevels[id]||1);const cap=getPlantLevelCap(save);if(level>=cap)return{ok:false,reason:cap>=20?'max':'worldCap',cap};const {cardCost,coinCost}=upgradeRequirements(level);if((save.seedCards[id]||0)<cardCost)return{ok:false,reason:'cards',need:cardCost};if(save.currency<coinCost)return{ok:false,reason:'coins',need:coinCost};save.seedCards[id]-=cardCost;save.currency-=coinCost;save.plantLevels[id]=level+1;saveGame(save);return{ok:true,level:level+1,cardCost,coinCost,cap};}
export function addSeedCards(save,id,count){if(!IDS.includes(id))return;save.seedCards[id]=(save.seedCards[id]||0)+Math.max(0,Math.floor(count));saveGame(save);}
export function addChest(save,type='basic',count=1){save.chests[type]=(save.chests[type]||0)+Math.max(0,Math.floor(count));saveGame(save);}
export function openChest(save,type,characters){if(!(save.chests[type]>0))return{ok:false};save.chests[type]--;const picks=type==='premium'?4:3,rewards=[];const unlocked=characters.filter(c=>save.unlockedGuys.includes(c.id)||save.ownedPremiumGuys?.includes(c.id));const pool=unlocked.length?unlocked:characters;for(let i=0;i<picks;i++){const c=pool[Math.floor(Math.random()*pool.length)];const amount=type==='premium'?2+Math.floor(Math.random()*6):1+Math.floor(Math.random()*4);save.seedCards[c.id]=(save.seedCards[c.id]||0)+amount;rewards.push({kind:'seed',id:c.id,name:c.name,icon:c.icon,amount});}const coinReward=type==='premium'?220+Math.floor(Math.random()*161):90+Math.floor(Math.random()*91);save.currency+=coinReward;rewards.push({kind:'coins',amount:coinReward});if(type==='premium'&&Math.random()<0.08){const crystalReward=5+Math.floor(Math.random()*11);save.crystals=(save.crystals||0)+crystalReward;rewards.push({kind:'crystals',amount:crystalReward});}saveGame(save);return{ok:true,rewards};}
export function recordMiniGame(save,id,score,coins,campaignLevelId=null){
  if(!save.minigames)save.minigames={cups:0,cleared:{},best:{}};
  save.minigames.cups=(save.minigames.cups||0)+1;
  save.minigames.best[id]=Math.max(Number(save.minigames.best[id])||0,Number(score)||0);
  if(campaignLevelId)save.minigames.cleared[campaignLevelId]=true;
  save.currency+=Math.max(0,Math.floor(coins||0));
  saveGame(save);
}
export function getSkinCatalog(){return skinCatalog.map(s=>({...s}));}
export function getSkinById(id){return skinCatalog.find(s=>s.id===id)||null;}
function pickDailySkinOffers(save,excludeIds=[]){
  const excluded=new Set(excludeIds);
  const candidates=skinCatalog.filter(s=>save.unlockedGuys.includes(s.charId)&&!save.shop.ownedSkins[s.id]&&!excluded.has(s.id));
  const unlockedPool=skinCatalog.filter(s=>save.unlockedGuys.includes(s.charId)&&!excluded.has(s.id));
  const pool=candidates.length>=3?candidates:unlockedPool;
  const shuffled=[...pool].sort(()=>Math.random()-.5).slice(0,Math.min(3,pool.length));
  return shuffled;
}
export function ensureDailySkins(save){
  const today=todayKey(); if(save.shop.dailySkins?.date===today&&Array.isArray(save.shop.dailySkins.offers)&&save.shop.dailySkins.offers.length)return save.shop.dailySkins.offers.map(id=>getSkinById(id)).filter(Boolean);
  const shuffled=pickDailySkinOffers(save); save.shop.dailySkins={date:today,offers:shuffled.map(s=>s.id)};saveGame(save);return shuffled;
}
export function rerollDailySkins(save){
  ensureDailySkins(save);
  const current=[...(save.shop.dailySkins?.offers||[])];
  const price=15;
  if((Number(save.crystals)||0)<price)return{ok:false,reason:'crystals',need:price};
  const offers=pickDailySkinOffers(save,current);
  if(!offers.length)return{ok:false,reason:'empty'};
  if(!save.serviceInfiniteCrystals)save.crystals-=price;
  save.shop.dailySkins={date:todayKey(),offers:offers.map(s=>s.id)};
  saveGame(save);
  return{ok:true,offers,price};
}
export function buyDailySkin(save,skinId){const skin=getSkinById(skinId);if(!skin)return{ok:false,reason:'missing'};ensureDailySkins(save);if(!(save.shop.dailySkins.offers||[]).includes(skinId))return{ok:false,reason:'not_offer'};if(save.shop.ownedSkins[skinId])return{ok:false,reason:'owned'};if(save.currency<skin.price)return{ok:false,reason:'coins',need:skin.price};save.currency-=skin.price;save.shop.ownedSkins[skinId]=true;save.shop.equippedSkins[skin.charId]=skinId;saveGame(save);return{ok:true,skin};}
export function ensureSeedPack(save,characters){
  const p=save.shop.seedPack; const valid=p&&p.expiresAt>Date.now()&&characters.some(c=>c.id===p.plantId&&(save.unlockedGuys.includes(c.id)||save.ownedPremiumGuys?.includes(c.id))); if(valid)return p;
  const pool=characters.filter(c=>!c.unobtainable&&(save.unlockedGuys.includes(c.id)||save.ownedPremiumGuys?.includes(c.id))); const fallback=characters.filter(c=>!c.unobtainable); const c=(pool.length?pool:fallback)[Math.floor(Math.random()*(pool.length?pool.length:fallback.length))]; const pack={plantId:c.id,amount:5+Math.floor(Math.random()*9),price:90,expiresAt:nextHour()};save.shop.seedPack=pack;saveGame(save);return pack;
}
export function buySeedPack(save,characters){const p=ensureSeedPack(save,characters);if(save.currency<p.price)return{ok:false,reason:'coins',need:p.price};save.currency-=p.price;save.seedCards[p.plantId]=(save.seedCards[p.plantId]||0)+p.amount;const result={...p};save.shop.seedPack=null;saveGame(save);ensureSeedPack(save,characters);return{ok:true,pack:result,next:save.shop.seedPack};}

export function buyPremiumGuy(save,id,characters){
  const c=characters.find(x=>x.id===id&&x.rarity==='legendary'&&!x.unobtainable);
  if(!c) return {ok:false,reason:'missing'};
  if(save.ownedPremiumGuys?.includes(id)) return {ok:false,reason:'owned'};
  const price=120;
  if(save.crystals<price) return {ok:false,reason:'crystals',need:price};
  if(!save.serviceInfiniteCrystals)save.crystals-=price;
  if(!Array.isArray(save.ownedPremiumGuys)) save.ownedPremiumGuys=[];
  save.ownedPremiumGuys.push(id);
  if(!save.shop||typeof save.shop!=='object') save.shop=defaultShop();
  if(!Array.isArray(save.shop.ownedPremiumGuys)) save.shop.ownedPremiumGuys=[];
  if(!Array.isArray(save.shop.premiumPurchases)) save.shop.premiumPurchases=[];
  if(!save.shop.ownedPremiumGuys.includes(id)) save.shop.ownedPremiumGuys.push(id);
  if(!save.shop.premiumPurchases.includes(id)) save.shop.premiumPurchases.push(id);
  if(!Array.isArray(save.unlockedGuys)) save.unlockedGuys=[];
  if(!save.unlockedGuys.includes(id)) save.unlockedGuys.push(id);
  if(!save.plantLevels[id]) save.plantLevels[id]=1;
  if(!save.seedCards[id]) save.seedCards[id]=0;
  saveGame(save);
  return {ok:true,character:c};
}
export function addCrystals(save,amount){save.crystals=Math.max(0,(Number(save.crystals)||0)+Math.floor(amount||0));saveGame(save);}

export function equipSkin(save,skinId){
  const skin=getSkinById(skinId);
  if(!skin||!save.shop.ownedSkins[skinId]) return false;
  save.shop.equippedSkins[skin.charId]=skinId;
  saveGame(save);
  return true;
}
export function unequipSkin(save,charId){
  if(save.shop?.equippedSkins?.[charId]) delete save.shop.equippedSkins[charId];
  saveGame(save);
  return true;
}
export function getThemes(){return themes.map(t=>({...t}));}
