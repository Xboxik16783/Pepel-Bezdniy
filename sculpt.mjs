import { gzipSync } from "node:zlib";
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import fs from "node:fs";
global.FileReader = class {
  async readAsArrayBuffer(b) {
    this.result = await b.arrayBuffer();
    this.onloadend();
  }
};
const root = new T.Scene(),
  V = T.Vector3,
  pi = Math.PI;
let group,
  parts = [],
  seed = 77;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function model(n) {
  group = new T.Group();
  group.name = n;
  root.add(group);
}
function bake(n, x = 0, y = 0, z = 0, metal = 0.35, rough = 0.51) {
  let m = new T.Mesh(
    mergeVertices(mergeGeometries(parts)),
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: metal,
      roughness: rough,
      side: T.DoubleSide,
    }),
  );
  m.name = group.name + "_" + n;
  m.position.set(x, y, z);
  group.add(m);
  parts = [];
}
function add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  if (g.index) g = g.toNonIndexed();
  g.rotateX(rx);
  g.rotateY(ry);
  g.rotateZ(rz);
  g.translate(x, y, z);
  let col = new T.Color(color),
    arr = [];
  for (let i = 0; i < g.attributes.position.count; i++)
    arr.push(...col.toArray());
  g.setAttribute("color", new T.Float32BufferAttribute(arr, 3));
  parts.push(g);
}
function block(c, x, y, z, w, h, d, angle = 0, b = 0.5) {
  add(
    b ? new RoundedBoxGeometry(w, h, d, 1, b) : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
    0,
    0,
    angle,
  );
}
function ball(c, x, y, z, w, h, d, a = 0) {
  add(new T.SphereGeometry(1, 10, 7).scale(w, h, d), c, x, y, z, 0, 0, a);
}
// Elliptical cross sections with offset centres, ridges and tapered edges
function form(c, rows, n = 10, flute = 0) {
  let v = [],
    uv = [],
    idx = [];
  rows.forEach(([y, w, d, x = 0, z = 0], j) => {
    for (let i = 0; i <= n; i++) {
      let a = (2 * pi * i) / n,
        r = i % 2 ? 1 - flute : 1,
        b = v.length / 3;
      v.push(x + Math.sin(a) * w * r, y, z + Math.cos(a) * d * r);
      uv.push(i / n, j / (rows.length - 1));
      if (j && i) idx.push(b - n - 2, b - n - 1, b, b - n - 2, b, b - 1);
    }
  });
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  add(g, c);
}
function spine(c, r, ...pts) {
  let curve = new T.CatmullRomCurve3(pts.map((a) => new V(...a))),
    g = new T.TubeGeometry(curve, 9, 1, 6),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let f = Math.floor(i / 7) / 9,
      a = curve.getPointAt(f),
      v = new V()
        .fromBufferAttribute(p, i)
        .sub(a)
        .multiplyScalar(r * (1 - f * 0.985))
        .add(a);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  add(g, c);
}
let gold = 0xe8b66b,
  black = 0x191622,
  red = 0xb71624,
  bone = 0xebd6b6,
  silver = 0xd8ebff;
for (let k = -1; k <= 9; k++) {
  model(k < 0 ? "Kael" : "Enemy" + k);
  let hero = k < 0,
    priest = k === 7 || k === 4,
    rooted = k === 8,
    brute = [2, 6, 9].includes(k),
    plate = hero
      ? 0x7993b3
      : brute
        ? 0x55455a
        : priest
          ? 0x377790
          : rooted
            ? 0x655339
            : 0x843936;
  let cloth = hero ? red : priest ? 0x154668 : k === 9 ? 0x572078 : 0x341425,
    trim = hero || brute || priest ? gold : bone,
    gem =
      hero || priest
        ? 0x66ffff
        : k === 5 || rooted
          ? 0xb4ff35
          : k === 9
            ? 0xff6dff
            : 0xff4429;
  // Breastplate, gorget, fluted faulds, vambraces
  form(black, [
    [20, 9, 6],
    [31, 7, 5],
    [41, 11, 6],
    [46, 6, 5],
    [47, 0, 0],
  ]);
  for (let j = 0; j < 4; j++) {
    let y = 19 + j * 4,
      w = 11 - j;
    form(
      plate,
      [
        [y, w, 7],
        [y + 4, w - 1, 6],
        [y + 5, w - 3, 5],
      ],
      16,
      0.09,
    );
    form(
      trim,
      [
        [y, w + 0.2, 7.2],
        [y + 0.65, w + 0.3, 7.3],
      ],
      16,
      0.09,
    );
  }
  form(
    plate,
    [
      [29, 6, 6],
      [36, 11, 9],
      [42, 12, 7],
      [46, 5, 4],
    ],
    16,
    0.09,
  );
  form(black, [
    [25, 10, 7.7],
    [28, 10, 7.6],
  ]);
  block(trim, 0, 26, 7.7, 5, 3, 1);
  for (let s of [-1, 1]) {
    spine(trim, 1, [s * 10, 42, 4], [s * 5, 38, 8], [0, 32, 8]);
    for (let l = 0; l < 3; l++)
      spine(
        trim,
        0.8,
        [s * 9, 40 - l * 2, 5],
        [s * 6, 38 - l * 2, 7],
        [0, 35 - l * 2, 8],
      );
    ball(trim, s * 7, 27, 5.8, 1, 1, 1);
  }
  ball(gem, 0, 39, 8.3, 2, 3, 1);
  if (k === 5) {
    ball(0x73931d, 0, 32, 3, 13, 13, 11);
    for (let i = 0; i < 12; i++)
      ball(gem, Math.sin(i * 4) * 9, 28 + i, 12, 2, 2, 2);
  }
  if (priest)
    form(
      cloth,
      [
        [1, 18, 13],
        [17, 12, 8],
        [30, 8, 6],
      ],
      20,
      0.21,
    );
  if (rooted)
    for (let j = 0; j < 12; j++) {
      let x = Math.sin(j * 5),
        z = Math.cos(j * 5);
      spine(
        plate,
        4,
        [0, 32, 0],
        [10 * x, 15, 9 * z],
        [14 * x, 3, 17 * z],
        [28 * x, 1, 27 * z],
      );
    }
  bake("Body");
  form(
    cloth,
    [
      [-4, 9, 8],
      [0, 8, 7],
      [8, 6, 6],
      [12, 3, 3, 0, -1],
      [13, 0, 0, 0, -3],
    ],
    14,
    0.05,
  );
  ball(black, 0, 3, 4, 5.9, 6, 4);
  for (let s of [-1, 1]) {
    ball(gem, s * 2.6, 4, 7.8, 1.85, 0.63, 0.45, s * 0.28);
    spine(trim, 0.9, [s * 6, -1, 5], [s * 6, 6, 5], [0, 10, 6]);
    if (!hero) {
      spine(
        rooted ? plate : bone,
        2.6,
        [s * 5, 6, 0],
        [s * 10, 9, -1],
        [s * (brute ? 17 : 12), 15, -4],
        [s * 10, brute ? 24 : 18, -6],
      );
      if (rooted || k === 9)
        for (let j = 0; j < 4; j++)
          spine(
            trim,
            1.6,
            [s * 10, 10, 0],
            [s * (15 + j), 14 + j * 3, 0],
            [s * (25 - j), 17 + j * 4, -4],
          );
    }
  }
  if (priest || k === 9)
    form(
      trim,
      [
        [7, 7, 7],
        [10, 8, 8],
        [22, 0, 2],
      ],
      8,
      0.18,
    );
  if (hero) {
    form(0x273141, [
      [-2, 3, 6, 0, 2],
      [2, 5, 5, 0, 4],
      [3, 4, 4, 0, 4],
    ]);
    spine(gold, 0.7, [0, 10, 6], [0, 6, 8], [0, 0, 9]);
  }
  bake("Head", 0, 46, 1);
  for (let s of [-1, 1]) {
    let side = s < 0 ? "L" : "R";
    form(black, [
      [-23, 3, 3],
      [-13, 4, 4, 0, 1],
      [-3, 5, 5],
      [2, 4, 4],
    ]);
    form(
      plate,
      [
        [-21, 3.5, 4],
        [-12, 4.7, 5, 0, 1],
        [-9, 3, 3, 0, 1],
      ],
      10,
      0.1,
    );
    ball(plate, 0, -11, 4, 4, 4, 2);
    block(black, 0, -22, 2, 8, 5, 13, 0, 1.6);
    block(trim, 0, -23, 7, 8, 2, 3);
    bake("Leg" + side, s * 5, 24);
    ball(black, 0, -6, 0, 4, 9, 4);
    form(plate, [
      [-20, 3, 3, 0, 6],
      [-12, 4, 4, 0, 1],
      [-9, 3, 3],
    ]);
    ball(black, 0, -20, 6, 3.5, 4, 4);
    for (let j = 0; j < 3; j++) {
      let y = -6 + j * 4,
        w = (brute ? 10 : 7) - j;
      form(
        plate,
        [
          [y, w, w],
          [y + 3, w - 1, w - 1],
          [y + 6, 0.1, 0.1],
        ],
        12,
        0.06,
      );
      form(
        trim,
        [
          [y, w + 0.1, w + 0.1],
          [y + 0.75, w + 0.2, w + 0.2],
        ],
        12,
        0.06,
      );
    }
    if (!hero)
      for (let j = 0; j < 3; j++)
        spine(
          bone,
          1.8,
          [s * 3, 1, j * 3 - 3],
          [s * 7, 4, j * 3 - 3],
          [s * (brute ? 15 : 10), 10 + j * 2, j * 3 - 5],
        );
    if (s === -1 && k === 2) {
      form(plate, [
        [-32, 0, 0, 0, 14],
        [-24, 12, 3, 0, 14],
        [-4, 13, 3, 0, 14],
        [1, 0, 0, 0, 14],
      ]);
      block(gold, 0, -14, 17, 2, 30, 1);
      block(gold, 0, -11, 17, 19, 2, 1);
    }
    bake("Arm" + side, s * (brute ? 14 : 12), 42);
    if (s === 1 || hero || k === 3) {
      let weapons = hero
        ? ["Blade", "Axe", "Twin"]
        : [
            k === 6
              ? "Axe"
              : priest || rooted
                ? "Staff"
                : k === 1
                  ? "Pike"
                  : "Blade",
          ];
      for (let w of weapons) {
        let staff = w === "Pike" || w === "Staff",
          y = staff ? 44 : w === "Axe" ? 25 : 8;
        form(
          0x804738,
          [
            [-(staff ? 20 : 9), 1.2, 1.2],
            [y, 1.3, 1.3],
          ],
          7,
        );
        ball(trim, 0, -8, 0, 2, 2, 2);
        if (w === "Axe") {
          block(trim, 0, 21, 0, 6, 9, 4);
          for (let d of [-1, 1])
            form(
              silver,
              [
                [10, 0.1, 0.1, d * 13],
                [18, 5, 1, d * 9],
                [24, 7, 2, d * 7],
                [31, 0.1, 0.1, d * 11],
              ],
              6,
            );
        } else if (w === "Staff") {
          ball(gem, 0, 42, 0, 4, 6, 4);
          for (let d of [-1, 1])
            spine(gold, 2, [0, 34, 0], [d * 6, 42, 0], [d * 3, 52, 0]);
        } else {
          block(trim, 0, y, 0, 14, 2, 3);
          form(
            silver,
            [
              [y, 2, 1],
              [y + 4, 3, 1],
              [y + (staff ? 13 : w === "Twin" ? 21 : 30), 1.7, 0.7],
              [y + (staff ? 18 : w === "Twin" ? 26 : 37), 0, 0],
            ],
            4,
          );
        }
        bake(side + w, 0, -20, 6, 0.65, 0.28);
      }
    }
  }
  if (hero || priest || brute || k === 3) {
    for (let i = -5; i <= 5; i++) {
      let x = i * 2,
        drop = -(34 + rand() * 8);
      form(
        cloth,
        [
          [drop, 2, 0.6, x * 1.75, -11 + Math.sin(i * 4) * 2],
          [-19, 1.95, 1, x * 1.32, -6 + Math.cos(i * 4)],
          [-6, 1.5, 1, x, -2],
          [1, 1.6, 1, x * 0.83, 0],
        ],
        6,
      );
      if (Math.abs(i) === 5)
        spine(trim, 0.9, [x, 0, 0], [x * 1.4, -20, -6], [x * 1.8, drop, -11]);
    }
    bake("Cape", 0, 45, -6, 0.04, 0.88);
  }
  if (k === 9 || k === 3)
    for (let s of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        let x = s * (46 - j * 5);
        spine(plate, 2.6, [0, 0, 0], [s * 28, 29, -8], [x, 4 - j * 6, -13]);
        form(
          cloth,
          [
            [3 - j * 6, 0, 0, x, -13],
            [11 - j * 4, 5, 1, x * 0.86, -11],
            [30, 1, 1, s * 28, -8],
          ],
          6,
        );
      }
      bake(s < 0 ? "WingL" : "WingR", 0, 40, -5);
    }
}

let stone = 0x645e60,
  ash = 0x413e45;
model("Court");
for (let i = -5; i <= 5; i++)
  for (let j = -5; j <= 5; j++) {
    let a = rand() * 0.23 + 0.24;
    block(
      new T.Color(a * 0.84, a * 0.81, a * 0.8),
      i * 37 + (j % 2) * 13,
      -5 - rand() * 0.7,
      j * 37,
      36.7,
      10,
      36.8,
      0,
      1.1,
    );
  }
block(ash, 0, -10, 0, 416, 14, 416, 0, 0);
for (let s of [-1, 1])
  for (let i = -5; i < 6; i++) block(stone, s * 186, 0, i * 36, 12, 8, 35);
bake("Slabs", 0, 0, 0, 0.1, 0.79);
model("Arch");
for (let s of [-1, 1]) {
  for (let j = 0; j < 6; j++) block(stone, 42 * s, j * 13 + 6, 0, 17, 12.7, 23);
  for (let j = 0; j < 9; j++) {
    let a = ((j + 0.5) * pi) / 18;
    block(
      j % 2 ? stone : ash,
      42 * s * Math.cos(a),
      77 + 42 * Math.sin(a),
      0,
      19,
      7.4,
      23,
      s * a,
      0.36,
    );
  }
  for (let y of [4, 71, 78]) block(ash, 42 * s, y, 0, 24, 6, 29);
  form(ash, [
    [79, 9, 9, 42 * s],
    [103, 6, 6, 42 * s],
    [139, 0, 0, 42 * s],
  ]);
}
bake("Vault");
model("Pillar");
form(
  stone,
  [
    [0, 17, 17],
    [7, 17, 17],
    [11, 13, 13],
    [15, 11, 11],
    [72, 10, 10],
    [77, 15, 15],
    [82, 15, 15],
    [86, 0, 0],
  ],
  24,
  0.13,
);
for (let y of [13, 18, 66, 73, 81])
  form(
    ash,
    [
      [y, 13, 13],
      [y + 2, 14, 14],
      [y + 3, 10, 10],
    ],
    12,
  );
bake("Stone");
model("House");
for (let j = 0; j < 6; j++)
  for (let i = -3; i <= 3; i++)
    if (j < 2 || i % 2 === 0)
      block(stone, i * 17, 6 + j * 11, 0, 16.7, 10.6, 17, 0, 0);
for (let s of [-1, 1]) {
  block(black, s * 31, 84, 0, 81, 5, 78, -s * 0.61);
  block(ash, s * 31, 84, 41, 81, 6, 6, -s * 0.61);
}
block(ash, 35, 84, -10, 15, 78, 18);
bake("Wall");
model("Tree");
for (let i = 0; i < 15; i++) {
  let x = Math.cos(i * 14),
    z = Math.sin(i * 14);
  spine(
    0x752e2a,
    6,
    [0, 31, 0],
    [x * 18, 3, z * 18],
    [x * 38, 1, z * 21],
    [x * 59, 0, z * 38],
  );
  spine(
    0x452729,
    8,
    [0, 10, 0],
    [x * 7, 57, z * 9],
    [x * 37, 70 + rand() * 60, z * 27],
    [x * 49, 142, z * 50],
  );
}
bake("Roots");
model("Rubble");
for (let i = 0; i < 19; i++)
  add(
    new T.DodecahedronGeometry(3 + rand() * 6).scale(1, 0.77, 1),
    rand() > 0.5 ? ash : stone,
    rand() * 34 - 17,
    rand() * 6,
    rand() * 21 - 11,
    rand(),
    rand(),
  );
bake("Stones");
model("Platform");
block(ash, 0, -2, 0, 70, 7, 68, 0, 1.4);
for (let s of [-1, 1]) {
  block(gold, 0, 1.5, 31 * s, 70, 1, 1, 0, 0);
  block(gold, 31 * s, 1.5, 0, 1, 1, 64, 0, 0);
}
add(new T.TorusGeometry(20, 0.72, 4, 8), 0xcf90fa, 0, 1.6, 0, pi / 2);
for (let d of [-1, 1])
  add(new T.BoxGeometry(24, 0.5, 1), 0xdc9fff, 0, 1.6, 0, 0, d * 0.8);
bake("Deck");
model("Chest");
block(0x693729, 0, 8, 0, 35, 16, 21);
form(
  0x813b1d,
  [
    [15, 19, 11],
    [21, 18, 10],
    [25, 15, 7],
    [26, 0, 0],
  ],
  10,
);
for (let x of [-14, 0, 14]) block(gold, x, 13, 0, 3, 26, 22);
block(gold, 0, 15, 0, 37, 3, 23);
block(black, 0, 14, 12, 6, 7, 2);
bake("Treasure");
model("Seal");
form(
  0xbf77f9,
  [
    [4, 0, 0],
    [28, 13, 13],
    [56, 0, 0],
  ],
  6,
);
add(new T.TorusGeometry(24, 1.5, 5, 24), gold, 0, 29, 0);
bake("Rune");
let result = await new GLTFExporter().parseAsync(root, { binary: true });
fs.writeFileSync("eyrdan.glb", Buffer.from(result));
fs.writeFileSync(
  "eyrdan.js",
  'const modelData="' + gzipSync(Buffer.from(result)).toString("base64") + '";',
);
