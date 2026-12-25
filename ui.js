let actions = [],
  back,
  filter = 0,
  sort = 0;
const paths = [
  "M12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9Z",
  "M3 21 19 5M14 4 21 3 20 10 9 18 6 15ZM3 12 12 21",
  "M12 2 21 6 20 15 12 22 4 15 3 6ZM12 6V17M7 10H17",
  "M6 3 15 12 6 21M14 5 21 12 14 19",
  "M13 2 4 14H11L10 22 20 9H13Z",
  "M12 2Q-3 18 12 22Q27 18 12 2ZM8 15H16M12 11V19",
  "M5 2H19V6H5ZM7 6V10Q-3 22 12 22Q27 22 17 10V6M5 15H19",
  "M4 4H20V20H4ZM8 12H16M12 8V16",
  "M4 19 17 6M8 4Q17 3 21 13L16 17 7 8Z",
  "M4 5H20M4 12H20M4 19H20M9 2V8M15 9V15M8 16V22",
  "M12 2 20 8 18 19 12 22 6 19 4 8ZM7 10 12 6 17 10 12 18Z",
];
const icon = (i) =>
  '<svg viewBox="0 0 24 24"><path d="' + paths[i] + '"/></svg>';
function btn(label, fn, hot = false, off = false) {
  return (
    '<button class="' +
    (hot ? "hot" : "") +
    '" ' +
    (off ? "disabled" : "") +
    ' data-id="' +
    (actions.push(fn) - 1) +
    '">' +
    label +
    "</button>"
  );
}
screenUI.onclick = (e) => {
  let el = e.target.closest("button");
  if (el && !el.disabled) {
    sound(310, 0.06);
    actions[el.dataset.id]?.();
  }
};
function show(title, body, prev, tag = "Эйрдан") {
  $("toast").textContent = "";
  mode = title;
  back = prev;
  resetInput();
  hud.innerHTML = "";
  screenUI.className = title === "Меню" ? "menu" : "";
  screenUI.innerHTML =
    "<section>" +
    (title === "Меню"
      ? ""
      : '<div class="tag">' + tag + "</div><h2>" + title + "</h2>") +
    body +
    (prev ? btn("‹　Назад", prev) : "") +
    "</section>";
  screenUI.dataset.page = title;
  decorate(title);
  mountHall(title);
  screenUI.scrollTop = 0;
  const previous = actions;
  actions = [];
  for (let b of screenUI.querySelectorAll("[data-id]"))
    b.dataset.id = actions.push(previous[b.dataset.id]) - 1;
}
function menu() {
  run = null;
  actions = [];
  show(
    "Меню",
    '<svg class="sigil" viewBox="0 0 80 80"><circle cx="40" cy="39" r="25" stroke="#da4625"/><path d="M40 1 47 34 40 77 33 34Z M10 22 40 50 70 22 40 62Z M20 5 40 28 60 5" /></svg><h1>ПЕПЕЛ<br>БЕЗДНЫ</h1><div class="rule">◆</div><nav>' +
      btn(icon(3) + "Продолжить", home, saved, !saved) +
      btn(
        icon(1) + "Новая игра",
        () => {
          if (saved && !confirm("Заменить сохранение?")) return;
          p = fresh();
          save();
          show(
            "Чёрный рассвет",
            "<p>Печати Эйрдана рухнули. Из всего отряда уцелел один охотник.</p><h3>Сестра Элиан</h3>Осколок в твоей груди бьётся вместо сердца.<h3>Каэл</h3>Значит, у меня ещё есть время.<h3>Воррен</h3>В деревне видели Палача. Возьми мой топор, если меч слишком лёгок." +
              btn("Создать героя", () => editor(true), true),
          );
        },
        !saved,
      ) +
      btn(icon(9) + "Настройки", () => settings(menu)) +
      "</nav>",
  );
}
function settings(prev) {
  show(
    "Настройки",
    '<label>Громкость <span id="vol">' +
      cfg.volume +
      '</span>%<input type="range" value="' +
      cfg.volume +
      '" oninput="cfg.volume=+this.value;$(\'vol\').textContent=this.value;sound(400)"></label><label>Размер интерфейса <select onchange="cfg.size=+this.value;scaleUI()">' +
      [90, 100, 115]
        .map(
          (v) =>
            "<option " +
            (v === cfg.size ? "selected" : "") +
            ' value="' +
            v +
            '">' +
            v +
            "%</option>",
        )
        .join("") +
      "</select></label>" +
      ["shake", "flash"]
        .map(
          (k, j) =>
            '<label><input type="checkbox" ' +
            (cfg[k] ? "checked" : "") +
            ' onchange="cfg.' +
            k +
            '=this.checked"> ' +
            ["Тряска камеры", "Вспышки"][j] +
            "</label>",
        )
        .join("") +
      btn("Сбросить сохранение", () => {
        if (confirm("Удалить весь прогресс?")) {
          try {
            localStorage.removeItem("ash1");
          } catch {}
          p = fresh();
          saved = false;
          menu();
        }
      }),
    () => {
      try {
        localStorage.ashOptions = JSON.stringify(cfg);
      } catch {}
      prev();
    },
  );
}
function scaleUI() {
  document.documentElement.style.fontSize = cfg.size + "%";
}
function funds() {
  return (
    "<p>◈ " +
    p.gold +
    " монет　⚒ " +
    p.ore +
    " руды　✧ " +
    (p.level - 1 - p.trees[p.build].length) +
    " очк.</p>"
  );
}
function home() {
  run = null;
  actions = [];
  save();
  show(
    "Убежище",
    "<b>Каэл　•　Ур. " +
      p.level +
      "</b>　" +
      p.xp +
      " / " +
      need() +
      ' опыта<meter value="' +
      p.xp +
      '" max="' +
      need() +
      '"></meter>' +
      funds() +
      "<small>♥ " +
      hpMax() +
      "　⚔ " +
      power() +
      "　Защита " +
      stat(worn(1)) +
      "% · " +
      [...new Set(p.gear.map((j) => perks[p.bag[j].f]).filter(Boolean))].join(
        " · ",
      ) +
      "</small>" +
      btn(icon(0) + "　Карта заданий", mapUI, true) +
      '<div class="row">' +
      btn("Кузница", forge) +
      btn("Алтарь", altar) +
      '</div><div class="row">' +
      btn("Инвентарь", bag) +
      btn("Дневник", journal) +
      '</div><div class="row">' +
      ["Мира", "Элиан", "Воррен"]
        .map((n, j) =>
          btn(
            '<svg viewBox="0 0 30 30"><path fill="' +
              ["#82392a", "#5e6c87", "#69533b"][j] +
              '" d="M2 28L5 20 11 17 7 10 9 4 15 1 21 4 23 10 19 17 25 20 28 28Z"/><path d="M6 ' +
              (7 + j * 2) +
              'H24M15 18V27"/></svg><br>' +
              n,
            () => talk(j),
          ),
        )
        .join("") +
      "</div>" +
      ventButtons() +
      btn("Главное меню", menu),
    null,
    "Последний бастион",
  );
}
function talk(j) {
  show(
    ["Мира", "Сестра Элиан", "Воррен"][j],
    "<p>" +
      [
        [
          "Пепел забивает ножны. Принеси руду, укреплю кромку.",
          "Топор Палача ещё горячий.",
          "Из реликвии течёт морская соль.",
          "Корни проросли сквозь сталь.",
          "Пора ковать плуги.",
        ],
        [
          "Твой пульс звучит дважды.",
          "Осколок впитал огонь.",
          "Ты дышал под водой, Каэл.",
          "Я слышу голос Нокса в твоей груди.",
          "Сердце снова твоё.",
        ],
        [
          "Знак ! — парируй перед самым ударом. От крупных зон уходи рывком. Стража бей тяжёлым.",
          "За воротами крипты ждёт епископ.",
          "Споры боятся огня.",
          "Разбей две печати, когда откроется Разлом.",
          "Контракты ещё есть, охотник.",
        ],
      ][j][p.open] +
      "</p>" +
      btn(
        ["В кузницу", "К алтарю", "К заданиям"][j],
        [forge, altar, mapUI][j],
        true,
      ),
    home,
  );
  addChoices(j);
}
function journal() {
  show(
    "Дневник",
    "<h3>Записки</h3>" +
      p.log.map((v) => "<p>" + v + "</p>").join("") +
      "<h3>Достижения</h3>" +
      p.awards.join(" · ") +
      "<p>Контракты в любой области повторяются. За победу без зелий и босса быстрее 60 с дают по 12 монет.</p>" + (touchControls ? "" : "<p>Левый стик / WASD · J серия · H тяжёлый · F парирование · пробел рывок · K огонь · L лёд · E действие · Q/R зелья · Esc пауза.</p>"),
    home,
  );
}
function mapUI() {
  show(
    "Карта заданий",
    btn("Осада • 5 волн", siegeMenu, true) +
      lands
        .map(
          (l, i) =>
            '<div class="card"><b>' +
            l +
            "</b><small>" +
            ["Легко", "Средне", "Трудно", "Беспощадно"][i] +
            " · Ур. " +
            (1 + i * 2) +
            " · " +
            missions[i] +
            "</small>" +
            (i > p.open
              ? "⚿ Победите босса «" + bosses[i - 1] + "»"
              : btn(
                  i < p.open ? "Повторить контракт" : "Выбрать задание",
                  () => brief(i),
                  i === p.open,
                )) +
            "</div>",
        )
        .join(""),
    home,
  );
}
function brief(i) {
  show(
    lands[i],
    "<p>" +
      missions[i] +
      " • Цель — " +
      bosses[i] +
      "</p>Награда за босса · " +
      (30 + i * 10) +
      " монет, " +
      (60 + i * 20) +
      " опыта и предмет.<p>Опасность повышает здоровье и урон врагов на 30%, даёт ещё 25 монет и +1 к редкости трофея.</p><p>Без зелий / босс за минуту · по 12 монет</p>" +
      btn("Обычный поход", () => start(i, 0), true) +
      btn("Повышенная опасность", () => start(i, 1)) +
      btn("Подготовить снаряжение", () => bag(() => brief(i))),
    mapUI,
  );
}
function describe(i) {
  return (
    '<b style="color:' +
    colors[i.r] +
    '">' +
    names[i.k][i.n] +
    " +" +
    i.a +
    "</b><small>" +
    rarity[i.r] +
    " · " +
    ["Урон", "Защита %", "Энергия/с"][i.k] +
    " " +
    stat(i) +
    (i.k === 0
      ? " · " + ["средний", "медленный", "быстрые"][i.n % 3]
      : i.k === 1
        ? " · скорость " + [110, 100, 90][i.n] + "%"
        : "") +
    (i.f >= 0 ? " · " + perks[i.f] : "") +
    "</small>"
  );
}
function bag(prev = home) {
  let refresh = () => bag(prev);
  show(
    "Инвентарь",
    '<div class="row">' +
      btn("‹ " + kinds[filter] + " ›", () => {
        filter = (filter + 1) % 4;
        refresh();
      }) +
      btn(sort ? "По силе" : "По редкости", () => {
        sort = 1 - sort;
        refresh();
      }) +
      "</div>" +
      funds() +
      (filter === 3
        ? "Здоровье × " + p.pots[0] + " · Энергия × " + p.pots[1]
        : p.bag
            .map((i, j) => ({ i, j }))
            .filter((v) => v.i.k === filter)
            .sort((a, b) => (sort ? stat(b.i) - stat(a.i) : b.i.r - a.i.r))
            .map(
              ({ i, j }) =>
                '<div class="card">' +
                describe(i) +
                btn("Осмотреть", () => inspect(i, refresh)) +
                (worn(filter) === i
                  ? "◆ Надето"
                  : "Δ " +
                    (stat(i) - stat(worn(filter))) +
                    '<div class="row">' +
                    btn(
                      "Надеть",
                      () => {
                        p.gear[filter] = j;
                        save();
                        refresh();
                      },
                      true,
                    ) +
                    btn("Разбор +" + (1 + i.r + Number(p.tool)), () => {
                      if (confirm("Разобрать предмет на руду?")) {
                        p.ore += 1 + i.r + Number(p.tool);
                        p.bag.splice(j, 1);
                        p.gear = p.gear.map((v) => (v > j ? v - 1 : v));
                        save();
                        refresh();
                      }
                    }) +
                    "</div>") +
                "</div>",
            )
            .join("")) +
      btn("Сменить категорию", () => {
        filter = (filter + 1) % 4;
        refresh();
      }),
    prev,
  );
}
function temper() {
  function buy(label, c, m, fn, off = false) {
    return btn(
      label + " · " + c + " ◈ " + m + " ⚒",
      () => {
        p.gold -= c;
        p.ore -= m;
        fn();
        save();
        temper();
      },
      false,
      off || p.gold < c || p.ore < m,
    );
  }
  show(
    "Настои и чары",
    funds() +
      p.skills
        .map((v, j) =>
          buy(
            ["Пламя", "Лёд"][j] + " " + v + "/5 · +20% урона",
            18 + v * 8,
            3,
            () => p.skills[j]++,
            v >= 5,
          ),
        )
        .join("") +
      p.pots
        .map((v, j) =>
          buy(
            ["Здоровье", "Энергия"][j] + " × " + v + " / 6",
            6,
            0,
            () => p.pots[j]++,
            v >= 6,
          ),
        )
        .join(""),
    forge,
  );
}
function altar() {
  let a = p.trees[p.build];
  show(
    "Алтарь",
    funds() +
      '<div class="row">' +
      p.trees
        .map((_, j) =>
          btn(
            "Набор " + (j + 1),
            () => {
              p.build = j;
              save();
              altar();
            },
            p.build === j,
          ),
        )
        .join("") +
      "</div><small>Шаг стоит 1 очко. Внутри ветви идите сверху вниз.</small>" +
      talents
        .map(
          (t, j) =>
            (j % 4
              ? ""
              : "<h3>" + ["Клинок", "Осколок", "Выживание"][j / 4] + "</h3>") +
            btn(
              (has(j) ? "◆ " : "◇ ") + t,
              () => {
                a.push(j);
                save();
                altar();
              },
              has(j),
              has(j) || a.length >= p.level - 1 || !!(j % 4 && !has(j - 1)),
            ),
        )
        .join("") +
      btn("Вернуть очки набора", () => {
        a.length = 0;
        save();
        altar();
      }),
    home,
  );
}
function pause() {
  show(
    "Пауза",
    lands[run.i] +
      " · " +
      run.room +
      btn("Продолжить", play, true) +
      btn("Настройки", () => settings(pause)) +
      btn(run.practice ? "Закончить упражнение" : "Покинуть поход", () => {
        if (run.practice) return exerciseEnd(false, "Остановлено");
        if (confirm("Уйти с половиной руды?")) finish(false, "Отступление");
      }),
  );
}

function tile(n) {
  return (
    '<span aria-hidden="true" class="tile" style="background-position:' +
    ((n % 4) * 100) / 3 +
    "% " +
    (Math.floor(n / 4) * 100) / 3 +
    '%"></span>'
  );
}
function decorate(title) {
  let panel = screenUI.firstChild,
    buttons = panel.querySelectorAll("button");
  if (title === "Настройки")
    panel
      .querySelector("label")
      .insertAdjacentHTML(
        "beforebegin",
        '<label>Качество графики<select onchange="setQuality(+this.value)">' +
          ["Низкое", "Среднее", "Высокое"]
            .map(
              (t, i) =>
                '<option value="' +
                i +
                '" ' +
                (quality === i ? "selected" : "") +
                ">" +
                t +
                "</option>",
            )
            .join("") +
          "</select></label>",
      );
  if (title === "Убежище") {
    panel.querySelector("h2").insertAdjacentHTML("afterend", tile(11));
    [14, 12, 13, 5, 15, 8, 9, 10].forEach((n, j) => {
      let b = buttons[j];
      b.classList.add("zone");
      b.innerHTML = tile(n) + "<span>" + b.textContent.trim() + "</span>";
    });
  }
  if (title === "Карта заданий" || title === "Инвентарь") {
    panel.querySelectorAll(".card").forEach((card, j) => {
      card.insertAdjacentHTML(
        "afterbegin",
        tile(title === "Инвентарь" ? 4 + filter : j),
      );
      if (card.textContent.includes("Надето")) card.classList.add("equipped");
      if (title === "Инвентарь") {
        card.tabIndex = 0;
        card.onclick = () => {
          panel.querySelector(".selected")?.classList.remove("selected");
          card.classList.add("selected");
        };
      }
    });
  }
  if (title === "Инвентарь") {
    panel
      .querySelector("h2")
      .insertAdjacentHTML(
        "afterend",
        '<div class="slots">' +
          [0, 1, 2, 3]
            .map(
              (k) =>
                '<button class="' +
                (k === filter ? "equipped" : "") +
                '" data-slot="' +
                k +
                '">' +
                tile(4 + k) +
                kinds[k] +
                "</button>",
            )
            .join("") +
          "</div>",
      );
    let prev = back;
    panel.querySelectorAll("[data-slot]").forEach(
      (b) =>
        (b.onclick = (e) => {
          e.stopPropagation();
          filter = +b.dataset.slot;
          bag(prev);
        }),
    );
    if (filter < 3)
      panel
        .querySelector(".card")
        ?.insertAdjacentHTML(
          "beforebegin",
          '<div class="compare">Сейчас на Каэле · ' +
            describe(worn(filter)) +
            "</div>",
        );
  }
  if (title === "Алтарь") {
    let tree = document.createElement("div");
    tree.className = "paths";
    let heads = [...panel.querySelectorAll("h3")];
    heads[0].before(tree);
    for (let head of heads) {
      let wrap = document.createElement("div"),
        line = document.createElement("div");
      line.className = "branch";
      for (let j = 0; j < 4; j++) line.append(head.nextElementSibling);
      wrap.append(head, line);
      tree.append(wrap);
    }
  }
  let i = lands.indexOf(title);
  if (i >= 0) panel.insertAdjacentHTML("afterbegin", tile(i));
  if (
    ["Мира", "Сестра Элиан", "Воррен", "Кузница", "Алтарь", "Дневник"].includes(
      title,
    )
  )
    panel.insertAdjacentHTML(
      "afterbegin",
      tile(
        [8, 9, 10, 12, 13, 15][
          [
            "Мира",
            "Сестра Элиан",
            "Воррен",
            "Кузница",
            "Алтарь",
            "Дневник",
          ].indexOf(title)
        ],
      ),
    );
  if (title === "Победа" || title === "Поражение")
    panel
      .querySelector("h2")
      .insertAdjacentHTML(
        "beforebegin",
        '<div class="laurel">' + icon(title === "Победа" ? 1 : 2) + "</div>",
      );
}
