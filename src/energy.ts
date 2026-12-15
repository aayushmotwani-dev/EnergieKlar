export const tariff = { centsPerKwh: 34, annualBaseCents: 12800 } as const;
export const scenario = {
  annualKwh: 2400,
  paidCents: 56000,
  remainingMonths: 4,
  currentMonthlyCents: 7000,
} as const;
export const money = (cents: number) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(
    cents / 100,
  );
export const decimal = (n: number, digits = 2) =>
  new Intl.NumberFormat("de-DE", { maximumFractionDigits: digits }).format(n);
export const history = [240, 215, 200, 180, 170, 160, 170] as const;
export const meterStart = 12500;
export const july = meterStart + history.reduce((s, n) => s + n, 0);
export const demoReading = 14021;
export const future = 879;
export const weeks = 17;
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
export const recommendedMonthlyCents = installment(
  bill(scenario.annualKwh, 0).totalCents,
  scenario.paidCents,
  scenario.remainingMonths,
)!;
export const appliances = [
  {
    id: "dryer",
    name: "Wäschetrockner",
    kwhPerUse: 2,
    uses: 3,
    unit: "Trockengänge",
    max: 14,
  },
  {
    id: "washer",
    name: "Waschmaschine",
    kwhPerUse: 0.65,
    uses: 4,
    unit: "Waschgänge",
    max: 14,
  },
  {
    id: "tv",
    name: "Fernseher",
    kwhPerUse: 0.1,
    uses: 21,
    unit: "Stunden",
    max: 112,
  },
  {
    id: "light",
    name: "Beleuchtung",
    kwhPerUse: 0.04,
    uses: 35,
    unit: "Stunden",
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
export function meterError(raw: string, previous: number, confirmed = false) {
  if (!raw.trim()) return "Bitte geben Sie Ihren Zählerstand ein.";
  if (!/^\d{1,8}$/.test(raw.trim()))
    return "Bitte geben Sie bis zu acht Ziffern ohne Punkte oder Kommas ein, zum Beispiel 14021.";
  const value = Number(raw);
  if (value < previous)
    return "Der Stand liegt unter dem Juli-Wert. Prüfen Sie Zählernummer und Register. Zählerwechsel und Überlauf sind in dieser Demo nicht abgebildet.";
  if (value - previous > 5000 && !confirmed)
    return "Der Verbrauch ist ungewöhnlich hoch. Bitte prüfen Sie den Wert.";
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
    payments: monthly * 4,
    next: installment(f.totalCents, scenario.paidCents, 4)!,
  };
}
export function parseEuro(s: string) {
  if (!/^\d{1,8}([.,]\d{1,2})?$/.test(s.trim())) return null;
  return Math.round(Number(s.replace(",", ".")) * 100);
}
export function isApplianceMessage(
  value: unknown,
): value is { version: 1; type: "appliance:selected"; id: ApplianceId } {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    v.version === 1 &&
    v.type === "appliance:selected" &&
    appliances.some((a) => a.id === v.id)
  );
}
