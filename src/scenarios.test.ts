import { describe, it, expect } from "vitest";
import {
  bill,
  change,
  defaults,
  project,
  demoReading,
  meterStart,
  future,
  parseEuro,
  sliderMax,
  installment,
  maxMonthlyCents,
  meterError,
  july,
  forecast,
  appliances,
} from "./energy";
describe("scenarios", () => {
  it("reconciles an overview appliance choice with the current meter", () => {
    const draft = { ...defaults, dryer: defaults.dryer - 1 };
    const f = project(demoReading, 7000, draft);
    expect(f.kwh).toBe(demoReading - meterStart + future - change(draft).kwh);
    expect([f.totalCents, f.balanceCents]).toEqual([93244, 9244]);
  });
  it("starts on 31 August with a consistent chart, meter and balance", () =>
    expect(project(demoReading, 7000, defaults)).toMatchObject({
      toDate: 1521,
      august: 186,
      kwh: 2400,
      remaining: 879,
      totalCents: 94400,
      balanceCents: 10400,
      next: 9600,
    }));
  it("updates August, keeping future consumption fixed", () =>
    expect(project(14100, 7000, defaults)).toMatchObject({
      august: 265,
      kwh: 2479,
      remaining: 879,
      totalCents: 97086,
      balanceCents: 13086,
    }));
  it("counts the dryer over 17 weeks once", () => {
    const uses = { ...defaults, dryer: 2 };
    expect(change(uses)).toEqual({ kwh: 34, cents: 1156 });
    expect(change(uses, 52)).toEqual({ kwh: 104, cents: 3536 });
    expect(project(14021, 7000, uses)).toMatchObject({
      totalCents: 93244,
      balanceCents: 9244,
      next: 9311,
    });
  });
  it("handles a meter update and a dryer change together", () =>
    expect(project(14100, 7000, { ...defaults, dryer: 2 }).balanceCents).toBe(
      11930,
    ));
  it("supports zero activity without removing the fixed fee", () =>
    expect(
      project(july, 0, { washer: 0, light: 0, tv: 0, dryer: 0 }).remaining,
    ).toBeCloseTo(673.3));
  it("accepts each device maximum and rejects impossible usage", () => {
    for (const a of appliances) {
      expect(change({ ...defaults, [a.id]: a.max }).kwh).toBeLessThan(0);
      for (const x of [a.max + 1, -1, NaN, Infinity, 1.3])
        expect(() => change({ ...defaults, [a.id]: x })).toThrow();
    }
  });
  it("guards extreme and repeated readings", () => {
    expect(meterError("014100", july)).toBe("");
    expect(meterError(String(july), july)).toBe("");
    expect(meterError("20000", july)).toContain("hoch");
    expect(meterError("20000", july, true)).toBe("");
    expect(meterError("123456789", july, true)).not.toBe("");
    expect(() => project(13000, 0, defaults)).toThrow();
  });
  it("accepts euro and cent input", () => {
    expect(parseEuro("85,50")).toBe(8550);
    expect(parseEuro("0.01")).toBe(1);
    expect(parseEuro("0")).toBe(0);
  });
  it("accepts amounts that are half typed or copied from the app", () => {
    for (const s of [
      "85",
      "85,",
      "85.",
      "85,0",
      "€85.00",
      "85,00\u00a0€",
      " 85 ",
    ])
      expect(parseEuro(s), s).toBe(8500);
  });
  it("gives the payment slider room for every allowed amount", () => {
    expect(sliderMax(0)).toBe(16000);
    expect(sliderMax(16000)).toBe(16000);
    expect(sliderMax(16001)).toBe(17000);
    expect(sliderMax(maxMonthlyCents)).toBe(maxMonthlyCents);
    expect(sliderMax(99999999)).toBe(maxMonthlyCents);
  });
  it("rejects invalid monetary values", () => {
    for (const n of [
      "-2",
      "1e4",
      "1.235",
      "1.000,00",
      "",
      "€",
      ",",
      "1,2.0",
      "8 5",
      "123456789",
    ])
      expect(parseEuro(n)).toBeNull();
  });
  it("allows settlement without another payment", () => {
    expect(installment(1234, 100, 0)).toBeNull();
    expect(installment(1234, 1300, 4)).toBe(0);
    expect(forecast(7000, 2400, 56000, 0).balanceCents).toBe(38400);
  });
  it("rounds up by a cent when necessary", () => {
    expect(installment(94401, 56000, 4)).toBe(9601);
    expect(bill(1.25, 0).usageCents).toBe(43);
  });
  it("handles a missed payment", () =>
    expect(forecast(7000, 2400, 49000, 4).balanceCents).toBe(17400));
  it("rejects unsafe calculations", () => {
    expect(() => bill(Number.MAX_VALUE, 0)).toThrow();
    expect(() => forecast(7000, 2400, 56000, -1)).toThrow();
  });
});
