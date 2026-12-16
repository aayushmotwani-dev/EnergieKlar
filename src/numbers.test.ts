import { expect, test } from "vitest";
import {
  forecastMonths,
  future,
  highUsageKwh,
  lastYear,
  meterStart,
  scenario,
  tariff,
  weeks,
} from "./energy";

// Room and Landscape contain drawing coordinates instead of billing figures.
const files = import.meta.glob<string>(
  ["./*.tsx", "!./Room.tsx", "!./Landscape.tsx"],
  { query: "?raw", import: "default", eager: true },
);
const cents = [
  tariff.centsPerKwh,
  tariff.annualBaseCents,
  scenario.paidCents,
  scenario.currentMonthlyCents,
  lastYear.paidCents,
];
const model = new Set<number>([
  ...cents,
  ...cents.map((n) => n / 100),
  ...forecastMonths,
  scenario.annualKwh,
  lastYear.kwh,
  future,
  highUsageKwh,
  meterStart,
  weeks,
]);
// Reads 12.500, 12,500 and 12500 as the same number, and 0,34 as 0.34.
const value = (s: string) =>
  Number(
    /^\d{1,3}([.,]\d{3})+$/.test(s)
      ? s.replace(/[.,]/g, "")
      : s.replace(",", "."),
  );
const literals = (code: string) =>
  (
    code
      .replace(/\bsize=\{\d+\}/g, "")
      .match(/(?<![\w.,])\d+(?:[.,]\d+)*(?!\w)/g) ?? []
  ).filter((s) => model.has(value(s)));

test("screens take billing figures from energy.ts", () => {
  expect(Object.keys(files)).toContain("./Payment.tsx");
  for (const [file, code] of Object.entries(files))
    expect(literals(code), file).toEqual([]);
});
test("the literal check notices every number format", () => {
  expect(
    literals('"12.500 kWh" + 0.34 + "70 €" + 12800 + "€0.34" + size={17}'),
  ).toEqual(["12.500", "0.34", "70", "12800", "0.34"]);
});
