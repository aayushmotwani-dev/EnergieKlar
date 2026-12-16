export const tariff = { centsPerKwh: 34, annualBaseCents: 12800 } as const;
export const scenario = {
  annualKwh: 2400,
  paidCents: 56000,
  remainingMonths: 4,
  currentMonthlyCents: 7000,
} as const;
export const history = [240, 215, 200, 180, 170, 160, 170] as const;
export const meterStart = 12500;
export const july = meterStart + history.reduce((s, n) => s + n, 0);
export const demoReading = 14021;
export const forecastMonths = [190, 207, 227, 255] as const;
export const future = forecastMonths.reduce((s, n) => s + n, 0);
export const weeks = 17;
export const lastYear = { kwh: 2200, paidCents: 84000 } as const;
export const highUsageKwh = 5000;
export const maxMonthlyCents = 100000;
function natural(n: number) {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError("Invalid amount");
}
export function bill(kwh: number, paidCents: number) {
  if (!Number.isFinite(kwh) || kwh < 0)
    throw new RangeError("Invalid consumption");
  natural(paidCents);
  const usageCents = Math.round(
    (Math.round(kwh * 1000) * tariff.centsPerKwh) / 1000,
  );
  const totalCents = usageCents + tariff.annualBaseCents;
  natural(totalCents);
  return { usageCents, totalCents, balanceCents: totalCents - paidCents };
}
export function forecast(
  monthlyCents: number,
  kwh: number = scenario.annualKwh,
  paid: number = scenario.paidCents,
  remaining: number = scenario.remainingMonths,
) {
  natural(monthlyCents);
  natural(paid);
  natural(remaining);
  return bill(kwh, paid + monthlyCents * remaining);
}
export function installment(total: number, paid: number, count: number) {
  natural(total);
  natural(paid);
  natural(count);
  if (count === 0) return null;
  return Math.max(0, Math.ceil((total - paid) / count));
}
export const appliances = [
  {
    id: "dryer",
    kwhPerUse: 2,
    uses: 3,
    max: 14,
  },
  {
    id: "washer",
    kwhPerUse: 0.65,
    uses: 4,
    max: 14,
  },
  {
    id: "tv",
    kwhPerUse: 0.1,
    uses: 21,
    max: 112,
  },
  {
    id: "light",
    kwhPerUse: 0.04,
    uses: 35,
    max: 168,
  },
] as const;
export type ApplianceId = (typeof appliances)[number]["id"];
export type Uses = Record<ApplianceId, number>;
export const defaults = Object.fromEntries(
  appliances.map((a) => [a.id, a.uses]),
) as Uses;
export function annualEnergy(kwhPerUse: number, weeklyUses: number) {
  if (
    !Number.isFinite(kwhPerUse) ||
    !Number.isFinite(weeklyUses) ||
    kwhPerUse < 0 ||
    weeklyUses < 0
  )
    throw new RangeError("Invalid usage");
  return Math.round(kwhPerUse * weeklyUses * 52 * 1000) / 1000;
}
export function change(uses: Uses, period = weeks) {
  natural(period);
  let wh = 0;
  for (const a of appliances) {
    const n = uses[a.id];
    natural(n);
    if (n > a.max) throw new RangeError("Outside range");
    wh += (a.uses - n) * Math.round(a.kwhPerUse * 1000) * period;
  }
  return {
    kwh: wh / 1000,
    cents:
      Math.round((Math.abs(wh) * tariff.centsPerKwh) / 1000) * Math.sign(wh),
  };
}
export function meterError(
  raw: string,
  previous: number,
  confirmed = false,
  lang: "de" | "en" = "de",
) {
  const en = lang === "en";
  if (!raw.trim())
    return en
      ? "Enter your meter reading."
      : "Bitte geben Sie Ihren Zählerstand ein.";
  if (!/^\d{1,8}$/.test(raw.trim()))
    return en
      ? "Enter up to eight digits without punctuation, for example 14021."
      : "Bitte geben Sie bis zu acht Ziffern ohne Punkte oder Kommas ein, zum Beispiel 14021.";
  const value = Number(raw);
  if (value < previous)
    return en
      ? "This reading is lower than July’s. Check the meter number and register. This demo does not cover replacement meters or rollovers."
      : "Der Stand liegt unter dem Juli-Wert. Prüfen Sie Zählernummer und Register. Zählerwechsel und Überlauf sind in dieser Demo nicht abgebildet.";
  if (value - previous > highUsageKwh && !confirmed)
    return en
      ? "Usage is unusually high. Please check the reading."
      : "Der Verbrauch ist ungewöhnlich hoch. Bitte prüfen Sie den Wert.";
  return "";
}
export function project(reading: number, monthly: number, uses: Uses) {
  if (meterError(String(reading), july, true))
    throw new RangeError("Invalid reading");
  const august = reading - july,
    toDate = reading - meterStart,
    remaining = future - change(uses).kwh;
  const kwh = Math.round((toDate + remaining) * 1000) / 1000;
  const f = forecast(monthly, kwh);
  return {
    ...f,
    august,
    toDate,
    kwh,
    remaining,
    payments: monthly * scenario.remainingMonths,
    next: installment(
      f.totalCents,
      scenario.paidCents,
      scenario.remainingMonths,
    )!,
  };
}
export type Plan = ReturnType<typeof project>;
// A trailing separator stays valid while the cents are being typed.
export function parseEuro(s: string) {
  const amount = s.replace(/^[\s€]+|[\s€]+$/g, "");
  if (!/^\d{1,8}([.,]\d{0,2})?$/.test(amount)) return null;
  return Math.round(Number(amount.replace(",", ".")) * 100);
}
export const sliderMax = (cents: number) =>
  Math.min(maxMonthlyCents, Math.max(16000, Math.ceil(cents / 1000) * 1000));
function message(value: unknown, type: string, nullable: boolean) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return (
    Object.keys(v).length === 3 &&
    ["version", "type", "id"].every((key) => Object.hasOwn(v, key)) &&
    v.version === 1 &&
    v.type === type &&
    ((nullable && v.id === null) || appliances.some((a) => a.id === v.id))
  );
}
export function isApplianceMessage(
  value: unknown,
): value is { version: 1; type: "appliance:selected"; id: ApplianceId } {
  return message(value, "appliance:selected", false);
}
export function isHoverMessage(
  value: unknown,
): value is { version: 1; type: "appliance:hovered"; id: ApplianceId | null } {
  return message(value, "appliance:hovered", true);
}

// The colour of an amount. Positive means the household pays more.
export const tone = (extra: number) =>
  extra > 0 ? "cost" : extra < 0 ? "saving" : "";
