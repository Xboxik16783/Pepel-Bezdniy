const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const types = [
  ["Бесёнок", 32, 8, 82, 39, "лёд"],
  ["Копейщик", 57, 14, 52, 108, "ближний бой"],
  ["Страж", 86, 18, 34, 56, "тяжёлый удар"],
  ["Охотник", 49, 12, 69, 48, "огонь"],
  ["Ритуалист", 48, 9, 38, 195, "клинок"],
  ["Взрывная тварь", 27, 15, 72, 44, "лёд"],
  ["", 625, 18, 45, 180, "парирование"],
  ["Печать", 45, 0, 0, 0, "клинок"],
  ["Кокон", 28, 0, 0, 0, "огонь"],
];
function spawn(k, x, y, elite = false) {
  if (foes.length >= 10) return;
  let [name, hp, dmg, speed, reach, weak] = types[k];
  hp = Math.round(
    hp * (1 + 0.42 * run.i) * (1 + 0.3 * run.hard) * (elite ? 2.2 : 1),
  );
  foes.push({
    k,
    x,
    y,
    elite,
    name: elite ? "Элитный " + name : k === 6 ? bosses[run.i] : name,
    hp,
    max: hp,
    dmg: dmg * (1 + 0.27 * run.i) * (1 + 0.3 * run.hard) * (elite ? 1.3 : 1),
    speed,
    reach,
    weak,
    face: 1,
    dx: 0,
    dy: 1,
    cd: k === 8 ? 4 : 0.65,
    stun: 0,
    hit: 0,
    phase: 1,
    seq: 0,
    hide: 0,
    burn: 0,
    frost: 0,
  });
}
function move(a, x, y) {
  let nx = clamp(a.x + x, -166, 166),
    ny = clamp(a.y + y, -176, 180);
  for (let b of rocks) {
    if (Math.hypot(nx - b.x, ny - b.y) < 31) {
      if (Math.abs(nx - b.x) > Math.abs(ny - b.y)) nx = a.x;
      else ny = a.y;
    }
  }
  a.x = nx;
  a.y = ny;
}
function effect(a, color, label = "") {
  fx.push({ x: a.x, y: a.y, color, label, t: 0.55 });
  if (fx.length > 36) fx.shift();
}
function heal(n) {
  hero.hp = Math.min(hpMax(), hero.hp + n * (has(10) ? 1.5 : 1));
  effect(hero, "#83ffb8", "+" + Math.round(n * (has(10) ? 1.5 : 1)));
  sound(320, 0.3, 660);
}
function strike(e, v, kind) {
  if (e.hp <= 0) return;
  let q = run.practice;
  if (q && kind === q.current && !q.scored) {
    q.scored = true;
    q.hits++;
    q[{ j: "light", h: "heavy", k: "fire", l: "ice" }[kind]]++;
  }
  let h = hero,
    behind = (h.x - e.x) * e.dx + (h.y - e.y) * e.dy < 0,
    crit = Math.random() < 0.08 + 0.18 * has(3);
  if (e.k === 6 && foes.some((q) => q.k === 7 && q.hp > 0))
    return effect(e, "#dc99ff", "Печати!");
  if (e.k === 2 && !behind && !e.stun && kind === "j") v *= 0.28;
  if (behind || e.stun > 0) v *= 1.45;
  if (
    (kind === "l" && [0, 5].includes(e.k)) ||
    (kind === "k" && [3, 8].includes(e.k)) ||
    (kind === "h" && e.k === 2) ||
    (kind === "j" && [1, 4, 7].includes(e.k))
  )
    v *= 1.45;
  if (crit) {
    v *= 1.7;
    if (perk(0)) heal(5);
  }
  if (kind === "h" && (e.k !== 6 || run.i === 2)) e.stun = 0.7 + 0.6 * perk(2);
  if (kind === "k") e.burn = 3;
  if (kind === "l") e.frost = p.drills.includes(4) ? 5 : 3;
  v = Math.ceil(v * run.boost);
  if (e.k === 6 && run.i === 3 && e.phase < 3)
    v = Math.min(v, e.hp - Math.floor(e.max * (e.phase === 1 ? 0.67 : 0.31)));
  e.hp -= Math.max(0, v);
  e.hit = 0.14;
  run.combo++;
  run.timer = 4;
  effect(
    e,
    kind === "l" ? "#8ffaff" : kind === "k" ? "#ff8a32" : "#ffe9b7",
    (crit ? "✦ " : "") + v,
  );
  sound(130);
  if (e.hp <= 0) {
    run.kills++;
    run.gold += 2;
    run.ore += 1;
    run.xp += Math.round(
      (e.elite ? 35 : 12) * (1 + Math.min(0.5, run.combo * 0.04)),
    );
    h.en = clamp(h.en + 8 + 22 * has(5));
    if (e.elite) {
      loot(2 + run.hard);
      run.elite = true;
    }
  }
}
function act(code) {
  if (mode !== "fight") return;
  let h = hero,
    u = direction();
  if (code === "e") {
    if (!chest && !run.clear) {
      let j = foes.indexOf(target);
      target = foes[(j + 1) % foes.length];
      return;
    }
    return interact();
  }
  if (code === "q" || code === "r") {
    let j = +(code === "r");
    if (h.drink) return;
    if (!p.pots[j]) return toast("Зелья закончились");
    if (j ? h.en >= 100 : h.hp >= hpMax()) return toast("Запас полон");
    p.pots[j]--;
    run.used++;
    h.drink = 0.65;
    if (j) {
      h.en = clamp(h.en + 65);
      sound(550);
    } else heal(48);
    return;
  }
  if (code === " " && !h.roll && h.st >= 23) {
    h.st -= 23;
    if (run.practice) {
      let q = run.practice;
      q.rolls++;
      if (zones.some((z) => z.t <= 0.36 && dist(h, z) < z.r)) q.correct++;
    }
    h.roll = p.drills.includes(1) ? 0.9 : 1.15;
    h.inv = Math.max(h.inv, 0.36);
    h.dash = 0.22;
    h.vx = u.x || u.y ? u.x : -h.face;
    h.vy = u.y;
    if (has(7)) h.slow = 1;
    sound(440, 0.19, 40, "sine");
    return;
  }
  if (code === "f" && !h.par && h.st >= 12) {
    h.st -= 12;
    if (run.practice) run.practice.guards++;
    h.guard = p.drills.includes(2) ? 0.5 : 0.39;
    h.par = 1.05;
    sound(760);
    return;
  }
  if (!["j", "h", "k", "l"].includes(code) || h.cd > 0) return;
  let e = nearest();
  if (!e) return;
  let d = dist(e, h);
  h.face = Math.sign(e.x - h.x) || h.face;
  if (code === "k" || code === "l") {
    let energyCost = p.drills.includes(3) ? 24 : 30;
    if (h[code] || h.en < energyCost) return;
    markSwing(code);
    h.en -= energyCost;
    h[code] = 4;
    h.cd = 0.27;
    h.magic = code;
    h.swing = 0.32;
    for (let a of foes)
      if (dist(a, h) < 146)
        strike(
          a,
          power() *
            (code === "k" ? 2.2 : 1.6) *
            (1 +
              0.3 * has(4) +
              0.25 * perk(5) +
              0.2 * p.skills[+(code === "l")]),
          code,
        );
    sound(860, 0.35, 70, "sine");
    return;
  }
  if (code === "h") {
    if (h.st < 26) return;
    markSwing(code);
    h.st -= 26;
    h.cd = 0.79;
    h.pending = 0.3;
    return;
  }
  h.magic = "";
  markSwing("j");
  h.swing = 0.19;
  h.cd = [0.34, 0.46, 0.24][worn(0).n % 3] * (has(0) ? 0.8 : 1);
  sound(245, 0.11, 45);
  if (d <= 79) {
    strike(e, power() * (has(2) && run.combo % 4 === 3 ? 2 : 1), "j");
    h.en = clamp(h.en + 5);
  }
}
function nearest() {
  let live = foes.filter((e) => e.hp > 0);
  return target && live.includes(target)
    ? target
    : live.sort((a, b) => dist(a, hero) - dist(b, hero))[0];
}
const effects = ["Огонь", "Мороз", "Яд", "Проклятие", "Кровотечение"],
  tints = ["#ff642e", "#51ceff", "#a0ed56", "#d67bff", "#ff4256"];
function hurt(n, cause, status = -1) {
  let h = hero;
  if (h.inv > 0) return;
  n = Math.ceil(
    n * (1 - stat(worn(1)) / 100) * (h.ail === "Проклятие" ? 1.3 : 1),
  );
  if (!run.ward && p.drills.includes(5)) {
    n = Math.ceil(n * 0.4);
    run.ward = true;
    effect(h, "#96faff", "Оберег");
  }
  h.hp -= n;
  h.inv = 0.48;
  h.hit = 0.2;
  run.combo = 0;
  shake = 0.16;
  effect(h, "#ff8771", "−" + n);
  sound(100, 0.24, 23, "sawtooth");
  if (status >= 0) {
    h.ail = effects[status];
    h.dot = 3;
    h.tick = 1;
  }
  if (h.hp <= 0 && has(11) && !run.last && Math.random() < 0.4) {
    run.last = true;
    h.hp = 10;
  }
  if (h.hp <= 0) return finish(false, "Причина — " + cause);
  if (h.hp < hpMax() * 0.25 && has(6) && !run.shield) {
    run.shield = true;
    h.inv = 4;
    toast("Осколок · щит на 4 с");
  }
}
function zone(src, x, y, r, t, status, w = 0, height = 0, label = "") {
  if (zones.length < 32)
    zones.push({
      src,
      x,
      y,
      r,
      t,
      max: t,
      status,
      w,
      height,
      label: label || src?.name || "Ловушка",
    });
}
function attack(e) {
  let h = hero,
    i = run.i,
    n = e.seq++,
    k = e.k;
  e.cd = 1.85;
  if (e.elite && n % 2) {
    zone(e, e.x, e.y, 96, 0.92, 3);
    return;
  }
  if (k === 6) {
    sound(90, 0.65, 185, "sawtooth", 0.12);
    e.cd = 2.25 - e.phase * 0.22;
    if (i === 0) {
      if (n % 2) zone(e, e.x, e.y, 115, 1, 0, 0, 0, "Волна");
      else zone(e, h.x, h.y, 56, 0.82, 4, 0, 0, "Топор");
      if (e.phase > 1) zone(e, h.x, 0, 0, 1.12, 0, 38, 370, "Трещина");
    }
    if (i === 1) {
      zone(e, h.x, h.y, 59, 1, 1, 0, 0, "Потоп");
      zone(e, 0, h.y, 0, 0.83, 1, 360, 28, "Лезвие");
      if (n % 4 === 2) {
        spawn(0, -110, -110);
        spawn(0, 110, -110);
      }
      if (e.phase === 2)
        zone(e, n % 2 ? 90 : -90, 0, 0, 1.3, 1, 175, 370, "Прилив");
    }
    if (i === 2) {
      for (let s of [-1, 0, 1])
        zone(e, h.x + s * 74, h.y, 34, 0.94, 2, 0, 0, "Корни");
      if (n % 3 === 1) spawn(8, pick([-110, 110]), -80);
      if (e.phase === 2) zone(e, e.x, e.y, 92, 1.34, 2, 0, 0, "Споры");
    }
    if (i === 3) {
      if (n % 2) zone(e, e.x, e.y, 97, 0.79, 4);
      else zone(e, h.x, h.y, 53, 0.95, 3);
      zone(e, h.x, 0, 0, 1, 3, 34, 380, "Луч");
      if (e.phase > 1) zone(e, 0, h.y, 0, 1.2, 3, 360, 32, "Луч");
      if (n % 4 === 2) spawn(3, 90, -96);
    }
    return;
  }
  if (k === 1) {
    zone(e, h.x, h.y, 45, 0.75, 4);
    e.lunge = { x: h.x, y: h.y };
  } else if (k === 4) {
    zone(e, h.x, h.y, 54, 0.95, 3);
  } else if (k === 5) zone(e, e.x, e.y, 75, 0.93, 0);
  else {
    zone(e, e.x, e.y, e.reach + 22, k === 2 ? 0.93 : 0.55, k === 3 ? 4 : -1);
    if (k === 0) zone(e, e.x, e.y, 60, 1, -1);
  }
}
function enemy(e, dt) {
  let h = hero,
    d = dist(e, h),
    k = e.k;
  for (let key of ["hit", "stun", "hide", "frost"])
    e[key] = Math.max(0, e[key] - dt);
  if (e.burn > 0) {
    let before = Math.ceil(e.burn);
    e.burn -= dt;
    if (Math.ceil(e.burn) < before) strike(e, 4 + p.level, "burn");
  }
  if (e.hp <= 0 || k === 7 || (e.stun && k !== 6)) return;
  e.cd -= dt * (e.frost ? 0.42 : 1);
  if (k === 8) {
    if (e.cd <= 0) {
      e.hp = 0;
      spawn(0, e.x, e.y);
    }
    return;
  }
  if (k === 6) {
    let phase =
      run.i === 3
        ? e.hp < e.max * 0.32
          ? 3
          : e.hp < e.max * 0.68
            ? 2
            : 1
        : e.hp < e.max * 0.5
          ? 2
          : 1;
    if (phase > e.phase) {
      e.phase = phase;
      toast("Фаза " + phase);
      if (phase === 3) {
        spawn(7, -105, -66);
        spawn(7, 105, -66);
        toast("Разлом открыт · разбейте две печати");
      }
    }
  }
  if (e.stun || d > 320 || zones.some((z) => z.src === e) || e.hide) return;
  e.dx = (h.x - e.x) / (d || 1);
  e.dy = (h.y - e.y) / (d || 1);
  e.face = Math.sign(e.dx) || 1;
  if (k === 3 && d > 95 && e.cd <= 0) {
    e.hide = 0.55;
    e.x = clamp(h.x - h.face * 46, -163, 163);
    e.y = h.y;
    e.cd = 0.72;
    return;
  }
  if (
    d <= e.reach &&
    e.cd <= 0 &&
    (k !== 6 || run.i !== 0 || d < 86 || e.seq % 2)
  )
    attack(e);
  else {
    let speed =
      e.speed *
      dt *
      (e.frost ? 0.4 : 1) *
      (d < (k === 1 ? 70 : 25)
        ? -1
        : d > (k === 1 ? 90 : k === 4 ? 135 : 38)
          ? 1
          : 0);
    move(e, e.dx * speed, e.dy * speed);
    for (let a of foes)
      if (a !== e && dist(a, e) < 36)
        move(e, (e.x - a.x) * dt * 2, (e.y - a.y) * dt * 2);
  }
}
function step(dt) {
  let r = run,
    h = hero,
    u = direction();
  clock += dt;
  r.time += dt;
  shake = Math.max(0, shake - dt);
  if ((r.timer -= dt) <= 0) r.combo = 0;
  for (let k of [
    "cd",
    "roll",
    "inv",
    "guard",
    "par",
    "dash",
    "hit",
    "swing",
    "slow",
    "k",
    "l",
    "drink",
  ])
    h[k] = Math.max(0, h[k] - dt);
  h.st = clamp(h.st + dt * (has(9) ? 24 : 16));
  h.en = clamp(h.en + dt * stat(worn(2)));
  if (h.dot > 0) {
    h.dot -= dt;
    if (
      (h.tick -= dt) <= 0 &&
      ["Огонь", "Яд", "Кровотечение"].includes(h.ail)
    ) {
      h.tick = 1;
      hurt(h.ail === "Яд" && perk(4) ? 1 : 4, h.ail);
      if (mode !== "fight") return;
    }
  } else h.ail = "";
  let v = dt * 134 * (1.1 - worn(1).n * 0.1) * (h.ail === "Мороз" ? 0.52 : 1);
  if (h.dash) move(h, h.vx * dt * 480, h.vy * dt * 480);
  else move(h, u.x * v, u.y * v);
  if (u.x && !h.swing) h.face = Math.sign(u.x);
  if (r.i === 3 && Math.abs(h.y) < 36) move(h, Math.cos(clock) * dt * 72, 0);
  if (h.pending && (h.pending -= dt) <= 0) {
    h.pending = null;
    h.magic = "";
    h.swing = 0.26;
    for (let e of foes)
      if (dist(e, h) < 94) strike(e, power() * (has(1) ? 3.5 : 2.4), "h");
    sound(175, 0.25);
  }
  if (keys.j) act("j");
  for (let e of foes) enemy(e, dt * (h.slow ? 0.4 : 1));
  if (r.type === 2 || (!r.clear && !chest && r.i > 0 && r.type !== 7)) {
    let period = r.type === 2 ? 1.75 : 4;
    if (Math.floor(clock / period) !== Math.floor((clock - dt) / period)) {
      zone(
        null,
        h.x,
        h.y,
        51,
        1,
        r.i,
        0,
        0,
        ["Угли", "Шипы", "Споры", "Печать"][r.i],
      );
      if (r.type === 2) zone(null, 0, 0, 0, 1.22, r.i, 340, 33);
      if (r.i === 1) {
        move(h, 0, 24);
        effect(h, "#6cdfff", "Поток");
      }
    }
  }
  for (let z of zones) {
    let e = z.src;
    z.t -= dt;
    if (e && (e.hp <= 0 || e.stun)) {
      z.t = 0;
      continue;
    }
    if (z.t > 0) continue;
    if (e?.lunge) {
      Object.assign(e, e.lunge);
      e.lunge = null;
    }
    if (
      z.w
        ? Math.abs(h.x - z.x) < z.w / 2 && Math.abs(h.y - z.y) < z.height / 2
        : dist(z, h) < z.r
    ) {
      if (h.guard && e && !z.w && z.r < 100 && dist(h, e) < 118) {
        if (run.practice && h.inv <= 0) run.practice.parries++;
        e.stun = (e.k === 6 ? 0.85 : 1.6) + 0.6 * perk(2);
        h.en = clamp(h.en + 15 + 25 * perk(3));
        effect(e, "#92e9ff", "Парировано");
        sound(1010);
      } else
        hurt(
          e ? e.dmg * (foes.some((a) => a.k === 4 && a !== e) ? 1.2 : 1) : 13,
          z.label,
          z.status,
        );
      if (mode !== "fight") return;
    }
    if (e?.k === 5) {
      e.hp = 0;
      r.kills++;
      r.xp += 6;
    }
    effect(z, tints[z.status] || "#ff9753");
  }
  zones = zones.filter((z) => z.t > 0);
  foes = foes.filter((e) => e.hp > 0);
  fx = fx.filter((f) => (f.t -= dt) > 0);
  if (r.practice) return checkPractice(r.practice);
  if (r.wave) return waveStep();
  if (r.type === 7 && !foes.some((e) => e.k === 6)) return finish(true);
  if (!foes.length && !chest && !r.clear) {
    chest = true;
    toast("Победа · заберите сундук");
  }
}
