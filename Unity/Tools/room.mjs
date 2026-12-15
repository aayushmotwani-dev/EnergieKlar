// The same low-poly mesh is consumed by Unity and the portable renderer.
// Coordinates in metres, Y up. Material colors are baked into face vertices.
import fs from "node:fs";
const parts = [];
let group;
function part(id) {
  group = { id, faces: [] };
  parts.push(group);
}
function tri(c, k, ...v) {
  group.faces.push(
    ...v.flat().map((n) => Math.round(n * 10000) / 10000),
    ...[0, 2, 4].map((i) =>
      Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k)),
    ),
  );
}
function quad(c, k, a, b, d, e) {
  tri(c, k, a, b, d);
  tri(c, k, a, d, e);
}
function box(x, y, z, w, h, d, c) {
  const v = Array.from({ length: 8 }, (_, i) => [
    x + (i & 1 ? 0.5 : -0.5) * w,
    y + (i & 2 ? 0.5 : -0.5) * h,
    z + (i & 4 ? 0.5 : -0.5) * d,
  ]);
  for (const [k, ...a] of [
    [0.93, 0, 1, 3, 2],
    [0.76, 1, 5, 7, 3],
    [1.06, 2, 3, 7, 6],
    [0.76, 4, 0, 2, 6],
    [0.65, 4, 5, 1, 0],
    [0.85, 5, 4, 6, 7],
  ])
    quad(c, k, ...a.map((j) => v[j]));
}
function drum(x, y, z, r, d, c, up = false, top = r) {
  const p = (a, t) => {
    const u = t ? top : r,
      h = (t - 0.5) * d;
    return [
      x + u * Math.cos(a),
      y + (up ? h : u * Math.sin(a)),
      z + (up ? u * Math.sin(a) : -h),
    ];
  };
  const mid = (t) => [
    x,
    y + (up ? (t - 0.5) * d : 0),
    z + (up ? 0 : (0.5 - t) * d),
  ];
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 14,
      b = ((i + 1) * Math.PI) / 14;
    quad(
      c,
      0.82 + 0.12 * (up ? -Math.sin(a) : Math.sin(a)),
      p(a, 0),
      p(a, 1),
      p(b, 1),
      p(b, 0),
    );
    tri(c, 1, mid(1), p(a, 1), p(b, 1));
    tri(c, 0.76, mid(0), p(a, 0), p(b, 0));
  }
}
part("room");
const pine = "16574d",
  ink = "183b42",
  cream = "fff7dc",
  wood = "d79a5e",
  glass = "286372";
box(0, -0.16, 0, 8.5, 0.32, 4.7, pine);
for (let i = 0; i < 15; i++)
  box(0, 0.01, -2.16 + i * 0.305, 8.42, 0.05, 0.3, i % 3 ? "e9c995" : "e6c18a");
box(0, 1.58, 2.24, 8.5, 3.2, 0.17, "a6d9cd");
box(-4.15, 1.58, 0, 0.2, 3.2, 4.67, "86bfad");
box(0, 0.16, 2.12, 8.2, 0.22, 0.07, cream);
box(-1.04, 1.57, 1.31, 0.13, 3.13, 1.92, "f7e7c7");
box(-2.56, 2.23, 2.12, 2.31, 1.3, 0.09, cream);
box(-2.56, 2.23, 2.05, 2.16, 1.16, 0.07, "83ccda");
box(-2.56, 2.23, 1.99, 0.065, 1.16, 0.07, cream);
box(-2.56, 1.58, 2, 2.48, 0.1, 0.38, wood);
drum(-1.95, 2.51, 1.99, 0.17, 0.025, "ffdf7b");
box(1.05, 0.44, 1.52, 3.1, 0.64, 0.91, wood);
for (const x of [-0.26, 2.35]) box(x, 0.12, 1.52, 0.11, 0.21, 0.6, ink);
for (const x of [0.04, 1.05, 2.06]) {
  box(x, 0.445, 1.04, 0.98, 0.55, 0.06, "f5c381");
  box(x, 0.57, 0.99, 0.22, 0.05, 0.04, ink);
}
box(1.23, 0.06, -0.66, 4.5, 0.03, 2.1, "478880");
box(1.23, 0.08, -0.66, 4.32, 0.02, 1.94, "83b5a3");
for (const x of [-0.56, -0.39, 2.85, 3.02])
  box(x, 0.094, -0.66, 0.042, 0.01, 1.94, cream);
for (const x of [0.15, 2.26]) box(x, 0.23, -1.34, 0.12, 0.3, 0.44, wood);
box(1.2, 0.42, -1.32, 2.77, 0.33, 0.94, pine);
box(1.2, 0.7, -1.76, 2.77, 0.7, 0.21, "216657");
for (const x of [0.59, 1.81]) box(x, 0.62, -1.25, 1.18, 0.19, 0.68, "4ba78d");
for (const x of [-0.12, 2.52]) box(x, 0.63, -1.3, 0.21, 0.52, 0.97, "338470");
for (let i = 0; i < 3; i++)
  box(
    2.1,
    2.55 - i * 0.085,
    2,
    0.8 - i * 0.11,
    0.08,
    0.24,
    ["d97945", cream, pine][i],
  );
box(2.34, 2.32, 1.99, 1.82, 0.1, 0.34, wood);
function plant(x, y, z, s) {
  drum(x, y + s * 0.23, z, s * 0.24, 0.45 * s, "d17950", true, 0.33 * s);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      r = i * 0.04 * s,
      h = s * (1.31 - i * 0.07);
    const b = [x, y + 0.36 * s, z],
      t = [x + Math.sin(a) * r * 2, h + y, z + Math.cos(a) * r * 2];
    const side = (k) => [
      x + Math.sin(a) * r + Math.cos(a) * s * k,
      y + h * 0.78,
      z + Math.cos(a) * r - Math.sin(a) * s * k,
    ];
    quad(i % 2 ? "39886b" : "69aa73", 1, b, side(0.15), t, side(-0.15));
  }
}
plant(-3.65, 0.06, -1.16, 0.83);
plant(2.94, 2.38, 1.99, 0.45);
for (let i = 0; i < 2; i++) {
  part(i ? "washer" : "dryer");
  const x = -3.27 + i * 1.41;
  box(x, 0.79, 1.19, 1.32, 1.48, 1.32, i ? "c7e4eb" : "fcf6ec");
  box(x, 1.35, 0.51, 1.28, 0.27, 0.06, "f7faf4");
  box(x + 0.25, 1.35, 0.468, 0.48, 0.16, 0.03, ink);
  box(x + 0.26, 1.35, 0.445, 0.28, 0.05, 0.02, "86ecc0");
  drum(x - 0.4, 1.35, 0.45, 0.095, 0.08, pine);
  drum(x, 0.7, 0.48, 0.49, 0.15, "769a98");
  drum(x, 0.7, 0.39, 0.416, 0.058, ink);
  drum(x, 0.7, 0.352, 0.33, 0.045, i ? glass : "93563a");
  drum(x, 0.7, 0.319, 0.22, 0.025, i ? "5294ab" : "d69345");
  drum(x - 0.1, 0.84, 0.29, 0.066, 0.02, cream);
}
part("tv");
box(1.08, 0.82, 1.57, 1.06, 0.08, 0.39, ink);
box(1.08, 1, 1.57, 0.14, 0.4, 0.14, ink);
box(1.08, 1.59, 1.47, 2.36, 1.35, 0.15, "142c37");
box(1.08, 1.59, 1.38, 2.22, 1.21, 0.04, "286979");
drum(1.68, 1.8, 1.34, 0.22, 0.02, "ffcd62");
tri("5dafa7", 1, [0, 1, 1.32], [0.77, 1.93, 1.32], [1.6, 1, 1.32]);
tri("83d6b1", 1, [0.71, 1, 1.3], [1.53, 1.59, 1.3], [2.18, 1, 1.3]);
part("light");
drum(3.35, 0.115, 0.5, 0.4, 0.13, ink, true);
drum(3.35, 1.2, 0.5, 0.041, 2.2, ink, true);
drum(3.35, 2.27, 0.5, 0.57, 0.74, "ffbc44", true, 0.36);
drum(3.35, 1.92, 0.5, 0.574, 0.07, "fff2b0", true);
const file = JSON.stringify({ parts });
fs.writeFileSync(
  new URL("../Assets/Resources/Room.json", import.meta.url),
  file,
);
console.log(parts.map((p) => [p.id, p.faces.length / 12]));
