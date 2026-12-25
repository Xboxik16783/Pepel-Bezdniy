// The gallery borrows the combat renderer while simulation is paused.
const lookOptions = [
  ["Народ", "Человек", "Сумеречный эльф", "Пеплорождённый"],
  ["Сложение", "Странник", "Защитник", "Следопыт"],
  ["Кожа", "Медовая", "Смуглая", "Светлая", "Пепельная"],
  ["Причёска", "Зачёс", "Косы", "Гребень"],
  ["Длина", "Короткие", "До плеч", "Длинные"],
  ["Волосы", "Ворон", "Медь", "Иней", "Вино"],
  ["Глаза", "Лёд", "Янтарь", "Изумруд"],
  ["Метка", "Без метки", "Шрам", "Руна"],
  ["Облачение", "Багряный дозор", "Ночная сталь", "Лесной орден"],
];
const galleryCache = new Map();
function shared(key, make) {
  if (!galleryCache.has(key)) galleryCache.set(key, make());
  return galleryCache.get(key);
}
function piece(parent, shape, color, x, y, z, w, h, d, tilt = 0) {
  let g = shared(shape, () =>
    shape === "orb"
      ? new T.SphereGeometry(1, 14, 10)
      : shape === "tip"
        ? new T.ConeGeometry(1, 2, 8)
        : shape === "hoop"
          ? new T.TorusGeometry(1, 0.085, 7, 24)
          : new T.BoxGeometry(2, 2, 2),
  );
  let m = shared(
    "ink" + color,
    () =>
      new T.MeshStandardMaterial({
        color,
        metalness: color === 0xe6b65b ? 0.74 : 0.15,
        roughness: 0.48,
      }),
  );
  let part = new T.Mesh(g, m);
  part.position.set(x, y, z);
  part.scale.set(w, h, d);
  part.rotation.z = tilt;
  parent.add(part);
  return part;
}
function dyed(node, color) {
  let src = node.material;
  node.material = shared(src.uuid + ":" + color, () => {
    let m = src.clone();
    m.color.set(color);
    return m;
  });
}
function attire(mesh, settings = p.look) {
  let [race, body, skin, hair, length, tone, eyes, mark, coat] = settings;
  mesh.scale.x *= [1, 1.18, 0.89][body];
  let face = [0xd19769, 0x784735, 0xffc6a1, 0x9694b3][skin],
    locks = [0x241d28, 0xac4c23, 0xd1d9df, 0x721a39][tone],
    iris = [0x63faff, 0xffb834, 0x00f988][eyes];
  let head = mesh.getObjectByName("Kael_Head"),
    trunk = mesh.getObjectByName("Kael_Body");
  head.geometry = shared("emptyHead", () => new T.SphereGeometry(0.05, 4, 3));
  let ball = (...args) => piece(head, "orb", ...args);
  ball(face, 0, 4, 1, 6.4, 8, 6.5);
  ball(face, 0, 1, 7, 1, 1.45, 1);
  ball(0x52272a, 0, -0.85, 6.5, 1.8, 0.27, 0.3);
  ball(locks, 0, 9, -0.5, hair === 2 ? 2.7 : 7, hair === 2 ? 6 : 4.8, 7);
  for (let s of [-1, 1]) {
    ball(face, 6 * s, 4, 0, 1.2, 2, 1);
    ball(0x201620, 2.55 * s, 3.8, 6.82, 1.72, 0.84, 0.6, 0.14 * s);
    ball(iris, 2.52 * s, 3.85, 7.36, 0.89, 0.59, 0.42);
    ball(locks, 2.52 * s, 5.3, 6.7, 2, 0.42, 0.48, 0.23 * s);
    if (race === 1)
      piece(head, "tip", face, s * 7.2, 6, 0, 1.6, 4, 1, -s * 0.89);
    if (race === 2)
      piece(head, "tip", 0xc99858, s * 5, 12, 1, 2, 5.3, 2, -s * 0.41);
    if (hair !== 2) ball(locks, s * 5.5, 6, 1, 1.55, 4, 4);
    for (let j = 0; j < 3; j++) {
      let l = length * 3;
      if (hair === 1)
        for (let a = 0; a < 4 + length * 3; a++)
          ball(
            locks,
            s * (4 + j * 0.6),
            9 - a * 2,
            -2 - j,
            1.8,
            1.8,
            2,
            0.4 * s,
          );
      else
        ball(locks, s * (2 + j * 1.7), 6 - l, -5 + j, 2.4, 6 + l, 3, 0.08 * s);
    }
  }
  if (mark === 1) ball(0x9a2521, 3.5, 3, 6.9, 0.36, 3.5, 0.42, -0.39);
  if (mark === 2) piece(head, "hoop", iris, 0, 7.6, 6.95, 1, 1.35, 1);
  let cape = mesh.getObjectByName("Kael_Cape");
  if (coat)
    cape.material = shared("coat" + coat, () => {
      let m = cape.material.clone();
      m.vertexColors = false;
      m.color.set(coat === 1 ? 0x263f88 : 0x206543);
      return m;
    });
  dyed(trunk, [0xffffff, 0xadcaff, 0x82e1af][coat]);
  for (let j = 0; j < worn(1).a; j++)
    piece(
      trunk,
      "orb",
      0xe6b65b,
      (j % 2 ? 1 : -1) * (2 + Math.floor(j / 2) * 2),
      36,
      8,
      1,
      1,
      1,
    );
}
let gallery = null;
function unmount(restore = true) {
  if (!gallery) return;
  document.body.insertBefore(canvas, labels);
  canvas.hidden = true;
  gallery = null;
  if (restore) resize();
}
function mountHall(title) {
  unmount(!renderer || title === "Победа" || title === "Поражение");
  let panel = screenUI.firstChild;
  if (title === "Настройки") qualityInfo(panel);
  if (!renderer || ["Победа", "Поражение"].includes(title)) return;
  let slot = $("viewer"),
    interactive = !!slot;
  if (!slot) {
    slot = document.createElement("div");
    slot.className = "scenery";
    if (/Кузница|Мира|Настои/.test(title)) slot.classList.add("hotShop");
    screenUI.prepend(slot);
  }
  let scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.5, 600);
  gallery = {
    scene,
    camera,
    slot,
    interactive,
    yaw: 0,
    pitch: 0.09,
    zoom: 1,
    last: 0,
  };
  let key = new T.DirectionalLight(0xffe1af, 3.5);
  key.position.set(-65, 83, 63);
  let edge = new T.DirectionalLight(0x97cfff, 3.1);
  edge.position.set(40, 29, -51);
  let light = new T.PointLight(0xff6526, 2700, 145, 1.65);
  light.position.set(-25, -8, 27);
  gallery.light = light;
  scene.add(key, edge, light, new T.HemisphereLight(0xf8eeff, 0x584347, 1.5));
  slot.append(canvas);
  canvas.hidden = false;
  labels.hidden = true;
  if (interactive) {
    let anchor;
    slot.onpointerdown = (e) => {
      if (e.target !== canvas) return;
      anchor = [e.clientX, e.clientY, gallery.yaw, gallery.pitch];
      slot.setPointerCapture(e.pointerId);
    };
    slot.onpointermove = (e) => {
      if (!anchor || !slot.hasPointerCapture(e.pointerId)) return;
      gallery.yaw = anchor[2] + (e.clientX - anchor[0]) * 0.015;
      gallery.pitch = clamp(
        anchor[3] + (e.clientY - anchor[1]) * 0.012,
        -1.45,
        1.45,
      );
    };
    slot.onlostpointercapture = () => (anchor = null);
    slot.onwheel = (e) => {
      e.preventDefault();
      magnify(e.deltaY < 0 ? 1.16 : 0.86);
    };
  } else {
    let forgeMode = /Кузница|Мира|Настои/.test(title),
      region = lands.indexOf(title);
    let a = clone("Arch", 0, -44, 0.93, scene);
    a.position.y = -53;
    for (let s of [-1, 1])
      clone("Pillar", s * 55, -8, 0.91, scene).position.y = -45;
    let obj = clone(
      forgeMode
        ? "Chest"
        : region >= 0
          ? "Enemy" + (region + 6)
          : title === "Убежище" || title === "Меню"
            ? "Kael"
            : "Seal",
      0,
      0,
      1,
      scene,
    );
    obj.position.y = -33;
    gallery.figure = obj;
    if (obj.name === "Kael") {
      attire(obj);
      obj.children.forEach((m) => {
        if (/Blade|Twin|Axe/.test(m.name)) m.visible = false;
      });
    }
    if (forgeMode) {
      obj.visible = false;
      let anvil = new T.Group();
      scene.add(anvil);
      gallery.figure = anvil;
      piece(anvil, "block", 0x343038, 0, -27, 0, 21, 4, 13);
      piece(anvil, "block", 0x454451, 0, -16, 0, 11, 9, 9);
      piece(anvil, "block", 0x575764, 0, -5, 0, 25, 5, 12);
      piece(anvil, "tip", 0x655961, 32, -5, 0, 6, 11, 7, -1.57);
      piece(anvil, "block", 0xff6424, 0, 1, 0, 17, 1, 3);
      piece(anvil, "block", 0x774321, 9, 11, 0, 17, 1.7, 1.8, 0.46);
      piece(anvil, "block", 0x867f77, -6, 7, 0, 5, 6, 5, 0.46);
    }
    gallery.distance = 179;
  }
}
function magnify(mult) {
  if (gallery) gallery.zoom = clamp(gallery.zoom * mult, 0.65, 2.8);
}
function viewer() {
  return renderer
    ? '<div class="stand"><div id="viewer"></div><div class="row optics">' +
        btn("−", () => magnify(0.8)) +
        btn("Сброс вида", () =>
          Object.assign(gallery, { zoom: 1, pitch: 0.09, yaw: 0 }),
        ) +
        btn("+", () => magnify(1.25)) +
        "</div></div>"
    : "<p>Осмотр недоступен в упрощённом режиме.</p>";
}
function exhibit(i, settings) {
  let g = gallery;
  if (!g) return;
  if (g.figure) g.scene.remove(g.figure);
  let group = new T.Group();
  g.scene.add(group);
  g.figure = group;
  let gold = 0xe6b65b;
  if (settings) {
    let m = clone("Kael", 0, 0, 1, group);
    attire(m, settings);
    for (let b of [...m.children])
      if (/Blade|Twin|Axe/.test(b.name)) {
        let side = b.name.split("_")[1][0];
        b.visible =
          b.name.endsWith(["Blade", "Axe", "Twin"][worn(0).n % 3]) &&
          (side === "R" || worn(0).n % 3 === 2);
        m.getObjectByName("Kael_Arm" + side).add(b);
        b.rotation.x = 1.8;
      }
  } else if (i.k < 2) {
    let m = library
      .getObjectByName(
        i.k ? "Kael_Body" : "Kael_R" + ["Blade", "Axe", "Twin"][i.n % 3],
      )
      .clone();
    m.position.set(0, 0, 0);
    group.add(m);
    dyed(m, [0xffffff, 0x95ffbc, 0x91caff, 0xe5a4ff, 0xffce75][i.r]);
    if (i.k === 1) m.scale.x = 0.9 + i.n * 0.14;
    if (i.k === 0 && i.n % 3 === 2) {
      let other = m.clone();
      other.position.x = -7;
      group.add(other);
      m.position.x = 7;
    }
    if (i.k === 0 && i.n >= 3) piece(group, "hoop", gold, 0, 4, 0, 5, 5, 4);
  } else if (i.k === 2) {
    piece(group, "hoop", gold, 0, 15, 0, 9, 12, 9);
    piece(group, "hoop", gold, 0, 0, 0, 6, 8, 6);
    piece(
      group,
      "orb",
      [0xc91d37, 0x8b50fd, 0x49cefe, 0x3cdd90, 0xd7bb58, 0xf67a26][i.n],
      0,
      0,
      0,
      5,
      7,
      4,
    );
  } else if (i.k === 3) piece(group, "block", 0xa6a0ac, 0, 0, 0, 12, 4, 6);
  else if (i.k === 4) {
    piece(group, "block", 0x784226, 0, 0, 0, 1, 14, 1);
    piece(group, "block", 0x909191, 0, 11, 0, 9, 4, 4);
  } else {
    piece(group, "orb", i.k === 5 ? 0xb92736 : 0x198acd, 0, 0, 0, 8, 9, 8);
    piece(group, "block", gold, 0, 10, 0, 3, 3, 3);
  }
  if (!settings)
    for (let j = 0; j < i.a; j++)
      piece(
        group,
        "orb",
        gold,
        i.k ? 0 : 0,
        [9, 31, -3][i.k] + j * 1.65,
        [1.3, 8, 4][i.k],
        0.9,
        0.9,
        0.9,
      );
  group.updateMatrixWorld(true);
  let box3 = new T.Box3().setFromObject(group),
    center = box3.getCenter(new T.Vector3());
  for (let m of group.children) m.position.sub(center);
  g.distance = settings
    ? 147
    : box3.getBoundingSphere(new T.Sphere()).radius * 3.68;
  g.person = !!settings;
}
function drawHall(t) {
  let g = gallery;
  if (!g || document.hidden) return;
  if (g.slot.getBoundingClientRect().bottom < 0) return;
  if (t - g.last < (g.interactive ? 24 : quality ? 65 : 110)) return;
  if (
    g.interactive &&
    g.pose === [g.yaw, g.pitch, g.zoom, g.width, g.height].join() &&
    g.figure === g.lastFigure &&
    g.width === g.slot.clientWidth &&
    g.height === g.slot.clientHeight
  )
    return;
  g.last = t;
  let { slot, camera, figure } = g,
    w = slot.clientWidth,
    h = slot.clientHeight;
  if (!w || !h || !figure) return;
  if (w !== g.width || h !== g.height) {
    g.width = w;
    g.height = h;
    renderer.setPixelRatio(Math.min(devicePixelRatio, g.interactive ? 1.5 : 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  figure.rotation.set(
    g.pitch,
    g.yaw + (g.interactive ? 0 : Math.sin(t * 0.0006) * 0.43),
    0,
    "YXZ",
  );
  g.light.intensity = (quality ? 2500 : 1100) + Math.sin(t * 0.005) * 300;
  camera.position.y = g.person ? Math.max(0, g.zoom - 1) * 14 : 0;
  camera.position.z = g.distance / Math.min(1, w / h) / g.zoom;
  renderer.render(g.scene, camera);
  g.pose = [g.yaw, g.pitch, g.zoom, g.width, g.height].join();
  g.lastFigure = g.figure;
}

let slowSeconds = 0,
  qualityLimited = false;
function canUltra() {
  return (
    renderer &&
    !qualityLimited &&
    renderer.capabilities.maxTextureSize >= 4096 &&
    (navigator.deviceMemory || 4) >= 4 &&
    (navigator.hardwareConcurrency || 4) >= 4
  );
}
function qualityInfo(panel) {
  let sel = panel.querySelector("select");
  sel.options[2].disabled = !canUltra();
  sel.disabled = !renderer;
  sel
    .closest("label")
    .insertAdjacentHTML(
      "afterend",
      "<small>" +
        (renderer
          ? "Низкое · контактные тени и минимум искр.<br>Среднее · динамические тени и огни.<br>Высокое · детальные тени и окружение." +
            (canUltra()
              ? " При перегрузке качество снизится."
              : " Высокое недоступно на этом устройстве.")
          : "Упрощённое поле боя · WebGL недоступен.") +
        "</small>",
    );
}
function monitorQuality(dt) {
  if (mode !== "fight" || quality !== 2 || clock < 2 || document.hidden) {
    slowSeconds = 0;
    return;
  }
  slowSeconds = clamp(slowSeconds + (dt > 0.046 ? dt : -dt * 2), 0, 5);
  if (slowSeconds >= 3) {
    qualityLimited = true;
    setQuality(1);
    toast("Высокая нагрузка · включено среднее качество");
  }
}
function simplePoint(a) {
  let k = Math.min(W / 380, H / 635);
  return [W / 2 + a.x * k, H * 0.44 + a.y * k * 0.8];
}
function simplePick(e) {
  return (
    foes.find((a) => {
      let [x, y] = simplePoint(a);
      return Math.hypot(e.clientX - x, e.clientY - y) < 32;
    }) || null
  );
}
function simpleScene() {
  canvas.hidden = true;
  labels.style.pointerEvents = "auto";
  labels.hidden = mode !== "fight";
  if (labels.hidden) return;
  let k = Math.min(W / 380, H / 635);
  ink.fillStyle = "#17141f";
  ink.fillRect(0, 0, W, H);
  ink.fillStyle = "#3e3332";
  ink.fillRect(W / 2 - 177 * k, H * 0.44 - 154 * k, k * 354, k * 308);
  for (let z of zones) {
    let [x, y] = simplePoint(z);
    ink.beginPath();
    if (z.w)
      ink.rect(
        x - (z.w * k) / 2,
        y - z.height * k * 0.4,
        z.w * k,
        z.height * k * 0.8,
      );
    else ink.ellipse(x, y, z.r * k, z.r * k * 0.8, 0, 0, 7);
    ink.fillStyle = "#fa391688";
    ink.fill();
    caption("! " + z.t.toFixed(1), x, y + 17, "white");
  }
  if (chest || run.clear)
    caption(
      chest ? (touchControls ? "◆" : "◆ E") : (touchControls ? "↑" : "↑ E"),
      ...simplePoint(chest ? box : gate),
      "#ffd88b",
    );
  for (let r of rocks) caption("▣", ...simplePoint(r), "#aaa");
  for (let a of [hero, ...foes]) {
    let [x, y] = simplePoint(a);
    if (a.hide) continue;
    ink.beginPath();
    ink.arc(x, y, a.k === 6 ? 22 : 14, 0, 7);
    ink.fillStyle = a === hero ? "#176ca3" : "#9e2624";
    ink.fill();
    caption(a === hero ? "Я" : a.name.slice(0, 2), x, y + 4, "white");
    if (a !== hero) caption(Math.ceil(a.hp), x, y - 17, "#ffdd80");
  }
}
function fallback() {
  renderer = null;
  quality = 0;
  resize();
  labels.onpointerdown = canvas.onpointerdown;
  $("loading")?.remove();
  menu();
  toast("Упрощённый режим без WebGL");
  requestAnimationFrame(frame);
}
