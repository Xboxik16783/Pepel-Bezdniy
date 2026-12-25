// Permanent progression. Old ash1 saves inherit fresh defaults.
function ventButtons() {
  return (
    '<div class="row">' +
    btn("Герой", () => editor(false)) +
    btn("Тренировка", trainingMenu) +
    '</div><div class="row">' +
    btn("Осада", siegeMenu) +
    btn("Настройки", () => settings(home)) +
    "</div>"
  );
}
function editor(first = false) {
  let draft = p.look.slice();
  show(
    "Облик Каэла",
    '<div class="rack">' +
      viewer() +
      '<div><small>Поверните героя пальцем. Народ влияет на историю, но не меняет силу.</small><p id="origin"></p>' +
      lookOptions
        .map(
          ([name, ...values], j) =>
            '<label class="pick">' +
            name +
            '<select data-look="' +
            j +
            '">' +
            values
              .map(
                (v, i) =>
                  '<option value="' +
                  i +
                  '" ' +
                  (draft[j] === i ? "selected" : "") +
                  ">" +
                  v +
                  "</option>",
              )
              .join("") +
            "</select></label>",
        )
        .join("") +
      btn(
        first ? "Войти в убежище" : "Сохранить облик",
        () => {
          p.look = draft;
          save();
          home();
        },
        true,
      ) +
      "</div></div>",
    first ? null : home,
    "Мастерская • Облик",
  );
  function refresh() {
    $("origin").textContent = [
      "Я вырос на стенах Эйрдана. Здесь ещё помнят мой отряд.",
      "Мои предки слышали печати задолго до рассвета.",
      "Мать вынесла меня из огня. С той ночи на висках растут рога.",
    ][draft[0]];
    exhibit(null, draft);
  }
  screenUI.querySelectorAll("[data-look]").forEach(
    (el) =>
      (el.onchange = () => {
        draft[+el.dataset.look] = +el.value;
        refresh();
      }),
  );
  refresh();
}
function inspect(i, prev) {
  let on = worn(i.k) === i,
    after = { ...i, a: i.a + 1 },
    gold = 12 + 8 * i.a,
    ore = 2 + i.a;
  let diff = stat(i) - stat(worn(i.k)),
    preview = false;
  show(
    "Осмотр",
    '<div class="rack">' +
      viewer() +
      "<div>" +
      funds() +
      '<div class="work">На герое<br>' +
      describe(worn(i.k)) +
      "</div>" +
      describe(i) +
      "<p>Разница " +
      (diff > 0 ? "+" : "") +
      diff +
      "</p>" +
      (!on
        ? btn(
            "Экипировать",
            () => {
              p.gear[i.k] = p.bag.indexOf(i);
              save();
              inspect(i, prev);
            },
            true,
          )
        : "<p>◆ Надето</p>") +
      (i.a >= 6
        ? "Достигнут предел"
        : btn("До / после ковки", () => {
            preview = !preview;
            exhibit(preview ? after : i);
            $("stateView").textContent = preview ? "После ковки" : "До ковки";
          }) +
          '<small id="stateView">До ковки</small><div class="work">' +
          stat(i) +
          " → " +
          stat(after) +
          " · " +
          gold +
          " монет, " +
          ore +
          " руды</div>" +
          btn(
            "Улучшить",
            () => {
              p.gold -= gold;
              p.ore -= ore;
              i.a++;
              save();
              inspect(i, prev);
              toast("Закалено до +" + i.a);
            },
            true,
            p.gold < gold || p.ore < ore,
          )) +
      "</div></div>",
    prev,
  );
  exhibit(i);
}
const formulas = [
  ["Слиток", "Два куска руды дают один слиток", 2, 2, 0, 0, 3],
  ["Молот разборщика", "Разбор даёт на 1 руду больше навсегда", 9, 1, 1, 0, 4],
  ["Настой жизни", "Восстановление 48 здоровья", 3, 1, 0, 0, 5],
  ["Эфир", "Восстановление 65 энергии", 3, 1, 0, 0, 6],
  ["Меч заката", "", 12, 1, 1, 0, 0, 3, 1, 1],
  ["Топор праха", "", 15, 2, 1, 0, 0, 4, 1, 2],
  ["Парные иглы", "", 15, 1, 1, 0, 0, 5, 1, 0],
  ["Лёгкая кожа", "", 11, 1, 1, 0, 1, 0, 1, 4],
  ["Средняя кольчуга", "", 14, 2, 1, 0, 1, 1, 1, 3],
  ["Тяжёлые латы", "", 20, 1, 2, 1, 1, 2, 2, 4],
  ["Звезда", "", 22, 2, 2, 1, 2, 5, 2, 5],
  ["Клинок Миры", "", 28, 3, 2, 2, 0, 3, 3, 0],
  ["Печать Элиан", "", 27, 2, 2, 2, 2, 3, 3, 3],
  ["Доспех Воррена", "", 32, 3, 3, 3, 1, 2, 3, 2],
];
function forge() {
  show(
    "Кузница",
    funds() +
      "<small>Слитки × " +
      p.ingot +
      (p.tool ? " · Молот активен" : "") +
      "</small>" +
      btn("Рецепты и ковка", () => craft(0), true) +
      btn("Настои и чары", temper) +
      "<h3>Усиление экипировки</h3>" +
      [0, 1, 2]
        .map((k) => btn(describe(worn(k)), () => inspect(worn(k), forge)))
        .join("") +
      btn("Разбор и смена предметов", () => bag(forge)),
    home,
  );
}
function craft(index) {
  let [name, note, cost, ore, metal, stage, k, n, r, f] = formulas[index];
  let result = { k, n, r, f, a: 0 },
    locked = stage > p.open && !p.plans.includes(index);
  let full = (k === 4 && p.tool) || (k >= 5 && p.pots[k - 5] >= 6);
  show(
    "Рецепты и ковка",
    '<div class="rack">' +
      viewer() +
      '<div><select id="plans">' +
      formulas
        .map(
          ([title], j) =>
            '<option value="' +
            j +
            '" ' +
            (index === j ? "selected" : "") +
            ">" +
            title +
            "</option>",
        )
        .join("") +
      "</select>" +
      funds() +
      "<small>Слитки × " +
      p.ingot +
      '</small><div class="work">' +
      (note || describe(result) + "<br>На герое · " + describe(worn(k))) +
      "</div><p>Цена · " +
      cost +
      " монет · " +
      ore +
      " руды · " +
      metal +
      " слитков</p>" +
      (locked
        ? "Победите босса «" +
          bosses[stage - 1] +
          "» или получите доступ через наставника, если у него есть этот чертёж."
        : "") +
      btn(
        full ? "Запас полон" : "Создать",
        () => {
          p.gold -= cost;
          p.ore -= ore;
          p.ingot -= metal;
          if (k < 3) p.bag.push(result);
          else if (k === 3) p.ingot++;
          else if (k === 4) p.tool = true;
          else p.pots[k - 5]++;
          save();
          craft(index);
          sound(600, 0.3, 120);
          toast("Готово · " + name);
        },
        true,
        locked || full || p.gold < cost || p.ore < ore || p.ingot < metal,
      ) +
      btn("Открыть инвентарь", () => bag(() => craft(index))) +
      "</div></div>",
    forge,
  );
  $("plans").onchange = (e) => craft(+e.target.value);
  exhibit(result);
}
const disciplines = [
  "Закалка · +15 здоровья",
  "Работа ног · перезарядка рывка 0,9 вместо 1,15 с",
  "Стойка · парирование длится 0,5 вместо 0,39 с",
  "Поток · заклинания стоят 24 вместо 30 энергии",
  "Иней · заморозка длится 5 вместо 3 с",
  "Оберег · первый полученный удар в комнате слабее на 60%",
];
function studies() {
  show(
    "Обучение",
    funds() +
      disciplines
        .map((v, j) => {
          let cost = 8 + (j % 3) * 5,
            l = 1 + (j % 3),
            owned = p.drills.includes(j);
          return (
            (j % 3
              ? ""
              : "<h3>" +
                (!j ? "Физическая подготовка" : "Магия осколка") +
                "</h3>") +
            btn(
              v +
                "<small>" +
                (owned ? "Изучено" : "Уровень " + l + " · " + cost + " монет") +
                "</small>",
              () => {
                p.gold -= cost;
                p.drills.push(j);
                save();
                studies();
              },
              owned,
              owned || p.gold < cost || p.level < l,
            )
          );
        })
        .join(""),
    trainingMenu,
  );
}
function addChoices(j) {
  let panel = screenUI.querySelector("section"),
    id = j * 5 + p.open,
    recipe = 11 + j;
  let first = !p.gifts.includes(id);
  let text = [
    "«Могу переплавить осколки. Или научу тебя моей закалке».",
    "«Осколок отзывается на твоё дыхание. Могу показать тебе руну».",
    "«На стене не выжить без хороших лат. Хочешь мой чертёж?»",
  ][j];
  let phrase = (fn) => {
    let scroll = screenUI.scrollTop;
    fn();
    save();
    talk(j);
    screenUI.scrollTop = scroll;
  };
  let choices = first
    ? '<div class="work">' +
      text +
      "<p>Один выбор до следующей победы над новым боссом.</p>" +
      (!p.plans.includes(recipe) && p.open < formulas[recipe][5]
        ? btn("Изучить · " + formulas[recipe][0], () =>
            phrase(() => {
              p.plans.push(recipe);
              p.gifts.push(id);
              p.log.push("Получен чертёж · " + formulas[recipe][0]);
            }),
          )
        : "") +
      btn(["Взять слиток", "Принять 2 руды", "Взять 5 монет"][j], () =>
        phrase(() => {
          if (!j) p.ingot++;
          else if (j === 1) p.ore += 2;
          else p.gold += 5;
          p.gifts.push(id);
          p.log.push(
            [
              "Мира отдала слиток.",
              "Элиан поделилась рудой.",
              "Воррен выдал аванс.",
            ][j],
          );
        }),
      ) +
      "</div>"
    : "<p>" +
      [...p.log]
        .reverse()
        .find(
          (t) =>
            t.includes(formulas[recipe][0]) ||
            t.startsWith(["Мира", "Элиан", "Воррен"][j]),
        ) +
      "</p>";
  if (p.open >= formulas[recipe][5])
    choices = choices.replace(
      text,
      [
        "«Слиток ещё тёплый. Бери за край».",
        "«Руда из часовни успокоит осколок».",
        "«Гарнизон собрал тебе немного на припасы».",
      ][j],
    );
  panel
    .querySelector("p")
    .insertAdjacentHTML(
      "afterend",
      choices + (j === 2 ? btn("На тренировочную площадку", trainingMenu) : ""),
    );
}
