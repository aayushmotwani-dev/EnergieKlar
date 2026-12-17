import { useState } from "react";
import { Lightbulb, RotateCcw, Tv, WashingMachine, Wind } from "lucide-react";
import {
  annualEnergy,
  appliances,
  change,
  defaults,
  project,
  tariff,
  tone,
  weeks,
  type ApplianceId,
  type Uses,
} from "./energy";
import { useLocale } from "./locale";
import { Rows } from "./Rows";
import { Primary } from "./Primary";
import { Counter } from "./Counter";
import Room from "./Room";

const deviceIcons = {
  dryer: Wind,
  washer: WashingMachine,
  tv: Tv,
  light: Lightbulb,
};

export function Lab({
  initial,
  hint,
  dismiss,
  uses,
  apply,
  go,
  reading,
  monthly,
}: {
  reading: number;
  monthly: number;
  initial: ApplianceId;
  hint: boolean;
  dismiss: () => void;
  uses: Uses;
  apply: (v: Uses) => void;
  go: () => void;
}) {
  const { t, en, money, decimal, amount, balance, device, unit, rate } =
    useLocale();

  const [focus, setFocus] = useState<ApplianceId | null>(null),
    [over, setOver] = useState<ApplianceId | null>(null);
  const [id, pick] = useState<ApplianceId>(initial),
    [draft, update] = useState(uses);
  const a = appliances.find((a) => a.id === id)!,
    year = change(draft, 52),
    rest = change(draft, weeks),
    diff = draft[id] - a.uses;
  const next = project(reading, monthly, draft),
    base = project(reading, monthly, defaults),
    savedCents = base.totalCents - next.totalCents,
    // Amounts have no sign, so extra cost raises a balance due but lowers a credit.
    sign =
      savedCents === 0
        ? ""
        : savedCents < 0 === base.balanceCents >= 0
          ? "+\u00a0"
          : "−\u00a0",
    result =
      rest.kwh >= 0
        ? t("Ersparnis bis Jahresende", "Savings by year-end")
        : t("Mehrkosten bis Jahresende", "Extra cost by year-end"),
    yearlyKwh = annualEnergy(a.kwhPerUse, draft[id]),
    diffCents = Math.round(
      Math.abs(diff) * weeks * a.kwhPerUse * tariff.centsPerKwh,
    );
  return (
    <div className="layout">
      <section className="card">
        <h2>{t("Geräte im Haushalt", "Household appliances")}</h2>
        <Room
          uses={draft}
          keyboard={over ?? focus}
          id={id}
          pick={pick}
          hint={hint}
          dismiss={dismiss}
        />
        <div className="devices">
          {appliances.map((item) => {
            const Icon = deviceIcons[item.id];
            return (
              <button
                key={item.id}
                aria-pressed={id === item.id}
                onFocus={(e) => {
                  if (e.currentTarget.matches(":focus-visible"))
                    setFocus(item.id);
                }}
                onBlur={() => setFocus(null)}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse" || e.pointerType === "pen")
                    setOver(item.id);
                }}
                onPointerDown={() => setFocus(null)}
                onPointerLeave={() => setOver(null)}
                onClick={() => {
                  dismiss();
                  pick(item.id);
                }}
              >
                <Icon />
                {device(item.id)}
                {draft[item.id] !== item.uses && <span className="mark" />}
              </button>
            );
          })}
        </div>
        <div className="between">
          <h3>
            {unit(id)} {t("pro Woche", "per week")}
          </h3>
          <span className="chip">
            {t("Bisher", "Original")} {a.uses}
          </span>
        </div>
        <Counter
          label={unit(id)}
          unit={unit(id, draft[id])}
          n={draft[id]}
          max={a.max}
          onChange={(n) => update({ ...draft, [id]: n })}
        />
        <div className={"mobileImpact " + tone(-rest.kwh)} aria-live="polite">
          {result}
          <b>{amount(savedCents)}</b>
        </div>
        <p>
          {decimal(a.kwhPerUse)} kWh{" "}
          {id === "light" || id === "tv"
            ? t("pro Stunde", "per hour")
            : t("pro Durchgang", "per cycle")}{" "}
          × {draft[id]} {t("× 52 Wochen ergeben", "× 52 weeks equals")}{" "}
          {decimal(yearlyKwh)}{" "}
          {t("kWh im Jahr. Das kostet", "kWh per year. This costs")}{" "}
          {money(Math.round(yearlyKwh * tariff.centsPerKwh))}.
        </p>
        <p className={"tip " + tone(diff)}>
          {diff === 0
            ? t(
                "Noch keine Änderung. Stellen Sie oben eine andere Nutzung ein.",
                "No change yet. Set a different usage above.",
              )
            : en
              ? Math.abs(diff) * weeks +
                " " +
                (diff > 0 ? "more " : "fewer ") +
                unit(id).toLowerCase() +
                ` over ${weeks} weeks ` +
                (diff > 0 ? "cost an extra " : "save ") +
                amount(diffCents) +
                "."
              : Math.abs(diff) * weeks +
                " " +
                unit(id) +
                (diff > 0 ? " mehr" : " weniger") +
                ` in ${weeks} Wochen ergeben ` +
                amount(diffCents) +
                (diff > 0 ? " Mehrkosten." : " Ersparnis.")}
        </p>
        <button className="textbtn" onClick={() => update({ ...defaults })}>
          <RotateCcw />
          {t("Alle Geräte zurücksetzen", "Reset all appliances")}
        </button>
      </section>
      <section className="card">
        <h2>{t("Alle vier Geräte", "All four appliances")}</h2>
        <div className={"outcome " + tone(-rest.kwh)} role="status">
          {result}
          <strong>{amount(savedCents)}</strong>
          {decimal(Math.abs(rest.kwh))}{" "}
          {t(`kWh · ${weeks} Wochen`, `kWh · ${weeks} weeks`)}
        </div>
        <Rows
          rows={[
            [
              t("Bisher: ", "Before: ") + balance(base.balanceCents),
              amount(base.balanceCents),
              tone(base.balanceCents),
            ],
            [result, sign + amount(savedCents), tone(-savedCents)],
            [
              t("Neu: ", "New: ") + balance(next.balanceCents),
              amount(next.balanceCents),
              tone(next.balanceCents),
            ],
          ]}
        />
        <Rows
          rows={[
            [
              t("Jahreskosten 2026", "2026 annual cost"),
              money(next.totalCents),
            ],
            [
              year.kwh >= 0
                ? t("Ersparnis pro Jahr", "Savings per year")
                : t("Mehrkosten pro Jahr", "Extra cost per year"),
              amount(year.cents),
              tone(-year.kwh),
            ],
          ]}
        />
        <p>
          {t(
            `Verglichen wird mit der bisherigen Nutzung bei ${rate}. Der Verbrauch der Geräte ist geschätzt, der Grundpreis bleibt gleich.`,
            `Compared with your original usage at ${rate}. The appliance consumption is an estimate, and the fixed charge stays the same.`,
          )}
        </p>
        <p>
          {t(
            `Die Prognose berücksichtigt den Unterschied für die restlichen ${weeks} Wochen des Jahres. Eine früher übernommene Auswahl wird dabei überschrieben.`,
            `The forecast includes the change for the remaining ${weeks} weeks of the year. Applying it overwrites any selection you applied before.`,
          )}
        </p>
        <Primary
          click={() => {
            apply(draft);
            go();
          }}
        >
          {t("In Prognose übernehmen", "Apply to forecast")}
        </Primary>
        <button className="textbtn cancel" onClick={go}>
          {t("Änderungen verwerfen", "Discard changes")}
        </button>
      </section>
    </div>
  );
}
