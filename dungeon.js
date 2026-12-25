let hero,
  foes,
  zones,
  fx,
  target,
  rocks,
  chest,
  clock,
  shake = 0;
const rooms = [
  "Бой",
  "Сокровищница",
  "Ловушки",
  "Алтарь",
  "Встреча",
  "Элита",
  "Источник",
  "Босс",
];
const risks = [
  "Патруль · опыт и руда",
  "Возможное проклятие · снаряжение",
  "Дойдите до ворот · 5 руды",
  "Обмен здоровья на силу",
  "Путник · помощь или сделка",
  "Сильный демон · предмет",
  "Безопасно · +55 здоровья",
  "Страж области · трофей",
];
function start(i, hard) {
  run = {
    i,
    hard,
    step: 0,
    gold: 0,
    ore: 0,
    xp: 0,
    loot: [],
    kills: 0,
    combo: 0,
    used: 0,
    boost: 1,
    time: 0,
    elite: false,
    notes: [],
    shield: false,
    last: false,
  };
  hero = {
    x: 0,
    y: 90,
    hp: hpMax(),
    st: 100,
    en: 70,
    face: 1,
    cd: 0,
    dash: 0,
    inv: 0,
    guard: 0,
    roll: 0,
    par: 0,
    k: 0,
    l: 0,
    hit: 0,
    swing: 0,
    slow: 0,
    ail: "",
    dot: 0,
    tick: 0,
    drink: 0,
  };
  enter(0);
}
function loot(r) {
  let k = pick([0, 1, 2]);
  run.loot.push(
    item(k, Math.floor(Math.random() * names[k].length), clamp(r, 0, 4)),
  );
}
function enter(type) {
  let r = run;
  r.type = type;
  r.ward = false;
  r.room = rooms[type];
  r.clear = false;
  r.timer = 0;
  r.combo = 0;
  r.route = false;
  hero.x = 0;
  hero.y = 115;
  hero.dot = 0;
  hero.ail = "";
  hero.inv = 0.6;
  hero.pending = null;
  $("toast").textContent = "";
  clock = 0;
  zones = [];
  foes = [];
  fx = [];
  target = null;
  chest = false;
  rocks =
    type === 7
      ? []
      : [
          { x: -118, y: 0 },
          { x: 118, y: 0 },
        ];
  let pack = [
    [0, 5],
    [1, 4],
    [3, 5],
    [2, 4],
  ][r.i];
  if (type === 0)
    [...pack, ...(r.step ? [pick([0, 1, 2, 3])] : [])].forEach((k, j) =>
      spawn(k, [-65, 65, 0][j], -78 - j * 18),
    );
  if (type === 5) {
    spawn(pick([1, 2, 3]), 0, -85, true);
    if (r.i) spawn(0, 80, -70);
  }
  if (type === 7) spawn(6, 0, -98);
  if (type === 2) r.clear = true;
  if ([1, 3, 4, 6].includes(type)) chest = true;
  play();
}
function route() {
  let r = run;
  let choices = [[1, 4], [0, 2], [3, 5], [6, 1], [7]][r.step];
  show(
    "Путь сквозь тьму",
    '<div class="rule">' +
      Array.from({ length: 6 }, (_, i) => (i <= r.step ? "◆" : "◇")).join(" ") +
      "</div><p>♥ " +
      Math.ceil(hero.hp) +
      "　◈ " +
      r.gold +
      "　⚒ " +
      r.ore +
      "　Опыт " +
      r.xp +
      "</p>" +
      choices
        .map((t) =>
          btn(
            rooms[t] + "<small>" + risks[t] + "</small>",
            () => {
              r.step++;
              enter(t);
            },
            t === 7,
          ),
        )
        .join(""),
    null,
    lands[r.i],
  );
}
const gate = { x: 0, y: -163 },
  box = { x: 0, y: -52 };
function interact() {
  let r = run;
  if (chest) {
    if (dist(hero, box) > 74) return toast("Подойдите к светящемуся объекту");
    chest = false;
    r.clear = true;
    sound(390, 0.5, 1090);
    function choice(title, desc, options) {
      show(
        title,
        "<p>" +
          desc +
          "</p>" +
          options
            .map(([label, fn, off]) =>
              btn(
                label,
                () => {
                  fn();
                  play();
                },
                false,
                off,
              ),
            )
            .join(""),
        null,
        r.room,
      );
    }
    if (r.type === 3)
      return choice("Кровь и пламя", "Камень ждёт жертвы.", [
        [
          "Отдать 25 здоровья · урон +30%",
          () => {
            hero.hp -= 25;
            r.boost += 0.3;
          },
          hero.hp <= 25,
        ],
        ["Принять 4 руды", () => (r.ore += 4)],
      ]);
    if (r.type === 4) {
      if (Math.random() < 0.5)
        return choice(
          "Раненый охотник",
          "«Я видел знамя твоего отряда… внизу».",
          [
            [
              "Спасти · отдать зелье за 40 опыта",
              () => {
                p.pots[0]--;
                r.xp += 40;
                r.notes.push("Охотник выжил. Знамя нашли в крипте.");
              },
              !p.pots[0],
            ],
            ["Идти дальше", () => {}],
          ],
        );
      return choice("Торговец без лица", "«Монеты мёртвым без надобности».", [
        [
          "Редкий предмет · 12 монет",
          () => {
            p.gold -= 12;
            loot(2);
          },
          p.gold < 12,
        ],
        ["Отказаться", () => {}],
      ]);
    }
    if (r.type === 6) {
      heal(55);
      hero.en = 100;
      toast("Источник восстановил силы");
    } else if (r.type === 1 && Math.random() < 0.45)
      return choice("Проклятый сундук", "Замок шепчет твоё имя.", [
        [
          "Открыть · −15 здоровья, редкий трофей",
          () => {
            hero.hp -= 15;
            loot(2 + r.hard);
          },
          hero.hp <= 15,
        ],
        ["Взять 2 руды", () => (r.ore += 2)],
      ]);
    else {
      if (r.type === 1 || Math.random() < 0.28) {
        loot(Math.min(3, 1 + r.i + r.hard));
        toast("Получено снаряжение и 2 руды");
      } else toast("Получено 2 руды");
      r.ore += 2;
    }
    return;
  }
  if (!r.clear) return toast("Сначала уничтожьте врагов");
  if (dist(hero, gate) > 75) return toast("Ворота на севере ↑");
  if (r.type === 2) r.ore += 5;
  route();
}
function finish(win, cause) {
  if (run.practice) return exerciseEnd(false, cause);
  if (run.wave) return siegeEnd(win, cause);
  let r = run,
    earned = [];
  if (win) {
    let i = r.i;
    r.gold += 30 + i * 10 + r.hard * 25;
    r.xp += 60 + i * 20;
    loot(1 + i + r.hard);
    p.open = Math.max(p.open, i + 1);
    function award(s) {
      if (!p.awards.includes(s)) {
        p.awards.push(s);
        earned.push(s);
      }
    }
    award(bosses[i] + " повержен");
    if (!r.used) {
      award("Без зелий");
      r.gold += 12;
    }
    if (clock <= 60) {
      award("Быстрая расправа");
      r.gold += 12;
    }
    if (r.elite) award("Гроза элиты");
    r.notes.push(
      [
        "Письмо капитана. «Мы заперли реликвию под старой церковью».",
        "Под реликвией нашлась карта. На месте леса нарисовано сердце.",
        "Корни питали две печати Нокса. Их нужно разбить.",
        "Великий Разлом закрылся. Впервые за годы рассвело.",
      ][i],
    );
    p.log = [...new Set([...p.log, ...r.notes])];
    p.bag.push(...r.loot);
  } else {
    r.ore = Math.floor(r.ore / 2);
    r.gold = 0;
    r.xp = Math.floor(r.xp / 2);
    r.loot = [];
  }
  p.gold += r.gold;
  p.ore += r.ore;
  p.xp += r.xp;
  let old = p.level;
  while (p.xp >= need()) {
    p.xp -= need();
    p.level++;
  }
  p.pots[0] = Math.max(2, p.pots[0]);
  p.pots[1] = Math.max(1, p.pots[1]);
  save();
  sound(win ? 270 : 135, 1, win ? 820 : 28);
  show(
    win ? "Победа" : "Поражение",
    "<p>" +
      (win
        ? [
            "Каэл — Под маской Палача был мой командир. Я узнаю этот шрам.",
            "Элиан — Реликвия у нас. Почему она повторяет твой пульс?",
            "Мира — Лес замолчал. Отдохни, пока Нокс не услышал нас.",
            "Каэл — Я устал от войны. Сегодня впервые слышу птиц.",
          ][r.i]
        : cause + " · Сохранена половина руды и опыта") +
      "</p>Комнат посещено " +
      (r.step + 1) +
      " · Врагов " +
      r.kills +
      "<h3>+" +
      r.xp +
      " опыта　+" +
      r.gold +
      " ◈　+" +
      r.ore +
      " ⚒</h3>" +
      (old !== p.level
        ? "Уровень " + p.level + " · +" + (p.level - old) + " очк.<br>"
        : "") +
      r.loot.map(describe).join("") +
      "<p>" +
      earned.join(" · ") +
      "</p>" +
      btn("В убежище", home, true),
    null,
    lands[r.i],
  );
}
