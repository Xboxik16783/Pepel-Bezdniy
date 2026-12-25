const $ = (id) => document.getElementById(id),
  screenUI = $("screen"),
  hud = $("hud"),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  clamp = (v, m = 0, M = 100) => Math.max(m, Math.min(v, M));
const lands = [
    "Пепельная окраина",
    "Затопленные крипты",
    "Корень Бездны",
    "Чёрная цитадель",
  ],
  bosses = [
    "Пепельный Палач",
    "Утопший епископ",
    "Матерь Корней",
    "Архонт Нокс",
  ],
  missions = [
    "Очистить руины деревни",
    "Вернуть реликвию из склепа",
    "Сжечь сердце чащи",
    "Запечатать Великий Разлом",
  ];
const rarity = ["Обычная", "Необычная", "Редкая", "Эпическая", "Легендарная"],
  colors = ["#ddd6c8", "#86dab5", "#77caff", "#da9aff", "#ffbb58"];
const kinds = ["Оружие", "Броня", "Амулет", "Запасы"],
  names = [
    [
      "Меч дозора",
      "Топор вдовы",
      "Парные зубцы",
      "Меч заката",
      "Топор праха",
      "Парные иглы",
    ],
    ["Лёгкая кожа", "Средняя кольчуга", "Тяжёлые латы"],
    ["Клык", "Глаз", "Слеза", "Клеймо", "Сердце", "Звезда"],
  ];
const perks = [
  "Крит лечит на 5",
  "Урон +12%",
  "Оглушение +0,6 с",
  "Парирование даёт ещё 25 энергии",
  "Яд слабее на 70%",
  "Магия +25%",
];
const talents = [
  "Серия быстрее на 20%",
  "Тяжёлый удар +45%",
  "Каждый 4-й удар двойной",
  "Крит +18%",
  "Магия +30%",
  "За убийство +22 энергии",
  "Щит на 4 с при 25% здоровья раз за поход",
  "Замедление на 1 с после рывка",
  "Здоровье +30",
  "Выносливость восстанавливается на 50% быстрее",
  "Лечение +50%",
  "40% пережить смертельный удар раз за поход",
];
function item(k, n, r) {
  return {
    k,
    n,
    r,
    a: 0,
    f: k === 2 ? n : r >= 2 ? Math.floor(Math.random() * 6) : -1,
  };
}
function fresh() {
  return {
    level: 1,
    xp: 0,
    gold: 24,
    ore: 4,
    open: 0,
    gear: [0, 1, 2],
    bag: [
      item(0, 0, 0),
      item(1, 1, 0),
      item(2, 1, 0),
      item(0, 1, 0),
      item(0, 2, 0),
    ],
    build: 0,
    trees: [[], [], []],
    skills: [0, 0],
    pots: [3, 2],
    log: [],
    awards: [],
    tips: 0,
    look: Array(9).fill(0),
    ingot: 0,
    plans: [],
    drills: [],
    gifts: [],
    tool: false,
  };
}
let p = fresh(),
  cfg = { volume: 35, size: 100, shake: true, flash: true },
  run = null,
  mode = "",
  saved = false,
  timer;
function toast(t) {
  $("toast").textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").textContent = ""), 2600);
}
function save() {
  try {
    localStorage.setItem("ash1", JSON.stringify(p));
    saved = true;
  } catch {
    toast("Сохранение недоступно");
  }
}
const num = (v, max = 1e6) => Number.isInteger(v) && v >= 0 && v <= max;
function load() {
  try {
    let o = JSON.parse(localStorage.ashOptions);
    if (num(o.volume, 100) && [90, 100, 115].includes(o.size))
      cfg = {
        volume: o.volume,
        size: o.size,
        shake: !!o.shake,
        flash: !!o.flash,
      };
  } catch {}
  try {
    let raw = JSON.parse(localStorage.ash1);
    if (!raw || !Array.isArray(raw.bag) || !raw.level) throw Error();
    let x = { ...fresh(), ...raw };
    if (
      !["level", "xp", "gold", "ore", "tips"].every((k) => num(x[k])) ||
      !x.level ||
      !num(x.open, 4) ||
      !num(x.build, 2) ||
      ![x.skills, x.pots].every(
        (a) => a.length === 2 && a.every((v) => num(v, 100)),
      ) ||
      !x.bag.every(
        (i) =>
          num(i.k, 2) &&
          num(i.n, names[i.k].length - 1) &&
          num(i.r, 4) &&
          num(i.a, 6) &&
          num(i.f + 1, 6),
      ) ||
      x.gear.length !== 3 ||
      !x.gear.every((v, k) => num(v) && x.bag[v].k === k) ||
      x.trees.length !== 3 ||
      !x.trees.every((a) => a.every((v) => num(v, 11))) ||
      ![x.log, x.awards].every((a) =>
        a.every((v) => typeof v === "string" && !/[<>]/.test(v)),
      )
    )
      throw Error();
    x.look = lookOptions.map((row, j) =>
      num(x.look?.[j], row.length - 2) ? x.look[j] : 0,
    );
    for (let k of ["plans", "drills", "gifts"])
      x[k] = Array.isArray(x[k])
        ? [...new Set(x[k].filter((n) => num(n, 50)))]
        : [];
    x.ingot = num(x.ingot) ? x.ingot : 0;
    x.tool = x.tool === true;
    p = x;
    saved = true;
  } catch {}
}
const worn = (k) => p.bag[p.gear[k]],
  has = (n) => p.trees[p.build].includes(n),
  perk = (f) => p.gear.some((j) => p.bag[j].f === f);
function stat(i) {
  return (
    [12 + [0, 5, -3][i.n % 3], 3 + i.n * 2, 3][i.k] +
    i.r * [4, 2, 2][i.k] +
    i.a * [3, 2, 2][i.k]
  );
}
const hpMax = () =>
    100 + 10 * (p.level - 1) + 30 * has(8) + 15 * p.drills.includes(0),
  power = () =>
    Math.round((stat(worn(0)) + p.level * 2) * (1 + 0.12 * perk(1))),
  need = () => 70 + 20 * p.level;
let ac, master;
function sound(f, d = 0.12, end = f / 3, type = "triangle", gain = 0.27) {
  try {
    if (!ac) {
      ac = new AudioContext();
      master = ac.createGain();
      master.connect(ac.destination);
    }
    master.gain.value = cfg.volume / 100;
    if (!cfg.volume) return;
    let o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime;
    o.type = type;
    o.frequency.value = f;
    o.frequency.exponentialRampToValueAtTime(end, t + d);
    g.gain.value = gain;
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(master);
    o.start();
    o.stop(t + d);
  } catch {}
}
