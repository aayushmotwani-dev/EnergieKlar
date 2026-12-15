import { test, expect } from "vitest";
import { project, change, defaults, meterError, july } from "./energy";
import mesh from "./room.json";

test("3,024 combined scenarios agree with an independent watt-hour calculation", () => {
  let runs = 0;
  for (const reading of [
    july,
    14021,
    14100,
    july + 5000,
    july + 5001,
    99999999,
  ])
    for (const monthly of [0, 7000, 8550, 9600, 12000, 9999999999, 1])
      for (const dryer of [0, 2, 3, 14])
        for (const washer of [0, 4, 14])
          for (const tv of [0, 21, 112])
            for (const light of [0, 168]) {
              const uses = { dryer, washer, tv, light };
              const delta =
                17 *
                (2000 * (dryer - 3) +
                  650 * (washer - 4) +
                  100 * (tv - 21) +
                  40 * (light - 35));
              const wh = (reading - 12500 + 879) * 1000 + delta;
              const total = 12800 + Math.floor((wh * 34 + 500) / 1000);
              const v = project(reading, monthly, uses);
              expect([
                v.totalCents,
                v.balanceCents,
                v.next,
                Math.round(v.kwh * 1000),
              ]).toEqual([
                total,
                total - 56000 - 4 * monthly,
                Math.max(0, Math.ceil((total - 56000) / 4)),
                wh,
              ]);
              runs++;
            }
  expect(runs).toBe(3024);
});

test("meter warning is exclusive and malformed readings cannot be confirmed", () => {
  expect(meterError(String(july + 5000), july)).toBe("");
  expect(meterError(String(july + 5001), july)).not.toBe("");
  for (const s of [
    "",
    " ",
    "9e4",
    "14.021",
    "14,021",
    "-14021",
    "000014021",
    "13834",
  ])
    expect(meterError(s, july, true)).not.toBe("");
  expect(change(defaults).cents).toBe(0);
});

test("the complete apartment has four valid targets and non-degenerate triangles", () => {
  expect(mesh.parts.map((p) => p.id)).toEqual([
    "room",
    ...Object.keys(defaults),
  ]);
  let triangles = 0;
  for (const { faces } of mesh.parts) {
    expect(faces.length % 12).toBe(0);
    for (let i = 0; i < faces.length; i += 12) {
      const [x, y, z, a, b, c, d, e, f, ...rgb] = faces.slice(i, i + 12);
      const area = Math.hypot(
        (b - y) * (f - z) - (c - z) * (e - y),
        (c - z) * (d - x) - (a - x) * (f - z),
        (a - x) * (e - y) - (b - y) * (d - x),
      );
      expect(area).toBeGreaterThan(1e-8);
      expect(
        rgb.every((ch) => Number.isInteger(ch) && ch >= 0 && ch <= 255),
      ).toBe(true);
      triangles++;
    }
  }
  expect(triangles).toBe(3026);
});
