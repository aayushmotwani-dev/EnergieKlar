import { describe, it, expect } from "vitest";
import {
  bill,
  forecast,
  recommendedMonthlyCents,
  annualEnergy,
  meterError,
  isApplianceMessage,
  isHoverMessage,
} from "./energy";
describe("billing", () => {
  it("reconciles forecast", () => {
    expect(forecast(7000).balanceCents).toBe(10400);
    expect(recommendedMonthlyCents).toBe(9600);
    expect(forecast(9600).balanceCents).toBe(0);
  });
  it("handles credit and zero usage", () => {
    expect(forecast(12000).balanceCents).toBe(-9600);
    expect(bill(0, 0).totalCents).toBe(12800);
  });
  it("rejects invalid input", () => {
    expect(() => bill(-1, 0)).toThrow();
    expect(() => forecast(NaN)).toThrow();
  });
  it("reconciles prior bill", () =>
    expect(bill(2200, 84000).balanceCents).toBe(3600));
});
describe("simulator", () => {
  it("converts weekly cycles to annual energy", () =>
    expect(annualEnergy(2, 3)).toBe(312));
  it("handles zero", () => expect(annualEnergy(0.65, 0)).toBe(0));
  it("rejects negative values", () =>
    expect(() => annualEnergy(1, -1)).toThrow());
});
describe("meter and bridge", () => {
  it("checks missing, decimal, lower and extreme readings", () => {
    for (const v of ["", "12.5", "12499", "20000", "-1"])
      expect(meterError(v, 12500)).not.toBe("");
    expect(meterError("12500", 12500)).toBe("");
    expect(meterError("14021", 12500)).toBe("");
  });
  it("validates messages", () => {
    expect(
      isApplianceMessage({
        version: 1,
        type: "appliance:selected",
        id: "washer",
      }),
    ).toBe(true);
    expect(
      isApplianceMessage({
        version: 2,
        type: "appliance:selected",
        id: "washer",
      }),
    ).toBe(false);
    expect(
      isApplianceMessage({
        version: 1,
        type: "appliance:selected",
        id: "unknown",
      }),
    ).toBe(false);
  });
});

it("accepts only versioned appliance hover changes or an explicit clear", () => {
  const valid = { version: 1, type: "appliance:hovered", id: "light" };
  for (const id of ["light", "dryer", "washer", "tv", null])
    expect(isHoverMessage({ ...valid, id })).toBe(true);
  for (const bad of [
    null,
    [],
    Object.create(valid),
    { ...valid, x: 0 },
    { ...valid, id: "room" },
    { ...valid, id: undefined },
    { ...valid, version: "1" },
    { ...valid, type: "appliance:selected" },
  ])
    expect(isHoverMessage(bad)).toBe(false);
  expect(
    isApplianceMessage({ ...valid, type: "appliance:selected", id: null }),
  ).toBe(false);
});
