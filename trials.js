const drills = [
  ["Клинок", "Попадите 3 обычными и 2 тяжёлыми ударами."],
  ["Рывок", "Уклонитесь от трёх отмеченных ударов перед попаданием."],
  ["Парирование", "Нажмите щит перед ударом трижды. Держитесь рядом."],
  ["Спарринг", "Победите элитного копейщика."],
  ["Осколок", "Попадите огнём и льдом. Удары мечом дают энергию."],
  ["На время", "Победите троих за 30 секунд."],
];
function trainingMenu() {
  show(
    "Площадка Воррена",
    btn("Обучение • тело и магия", studies, true) +
      "<p>Учебные зелья и снаряжение. Запасы и прогресс не расходуются.</p>" +
      drills
        .map(([n, desc], j) =>
          btn(n + "<small>" + desc + "</small>", () => practice(j)),
        )
        .join(""),
    home,
  );
}
function practice(j) {
  let original = p;
  p = JSON.parse(JSON.stringify(original));
  p.tips = 6;
  p.pots = [3, 2];
  start(0, 0);
  run.practice = {
    original,
    j,
    attempt: 0,
    hits: 0,
    light: 0,
    heavy: 0,
    fire: 0,
    ice: 0,
    rolls: 0,
    guards: 0,
    correct: 0,
    parries: 0,
  };
  foes = [];
  rocks = [];
  hero.y = 40;
  if (j === 5) {
    spawn(0, -85, -60);
    spawn(1, 60, -90);
    spawn(0, 0, 0);
  } else {
    spawn(j === 3 ? 1 : 0, 0, 10, j === 3);
    if (j !== 3) {
      let e = foes[0];
      e.hp = e.max = 9999;
      e.dmg = 4;
      e.name = "Ученик Воррена";
      if (j === 0 || j === 4) {
        e.speed = 0;
        e.cd = 999;
      }
    }
  }
  run.room = drills[j][0];
  updateHUD();
  toast(drills[j][1]);
}
function exerciseGoal(q) {
  return [
    "Меч " + q.light + "/3 · Тяж. " + q.heavy + "/2",
    "Рывок " + q.correct + "/3",
    "Щит " + q.parries + "/3",
    "Копейщик",
    "Огонь " + q.fire + " · Лёд " + q.ice,
    "Осталось " + foes.length,
  ][q.j];
}
function exerciseEnd(passed, reason) {
  let q = run.practice;
  p = q.original;
  let j = q.j;
  let percent = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "—");
  let report =
    "<p>" +
    drills[j][0] +
    " · " +
    Math.ceil(clock) +
    " с · " +
    reason +
    '</p><div class="work">Точность ударов · ' +
    percent(q.hits, q.attempt) +
    " (" +
    q.hits +
    "/" +
    q.attempt +
    ")<br>Своевременные рывки · " +
    q.correct +
    "/" +
    q.rolls +
    "<br>Парирования · " +
    q.parries +
    "/" +
    q.guards +
    "</div><p>Воррен — " +
    (passed
      ? "Хорошая работа. Попробуй следующий приём."
      : [
          "Подойди ближе, затем замахнись.",
          "Жди, пока до удара останется треть секунды.",
          "Щит действует вблизи. Подними его на последней трети секунды.",
          "Уходи в сторону от выпада, затем бей.",
          "Верни энергию обычной атакой.",
          "Собери врагов рядом и ударь пламенем.",
        ][j]) +
    "</p>";
  run = null;
  show(
    passed ? "Зачёт" : "Разбор упражнения",
    report +
      btn("Повторить", () => practice(j), true) +
      btn("К упражнениям", trainingMenu),
    home,
  );
}
function markSwing(key) {
  let q = run.practice;
  if (!q) return;
  q.attempt++;
  q.current = key;
  q.scored = false;
}
function checkPractice(q) {
  let ok = [
    q.light >= 3 && q.heavy >= 2,
    q.correct >= 3,
    q.parries >= 3,
    !foes.length,
    q.fire && q.ice,
    !foes.length,
  ][q.j];
  if (ok) return exerciseEnd(true, "Выполнено");
  if (clock >= (q.j === 5 ? 30 : 90))
    return exerciseEnd(false, "Время истекло");
  if (!foes.length) spawn(0, 0, 0);
}
function siegeMenu() {
  show(
    "Осада",
    "<p>Пять волн. После каждой выберите передышку. Последнюю возглавляет босс. Награда за удержание рубежа — трофей и 20 монет сверх добычи. Осада не заменяет сюжетные походы.</p>" +
      lands
        .map((n, i) =>
          btn(
            n + "<small>" + bosses[i] + "</small>",
            () => {
              start(i, 0);
              run.wave = 1;
              launchWave();
            },
            i === 0,
            i > p.open,
          ),
        )
        .join(""),
    home,
  );
}
const packs = [[0, 1], [5, 0, 4], [3, 2, 1], [2, 4, 0, 3], [6]];
function launchWave() {
  let r = run;
  r.type = 9;
  r.room = "Осада · " + r.wave + "/5";
  r.ward = false;
  foes = [];
  zones = [];
  fx = [];
  target = null;
  chest = false;
  rocks = [];
  clock = 0;
  Object.assign(hero, {
    x: 0,
    y: 108,
    inv: 1,
    dot: 0,
    ail: "",
    pending: null,
    dash: 0,
  });
  packs[r.wave - 1].forEach((k, j) =>
    spawn(k, [0, -88, 88, 0][j], [-104, -65, -65, -12][j], r.wave === 4 && !j),
  );
  play();
  toast(
    r.wave === 5
      ? "Босс · " + bosses[r.i]
      : r.wave === 4
        ? "Элитный страж · круговой удар"
        : "Волна " + r.wave + " из 5",
  );
}
function waveStep() {
  let r = run;
  if (r.wave === 5 && !foes.some((e) => e.k === 6))
    return siegeEnd(true, "Рубеж удержан");
  if (foes.length) return;
  r.xp += 10;
  r.ore++;
  r.gold += 3;
  let next = r.wave + 1;
  function boon(text, fn) {
    return btn(text, () => {
      fn();
      r.wave++;
      launchWave();
    });
  }
  show(
    "Передышка",
    "<p>Волна " +
      r.wave +
      "/5 пройдена · +10 опыта, +1 руда, +3 монеты</p><h3>Далее · " +
      (next === 5
        ? bosses[r.i]
        : packs[next - 1].map((k) => types[k][0]).join(" · ")) +
      "</h3><p>♥ " +
      Math.ceil(hero.hp) +
      " / " +
      hpMax() +
      " · До конца осады выберите одно усиление за волну.</p>" +
      boon("Перевязка · +38 здоровья", () => heal(38)) +
      boon("Напор · +15% урона", () => (r.boost += 0.15)) +
      boon(
        "Заряд · полная энергия и выносливость",
        () => (hero.en = hero.st = 100),
      ) +
      btn("Отступить", () => siegeEnd(false, "Отступление")),
    null,
    "Осада",
  );
}
function siegeEnd(win, cause) {
  let r = run,
    loss = "";
  if (win) {
    loot(Math.min(4, 2 + r.i));
    r.gold += 20;
    r.xp += 45;
    p.bag.push(...r.loot);
    let title = "Защитник • " + lands[r.i];
    if (!p.awards.includes(title)) p.awards.push(title);
  } else {
    loss =
      "Потеряно · " +
      r.gold +
      " монет, " +
      Math.ceil(r.ore / 2) +
      " руды, " +
      Math.ceil(r.xp / 2) +
      " опыта, вещей " +
      r.loot.length;
    r.ore = Math.floor(r.ore / 2);
    r.xp = Math.floor(r.xp / 2);
    r.gold = 0;
    r.loot = [];
  }
  p.xp += r.xp;
  p.gold += r.gold;
  p.ore += r.ore;
  while (p.xp >= need()) {
    p.xp -= need();
    p.level++;
  }
  p.pots[0] = Math.max(2, p.pots[0]);
  p.pots[1] = Math.max(1, p.pots[1]);
  save();
  show(
    win ? "Победа" : "Поражение",
    "<p>" +
      cause +
      " · Волна " +
      r.wave +
      "/5 · Побеждено " +
      r.kills +
      "</p><h3>Получено · " +
      r.gold +
      " монет, " +
      r.ore +
      " руды, " +
      r.xp +
      " опыта</h3>" +
      loss +
      r.loot.map(describe).join("") +
      btn("В убежище", home, true),
    null,
    "Осада",
  );
}
