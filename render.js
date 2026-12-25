// Three.js scene. Combat coordinates map directly onto X and Z.
const canvas = $("scene"),
  labels = $("labels"),
  ink = labels.getContext("2d");
let W,
  H,
  renderer,
  library,
  court,
  world,
  cam,
  sun,
  embers,
  magicLight,
  quality = 1,
  roomID,
  stageTime = 0,
  previousTime = 0,
  ending = 0;
const models = new Map(),
  objects = [],
  lights = [],
  warnings = [],
  look = new T.Vector3(),
  point = new T.Vector3();
const themes = [
  [0xf68838, 0x544146, 0xbccaff],
  [0x4ceaff, 0x203c58, 0x8fd9ff],
  [0xf53532, 0x2e4135, 0xc6ffb7],
  [0xcc75ff, 0x3e264a, 0xe3c8ff],
];
try {
  quality = clamp(Number(localStorage.ashQuality ?? 1) || 0, 0, 2);
} catch {}
function setQuality(q) {
  quality = q === 2 && !canUltra() ? 1 : q;
  try {
    localStorage.ashQuality = quality;
  } catch {}
  resize();
  roomID = null;
}
function resize() {
  W = window.ashViewport?.width || innerWidth;
  H = window.ashViewport?.height || innerHeight;
  if (!renderer) {
    labels.width = W;
    labels.height = H;
    return;
  }
  if (gallery) gallery.width = 0;
  let ratio = Math.min(
    devicePixelRatio,
    [0.85, 1.3, 1.85][quality],
    Math.sqrt([650000, 1300000, 2300000][quality] / (W * H)),
  );
  renderer.setPixelRatio(ratio);
  renderer.setSize(W, H, false);
  cam.aspect = W / H;
  cam.updateProjectionMatrix();
  labels.width = W * Math.min(2, devicePixelRatio);
  labels.height = H * Math.min(2, devicePixelRatio);
  ink.setTransform(labels.width / W, 0, 0, labels.height / H, 0, 0);
  renderer.shadowMap.enabled = !!quality;
  sun.castShadow = !!quality;
  let size = quality === 2 ? 1024 : 512;
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    sun.shadow.mapSize.set(size, size);
  }
}
// Tileable height field and tangent-space normals for worn surfaces
function texture(normal) {
  let n = 128,
    buf = new Uint8Array(n * n * 4);
  function h(x, y) {
    return (
      Math.sin(x * 0.785 + Math.cos(y * 0.3927) * 2) * 0.28 +
      Math.cos((x + y) * 0.098) * 0.65 +
      Math.sin(x * 42 + y * 96) * 0.36 +
      Math.cos(19 * x + y * 13) * 0.32
    );
  }
  for (let i = 0; i < n * n; i++) {
    let x = i % n,
      y = i >> 7,
      a = h(x, y),
      l = 200 + a * 27;
    buf.set(
      normal
        ? [128 + 45 * (a - h(x + 1, y)), 128 + 45 * (a - h(x, y + 1)), 242, 255]
        : [l, l, l, 255],
      4 * i,
    );
  }
  let t = new T.DataTexture(buf, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
const normals = texture(true),
  grain = texture(false);
let slate;
function softMap() {
  let v = document.createElement("canvas");
  v.width = v.height = 64;
  let b = v.getContext("2d"),
    g = b.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "white");
  g.addColorStop(0.45, "#ffffff88");
  g.addColorStop(1, "#ffffff00");
  b.fillStyle = g;
  b.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(v);
}
const soft = softMap(),
  flat = new T.PlaneGeometry(1, 1),
  ring = new T.RingGeometry(0.94, 1, 64),
  disc = new T.CircleGeometry(1, 56);
function patch(geometry, color, opacity, tex = null) {
  let m = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      color,
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}
function clone(name, x = 0, z = 0, size = 1, parent = court) {
  let m = library.getObjectByName(name).clone();
  m.position.set(x, 0, z);
  m.scale.setScalar(size);
  parent.add(m);
  return m;
}
function glow(color, w, h) {
  let s = new T.Sprite(
    new T.SpriteMaterial({
      map: soft,
      color,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  s.scale.set(w, h, 1);
  court.add(s);
  return s;
}
async function initWorld() {
  await $("stone").decode();
  if (!canvas.getContext("webgl2", { alpha: true })) throw Error("WebGL");
  let bytes = Uint8Array.from(atob(modelData), (v) => v.charCodeAt(0));
  let raw = await new Response(
    new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
  library = (await new T.GLTFLoader().parseAsync(raw, "")).scene;
  library.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true;
      o.material.normalMap = normals;
      o.material.normalScale.setScalar(0.42);
      o.material.map = grain;
    }
  });
  renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  world = new T.Scene();
  cam = new T.PerspectiveCamera(44, 1, 4, 2200);
  sun = new T.DirectionalLight(0xffdfb4, 2.55);
  sun.position.set(-220, 390, 138);
  Object.assign(sun.shadow.camera, {
    left: -268,
    right: 268,
    top: 267,
    bottom: -267,
    near: 4,
    far: 870,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.65;
  sun.shadow.bias = -0.0003;
  let rim = new T.DirectionalLight(0xabbfff, 2.45);
  rim.position.set(80, 80, -190);
  world.add(sun, rim, new T.HemisphereLight(0xf0e2ff, 0x90787a, 1.5));
  magicLight = new T.PointLight(0xff7532, 0, 168, 1.7);
  world.add(magicLight);
  for (let i = 0; i < 4; i++) {
    let l = new T.PointLight(0xff7825, 0, 196, 1.65);
    lights.push(l);
    world.add(l);
  }
  let coords = new Float32Array(180 * 3);
  for (let i = 0; i < coords.length; i++)
    coords[i] = (Math.random() - 0.5) * 550;
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(coords, 3));
  embers = new T.Points(
    g,
    new T.PointsMaterial({
      size: 4,
      map: soft,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  world.add(embers);
  if (quality === 2 && !canUltra()) quality = 1;
  resize();
  $("loading").remove();
}
function buildCourt() {
  if (court) {
    court.traverse((o) => {
      if (o.material && o.material.normalMap && o.name !== "Ground") return;
      if (o.name === "Ground") {
        o.material.dispose();
      } else if (o.material && !o.material.normalMap) {
        o.material.dispose();
        if (o.name === "Trail") o.geometry.dispose();
      }
    });
    world.remove(court);
  }
  models.clear();
  objects.length = 0;
  warnings.length = 0;
  world.add((court = new T.Group()));
  roomID = foesID();
  stageTime = 0;
  ending = 0;
  let i = run.i,
    [fire, fog, tint] = themes[i];
  world.fog = new T.FogExp2(fog, 0.00075);
  world.background = new T.Color(fog);
  sun.color.set(tint);
  embers.material.color.set(fire);
  embers.geometry.setDrawRange(0, [16, 86, 160][quality]);
  let ground = clone("Court");
  ground.visible = quality > 0;
  if (!slate) {
    slate = new T.Texture($("stone"));
    slate.needsUpdate = true;
    slate.colorSpace = T.SRGBColorSpace;
    slate.wrapS = slate.wrapT = T.RepeatWrapping;
    slate.repeat.set(1.65, 1.65);
    slate.anisotropy = 4;
  }
  let paving = new T.Mesh(
    flat,
    new T.MeshStandardMaterial({
      map: slate,
      normalMap: normals,
      normalScale: new T.Vector2(0.3, 0.3),
      roughness: i === 1 ? 0.23 : 0.79,
      metalness: 0.11,
      color: 0xc8c8d3,
    }),
  );
  paving.name = "Ground";
  paving.scale.set(372, 410, 1);
  paving.position.y = 0.2;
  paving.rotation.x = -Math.PI / 2;
  paving.receiveShadow = true;
  court.add(paving);
  for (let n = -5; n <= 5; n++) {
    clone("Rubble", n * 38, 199, 1.42);
    if (n % 2 === 0) clone("Pillar", n * 37, 216, 0.46);
  }
  clone("Arch", 0, -192, 0.91);
  for (let s of [-1, 1]) {
    for (let n = 0; n < 6; n++) {
      let x = s * (199 + Math.sin(n * 71) * 5),
        z = -185 + n * 75;
      let a = clone(
        i === 2 ? "Tree" : "Pillar",
        x,
        z,
        0.76 + Math.sin(n * 51) * 0.27,
      );
      a.rotation.z = s * 0.06;
      clone("Rubble", s * 183, z + 21, 0.78);
      if (n % 2 === 0 || quality === 2)
        clone(
          i === 2 ? "Tree" : i === 0 ? "House" : "Arch",
          s * 249,
          z,
          1.22,
        ).rotation.y = Math.PI / 2;
    }
    for (let n = 0; n < 4; n++) {
      let m = clone(
        i === 0 ? "House" : i === 2 ? "Tree" : "Arch",
        s * (101 + n * 91),
        -240 - 60 * (n % 2),
        1.25 + n * 0.26,
      );
      m.rotation.y = -s * 0.17;
      if (quality) clone("Pillar", s * (65 + n * 112), -280, 2.4 + (n % 2));
    }
    for (let z of [-165, 75]) {
      let x = s * (z < 0 ? 56 : 180),
        y = z < 0 ? 46 : 54;
      clone("Pillar", x, z, y / 84);
      let flame = glow(fire, 35, 72),
        halo = glow(fire, 98, 95),
        smoke = glow(0x786b70, 90, 120);
      flame.position.set(x, y + 13, z);
      halo.position.copy(flame.position);
      smoke.position.set(x, y + 48, z);
      let l = lights[objects.length];
      l.position.set(x, y + 26, z + 12);
      l.color.set(fire);
      objects.push({ flame, halo, smoke, l });
    }
  }
  for (let r of rocks) {
    clone("Pillar", r.x, r.y, 0.55);
    clone("Rubble", r.x, r.y, 0.97);
  }
  if (i === 1 || i === 3) {
    let m = patch(flat, i === 1 ? 0x2f97ba : 0xaa61db, 0.23);
    if (i === 1) {
      m.material.dispose();
      m.material = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time: { value: 0 } },
        vertexShader:
          "varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "uniform float time;varying vec2 p;void main(){float a=sin(p.y*136.+sin(p.x*44.+time)*2.+time*2.)+cos(p.x*62.-p.y*74.+time);float b=smoothstep(1.59,2.,a);gl_FragColor=vec4(mix(vec3(.05,.36,.51),vec3(.5,.84,.96),b),.29+b*.35);}",
      });
    }
    m.name = "water";
    m.scale.set(355, i === 1 ? 365 : 70, 1);
    m.position.y = i === 1 ? 5 : 1;
    court.add(m);
  }
  if (i === 3) {
    let row = new T.Group();
    row.name = "bridge";
    court.add(row);
    for (let j = -2; j <= 2; j++) {
      clone("Platform", j * 72, 0, 1, row);
    }
  }
  let treasure = clone([3, 6].includes(run.type) ? "Seal" : "Chest", 0, box.y);
  treasure.name = "Loot";
  let aura = glow(0xffac41, 88, 84);
  aura.name = "Aura";
  aura.position.set(0, 18, box.y);
  let portal = glow(fire, 82, 132);
  portal.name = "Portal";
  portal.position.set(0, 44, -177);
  let slash = new T.Mesh(
    new T.RingGeometry(45, 53, 36, 1, 0, 2.6),
    new T.MeshBasicMaterial({
      color: 0xffeba5,
      transparent: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  slash.name = "Trail";
  court.add(slash);
  canvas.animate(
    [
      { opacity: 0.1, filter: "blur(5px)" },
      { opacity: 1, filter: "none" },
    ],
    { duration: 390 },
  );
}
function foesID() {
  return rocks;
}
function actor(a) {
  let heroUnit = a === hero,
    k = a.k,
    name = heroUnit
      ? "Kael"
      : k === 6
        ? "Enemy" + (6 + run.i)
        : k === 7 || k === 8
          ? "Seal"
          : "Enemy" + k;
  let size = heroUnit
    ? 1
    : k === 6
      ? 1.36
      : a.elite
        ? 1.17
        : k === 0
          ? 0.72
          : k === 5
            ? 0.83
            : 1;
  let pivot = new T.Group();
  court.add(pivot);
  let mesh = clone(name, 0, 0, size, pivot),
    bones = {};
  mesh.children.forEach((b) => {
    bones[b.name.split("_")[1]] = b;
    if (heroUnit && /Blade|Axe|Twin/.test(b.name))
      b.visible =
        b.name.endsWith(["Blade", "Axe", "Twin"][worn(0).n % 3]) &&
        (!b.name.includes("_L") || worn(0).n % 3 === 2);
  });
  for (let s of ["L", "R"])
    for (let w of ["Blade", "Twin", "Axe", "Pike", "Staff"]) {
      let weapon = bones[s + w];
      if (weapon) {
        bones["Arm" + s].add(weapon);
        weapon.rotation.x = w === "Staff" || w === "Pike" ? 0.42 : 1.13;
      }
    }
  if (heroUnit) attire(mesh);
  let shade = patch(flat, 0x060309, 0.94, soft);
  shade.scale.set(65 * size, 48 * size, 1);
  court.add(shade);
  let focus = patch(ring, heroUnit ? 0x98efff : 0xffca57, 0.88);
  focus.scale.setScalar(22 * size);
  court.add(focus);
  let v = {
    mesh,
    pivot,
    bones,
    shade,
    focus,
    size,
    x: a.x,
    z: a.y,
    yaw: heroUnit ? Math.PI : 0,
    walk: 0,
    dead: 0,
  };
  models.set(a, v);
  return v;
}
function animateActor(a, o, t, dt, dead) {
  let h = a === hero,
    b = o.bones,
    dx = a.x - o.x,
    dz = a.y - o.z,
    moving = Math.hypot(dx, dz) > 0.04;
  let e = h ? nearest() : hero,
    cast = zones.find((z) => z.src === a),
    wind = h ? a.pending : cast,
    attack = h ? a.swing : cast && cast.t < 0.25 ? 0.25 - cast.t : 0;
  let yaw =
    moving && !(attack || wind)
      ? Math.atan2(dx, dz)
      : e
        ? Math.atan2(e.x - a.x, e.y - a.y)
        : o.yaw;
  o.yaw +=
    Math.atan2(Math.sin(yaw - o.yaw), Math.cos(yaw - o.yaw)) *
    Math.min(1, dt * 15);
  o.x = a.x;
  o.z = a.y;
  o.walk += moving ? dt * 13 : 0;
  let stride = moving ? Math.sin(o.walk) : 0;
  o.pivot.position.set(a.x, Math.abs(stride) * 2, a.y);
  o.pivot.rotation.y = o.yaw;
  o.shade.position.set(a.x, 2.6, a.y);
  o.focus.position.set(a.x, 5.5, a.y);
  o.focus.visible = h || target === a;
  if (dead) o.dead += dt;
  o.mesh.rotation.x = dead
    ? Math.min(1.52, o.dead * 3.1)
    : a.dash
      ? -(a.dash / 0.22) * 6.28
      : a.hit
        ? -0.24
        : a.stun
          ? 0.4
          : moving
            ? 0.14
            : 0.02 * Math.sin(t * 3);
  o.mesh.position.y = a.dash ? 22 * Math.sin((a.dash / 0.22) * Math.PI) : 0;
  o.focus.material.color.set(a.guard ? 0xaeeeff : h ? 0x98efff : 0xffca57);
  o.mesh.visible = !a.hide || Math.sin(t * 18) > 0;
  if (!b.Body) {
    o.mesh.rotation.y = t;
    return;
  }
  b.LegL.rotation.x = stride * 0.6;
  b.LegR.rotation.x = -stride * 0.6;
  b.ArmL.rotation.x = h && a.guard ? -1.55 : -stride * 0.45 - 0.2;
  b.ArmR.rotation.x =
    h && mode === "Победа"
      ? -2.62
      : attack
        ? -attack * 9
        : wind
          ? -1.6
          : stride * 0.48 - 0.32;
  b.ArmR.rotation.z = attack ? -0.87 + attack * 6 : 0.16;
  b.ArmL.rotation.z = -0.17;
  if (b.Cape)
    b.Cape.rotation.x = (moving ? 0.47 : 0.12) + 0.1 * Math.sin(t * 6);
  if (b.WingR) {
    b.WingR.rotation.y = 0.3 * Math.sin(t * 4);
    b.WingL.rotation.y = -b.WingR.rotation.y;
  }
}

function project(x, y, z) {
  point.set(x, y, z).project(cam);
  return [((1 + point.x) * W) / 2, ((1 - point.y) * H) / 2];
}
function pickEnemy(x, y) {
  let closest = null,
    min = Infinity;
  for (let e of foes) {
    let [a, b] = project(e.x, 30, e.y),
      d = Math.hypot(x - a, y - b);
    if (d < min && d < Math.max(33, H * 0.058)) {
      min = d;
      closest = e;
    }
  }
  return closest;
}
function caption(text, x, y, col) {
  ink.font = "bold 13px Georgia";
  ink.textAlign = "center";
  ink.lineWidth = 3;
  ink.strokeStyle = "#080913";
  ink.strokeText(text, x, y);
  ink.fillStyle = col;
  ink.fillText(text, x, y);
}
function warning(z, i) {
  let m = warnings[i];
  if (!m) {
    m = new T.Group();
    for (let g of [flat, disc, ring]) m.add(patch(g, 0xffffff, 0.4));
    court.add(m);
    warnings.push(m);
  }
  m.visible = true;
  m.position.set(z.x, 5.8, z.y);
  let col = tints[z.status] || "#ff4024";
  m.children.forEach((b, j) => {
    b.visible = j === 0 ? !!z.w : !z.w;
    b.material.color.set(col);
    b.material.opacity = j === 2 ? 0.96 : 0.25 + 0.34 * (1 - z.t / z.max);
  });
  m.scale.set(z.w || z.r, 1, z.height || z.r);
  let [x, y] = project(z.x, 8, z.y + 18);
  caption(
    (z.w || z.r >= 100 || !z.src ? "Рывок " : "! ") + z.t.toFixed(1),
    x,
    y,
    "#fff3cf",
  );
}
function render(t) {
  if (gallery) return drawHall(t * 1000);
  if (!renderer) return simpleScene();
  let dt = Math.min(0.06, t - previousTime);
  previousTime = t;
  let end = mode === "Победа" || mode === "Поражение";
  if (!renderer || !run || (mode !== "fight" && !end)) {
    canvas.hidden = labels.hidden = true;
    return;
  }
  canvas.hidden = labels.hidden = false;
  if (roomID !== foesID()) buildCourt();
  if (end && (ending += dt) > 1.4) {
    canvas.hidden = labels.hidden = true;
    return;
  }
  stageTime += dt;
  let portrait = W < H * 0.95,
    near = portrait ? Math.max(408, Math.min(705, (254 * H) / W)) : 484;
  let x = hero.x * (portrait ? 0.72 : 0.25),
    z = hero.y * (portrait ? 0.59 : 0.64);
  look.set(x, 15, z + (portrait ? (H < 700 ? -12 : 24) : 4));
  cam.position.set(
    x + (cfg.shake ? shake * 14 * Math.sin(t * 75) : 0),
    near * 0.69 + 15,
    look.z + near * 0.724,
  );
  cam.lookAt(look);
  cam.updateMatrixWorld();
  ink.clearRect(0, 0, W, H);
  for (let a of [hero, ...foes])
    if (!models.has(a) && (!end || a === hero)) actor(a);
  for (let [a, o] of models) {
    let dead =
      a === hero ? mode === "Поражение" : !foes.includes(a) || a.hp <= 0;
    animateActor(a, o, t, dt, dead);
    if (dead && a !== hero && o.dead > 0.62) {
      court.remove(o.pivot, o.focus, o.shade);
      o.focus.material.dispose();
      o.shade.material.dispose();
      models.delete(a);
      continue;
    }
    if (a !== hero && !dead) {
      let [x, y] = project(a.x, 69 * o.size, a.y);
      ink.fillStyle = "#160a0c";
      ink.fillRect(x - 23, y, 46, 6);
      ink.fillStyle = a.frost ? "#85e8ff" : a.burn ? "#ff8834" : "#f44d3d";
      ink.fillRect(x - 22, y + 1, (44 * a.hp) / a.max, 4);
      if (a.stun || a.frost || a.burn)
        caption(a.stun ? "✦" : a.frost ? "❄" : "♨", x, y - 4, "#fdf7ea");
    }
  }
  warnings.forEach((m) => (m.visible = false));
  zones.forEach(warning);
  let light = magicLight,
    intensity = 0;
  for (let f of fx) {
    let [x, y] = project(f.x, 48 + (0.55 - f.t) * 54, f.y);
    caption(f.label, x, y, f.color);
    ink.fillStyle = f.color;
    for (let j = 0; j < 9; j++)
      ink.fillRect(
        x + Math.sin(j * 5) * f.t * 51,
        y + Math.cos(j * 5) * f.t * 51,
        2,
        3,
      );
    if (cfg.flash && f.t > 0.36) {
      light.position.set(f.x, 46, f.y);
      light.color.set(f.color);
      intensity = 1250 * f.t;
    }
  }
  light.intensity = intensity;
  let trail = court.getObjectByName("Trail");
  trail.visible = hero.swing > 0 || hero.guard > 0;
  if (trail.visible) {
    let col = hero.guard
      ? "#8fffff"
      : hero.magic === "k"
        ? "#ff5e22"
        : hero.magic
          ? "#79ceff"
          : "#fff0bf";
    trail.position.set(hero.x, 24, hero.y);
    trail.rotation.order = "YXZ";
    trail.rotation.set(-1.3, models.get(hero)?.yaw - 2.9 + hero.swing * 5, 0);
    trail.material.color.set(col);
    trail.scale.setScalar(hero.magic && hero.swing ? 2.45 : 1);
    light.position.copy(trail.position);
    light.color.set(col);
    light.intensity = cfg.flash ? 2600 : 550;
  }
  objects.forEach(({ flame, halo, smoke, l }, j) => {
    let f = 0.78 + 0.13 * Math.sin(t * 12 + j) + 0.09 * Math.cos(t * 25 + j);
    flame.scale.y = f * 78;
    halo.material.opacity = f * 0.62;
    smoke.position.y = flame.position.y + 34 + Math.sin(t + j) * 15;
    smoke.position.x = flame.position.x + Math.cos(t + j) * 13;
    smoke.material.opacity = f * 0.29;
    l.intensity = (j < [0, 2, 4][quality] ? 1800 : 0) * f;
  });
  embers.position.y = ((t * 13) % 280) - 90;
  embers.position.x = 22 * Math.cos(t * 0.52);
  let water = court.getObjectByName("water");
  if (water?.material.uniforms) water.material.uniforms.time.value = t;
  else if (water) water.material.opacity = 0.22 + Math.sin(t * 4) * 0.06;
  let bridge = court.getObjectByName("bridge");
  if (bridge) bridge.position.x = 72 * Math.sin(clock);
  court.getObjectByName("Loot").visible = court.getObjectByName(
    "Aura",
  ).visible = chest;
  court.getObjectByName("Portal").material.opacity = run.clear ? 0.9 : 0.12;
  if (chest || run.clear) {
    let a = chest ? box : gate;
    caption(chest ? (touchControls ? "◆" : "◆  E") : "↑  ВЫХОД", ...project(a.x, 52, a.y), "#ffe898");
  }
  renderer.render(world, cam);
}
