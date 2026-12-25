let keys = {},
  stick = { x: 0, y: 0 },
  stickId,
  attackId,
  last = 0,
  amb = 0;
function resetInput() {
  keys = {};
  stick = { x: 0, y: 0 };
  stickId = attackId = null;
}
function direction() {
  let x = stick.x + (keys.d || 0) - (keys.a || 0),
    y = stick.y + (keys.s || 0) - (keys.w || 0),
    l = Math.max(1, Math.hypot(x, y));
  return { x: x / l, y: y / l };
}
// Landscape phones and Telegram WebViews can report desktop-sized windows.
const touchControls = navigator.maxTouchPoints > 0 ||
  matchMedia("(pointer: coarse)").matches ||
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  /tgWebAppPlatform=(android|ios)/i.test(location.hash);
const tips = [
  "Двигайтесь стиком или WASD. Коснитесь подсказки, чтобы закрыть.",
  "Удерживайте меч / J рядом с врагом. Нажмите врага для выбора.",
  "Перед ударом жмите рывок / пробел или щит / F.",
  "Подойдите к сундуку и нажмите ◆ / E.",
  "Красное зелье / Q лечит. Синее / R даёт энергию.",
  "У ворот нажмите ◆ / E и выберите следующий узел.",
];
function tip() {
  if (!$("tip")) return;
  $("tip").hidden = p.tips >= 6;
  $("tip").textContent = (tips[p.tips] || "") + "　×";
}
function play() {
  unmount();
  mode = "fight";
  screenUI.dataset.page = "fight";
  resetInput();
  screenUI.innerHTML = "";
  back = pause;
  hud.innerHTML =
    '<div id="bars"></div><button id="pause" aria-label="Пауза">Ⅱ</button>'+(touchControls?'':'<button id="tip"></button>')+'<div id="stick"><i></i></div>';
  let layout = [
    ["j", "Удар", 1, 1, 0],
    [" ", "Рывок", 3, 0, 0],
    ["f", "Щит", 2, 2, 0],
    ["h", "Тяж.", 8, 1, 1],
    ["k", "Огонь", 4, 2, 1],
    ["l", "Лёд", 10, 0, 1],
    ["e", "Взять", 0, 0, 2],
    ["q", "Леч.", 5, 0, 2.45],
    ["r", "Энерг.", 6, 1, 2.45],
  ];
  for (let [key, name, id, x, y] of layout) {
    let b = document.createElement("button");
    b.className = "key";
    if(key==="q"||key==="r") b.setAttribute("aria-label",key==="q"?"Зелье здоровья":"Зелье энергии");
    b.id = "key" + (key === " " ? "space" : key);
    b.innerHTML = icon(id) + name + "<em></em>";
    b.style.cssText =
      (key === "q" || key === "r" ? "left" : "right") +
      ":calc(8px + var(--gap)*" +
      x +
      ");bottom:calc(var(--base) + var(--gap)*" +
      y +
      ")";
    if (key === "j") b.style.background = "#902d23";
    if (key === "q" || key === "r")
      b.querySelector("svg").style.stroke = key === "q" ? "#ff7766" : "#75dfff";
    b.onpointerdown = (e) => {
      if (mode !== "fight") return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      b.classList.add("pressed");
      if (key === "j") {
        keys.j = 1;
        attackId = e.pointerId;
      }
      act(key);
    };
    b.onlostpointercapture = (e) => {
      b.classList.remove("pressed");
      if (e.pointerId === attackId) {
        keys.j = 0;
        attackId = null;
      }
    };
    hud.append(b);
  }
  $("pause").onclick = pause;
  if (!touchControls) $("tip").onclick = () => {
    p.tips++;
    tip();
  };
  tip();
  let el = $("stick");
  function drag(e) {
    if (e.pointerId !== stickId) return;
    let b = el.getBoundingClientRect(),
      x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2,
      l = Math.max(b.width * 0.28, Math.hypot(x, y));
    stick = { x: x / l, y: y / l };
    el.firstChild.style.transform =
      "translate(" + stick.x * 55 + "%," + stick.y * 55 + "%)";
  }
  el.onpointerdown = (e) => {
    stickId = e.pointerId;
    el.setPointerCapture(stickId);
    drag(e);
  };
  el.onpointermove = drag;
  el.onlostpointercapture = () => {
    stickId = null;
    stick = { x: 0, y: 0 };
    el.firstChild.style.transform = "";
  };
  updateHUD();
}
function updateHUD() {
  let h = hero,
    r = run,
    e = nearest();
  $("keye").childNodes[1].nodeValue = chest
    ? "Взять"
    : r.clear
      ? "Выход"
      : "Цель";
  let goal = chest
    ? (touchControls ? "◆ Объект" : "◆ Объект · E")
    : r.clear
      ? (touchControls ? "↑ К воротам" : "↑ К воротам · E")
      : foes.some((a) => a.k === 7)
        ? "Разбейте печати"
        : "Уничтожьте врагов";
  let bars = $("bars");
  if (!bars.firstChild)
    bars.innerHTML =
      tile(11) +
      '<div id="vitals">' +
      ["♥", "✦", "◈"]
        .map(
          (symbol) =>
            '<div class="bar"><i></i><span>' + symbol + "</span><b></b></div>",
        )
        .join("") +
      '</div><div id="mission"></div><small id="enemy"></small>';
  [h.hp, h.st, h.en].forEach((v, j) => {
    let row = $("vitals").children[j];
    row.firstChild.style.width = clamp((v / (j ? 100 : hpMax())) * 100) + "%";
    row.lastChild.textContent = Math.ceil(v) + (j ? "" : " / " + hpMax());
  });
  $("mission").textContent =
    r.step +
    1 +
    "/6 · " +
    goal +
    (r.combo ? " ×" + r.combo : "") +
    " " +
    h.ail +
    (h.guard || h.inv > 0.6 ? " ◇" : "");
  $("enemy").textContent = e
    ? e.name + " · " + Math.ceil(e.hp) + " · " + e.weak
    : "";
  if (r.practice)
    $("mission").textContent =
      exerciseGoal(r.practice) +
      " · " +
      Math.ceil((r.practice.j === 5 ? 30 : 90) - clock) +
      " с";
  if (r.wave)
    $("mission").textContent =
      "Волна " +
      r.wave +
      "/5 · Враги " +
      foes.length +
      (r.combo ? " · ×" + r.combo : "");
  if (e?.elite)
    $("enemy").textContent = e.name + " · круговой удар · " + Math.ceil(e.hp);
  bars.classList.toggle("hurt", cfg.flash && h.hit > 0);
  for (let [id, k] of [
    ["space", "roll"],
    ["f", "par"],
    ["k", "k"],
    ["l", "l"],
  ])
    $("key" + id).lastChild.textContent = h[k] > 0 ? h[k].toFixed(1) : "";
  $("keyq").childNodes[1].nodeValue = (touchControls ? "× " : "Q ") + p.pots[0];
  $("keyr").childNodes[1].nodeValue = (touchControls ? "× " : "R ") + p.pots[1];
  if (
    !touchControls && p.tips < 6 &&
    [
      Math.hypot(h.x, h.y - 115) > 35,
      r.combo > 0,
      h.roll || h.par || chest,
      chest === false && r.clear,
      r.step > 0 || h.y < -85,
      r.step > 0,
    ][p.tips]
  ) {
    p.tips++;
    tip();
  }
}
canvas.onpointerdown = (e) => {
  if (mode !== "fight") return;
  const bounds=e.currentTarget.getBoundingClientRect();
  const x=e.clientX-bounds.left, y=e.clientY-bounds.top;
  target = !renderer ? simplePick({clientX:x,clientY:y}) : pickEnemy(x,y);
};
function key(e) {
  return (
    {
      ArrowUp: "w",
      ArrowDown: "s",
      ArrowLeft: "a",
      ArrowRight: "d",
      Space: " ",
    }[e.code] || e.code.replace("Key", "").toLowerCase()
  );
}
window.onkeydown = (e) => {
  if (e.repeat) return;
  if (e.code === "Escape") {
    back?.();
    return;
  }
  if (mode !== "fight") return;
  e.preventDefault();
  keys[key(e)] = 1;
  act(key(e));
};
window.onkeyup = (e) => (keys[key(e)] = 0);
window.onblur = () => {
  if (mode === "fight") pause();
};
document.onvisibilitychange = () => {
  if (document.hidden) window.onblur();
};
let nextHUD = 0;
function frame(t) {
  let dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  monitorQuality(dt);
  if (mode === "fight") {
    step(dt);
    if (mode === "fight" && t > nextHUD) {
      updateHUD();
      nextHUD = t + 90;
    }
    if (mode === "fight" && t > amb) {
      let f = [60, 124, 88, 45][run.i];
      sound(f, 2.7, f * (0.62 + Math.random() * 0.6), "sine", 0.12);
      amb = t + 1600;
    }
  }
  render(t / 1000);
  requestAnimationFrame(frame);
}
load();
scaleUI();
window.onresize = resize;
initWorld()
  .then(() => {
    menu();
    requestAnimationFrame(frame);
  })
  .catch(fallback);
