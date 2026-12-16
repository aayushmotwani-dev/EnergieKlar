import { useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  maxMonthlyCents,
  parseEuro,
  scenario,
  sliderMax,
  tone,
  type Plan,
} from "./energy";
import { useLocale } from "./locale";
import { Rows } from "./Rows";
import { Primary } from "./Primary";
import { Counter } from "./Counter";

export function Payment({
  f,
  monthly,
  set,
  go,
}: {
  f: Plan;
  monthly: number;
  set: (n: number) => void;
  go: () => void;
}) {
  const { t, en, money, euros, amount, balance } = useLocale();

  const [draft, edit] = useState((monthly / 100).toFixed(2));
  // The scale only grows. Shrinking it would move the thumb during a drag.
  const [max, grow] = useState(sliderMax(Math.max(f.next, monthly)));
  function change(n: number) {
    set(n);
    grow(Math.max(max, sliderMax(n)));
  }
  function choose(n: number) {
    change(n);
    edit((n / 100).toFixed(2));
  }
  const changeBy = monthly - scenario.currentMonthlyCents;
  const before = euros(scenario.currentMonthlyCents),
    limit = euros(maxMonthlyCents),
    suggested = Math.min(f.next, maxMonthlyCents);
  const cents = parseEuro(draft);
  const error =
    cents === null
      ? t(
          "Bitte geben Sie einen gültigen Betrag ein, z. B. 85,50.",
          "Enter a valid amount, such as 85.50.",
        )
      : cents > maxMonthlyCents
        ? t(
            `Bitte geben Sie höchstens ${limit} pro Monat ein.`,
            `Enter no more than ${limit} per month.`,
          )
        : "";
  return (
    <div className="layout">
      <section className="card">
        <h2>{t("Monatlicher Abschlag", "Monthly payment")}</h2>
        <p>
          {t(
            "Von September bis Dezember 2026 stehen noch vier Zahlungen aus. Hier können Sie einen anderen Betrag eintragen.",
            "Four payments are left from September to December 2026. You can enter a different amount here.",
          )}
        </p>
        <Counter
          label={t("Monatsbetrag", "Monthly amount")}
          unit="€"
          n={monthly}
          max={max}
          step={100}
          onChange={choose}
        />
        <div className="mobileImpact" aria-live="polite">
          {balance(f.balanceCents)}
          <b>{amount(f.balanceCents)}</b>
        </div>
        <label htmlFor="euro">{t("Betrag in Euro", "Amount in euros")}</label>
        <input
          id="euro"
          className="field"
          inputMode="decimal"
          value={
            cents === null
              ? draft
              : en
                ? draft.replace(",", ".")
                : draft.replace(".", ",")
          }
          aria-invalid={!!error}
          aria-describedby={error ? "euroProblem" : undefined}
          onChange={(e) => {
            const s = e.target.value;
            edit(s);
            const v = parseEuro(s);
            if (v !== null && v <= maxMonthlyCents) change(v);
          }}
        />
        {error && (
          <small id="euroProblem" role="alert">
            {error}{" "}
            {t(
              "Die Prognose zeigt den letzten gültigen Wert.",
              "The forecast still uses the last valid amount.",
            )}
          </small>
        )}
        <div className="actions">
          <button className="primary" onClick={() => choose(suggested)}>
            {t(money(suggested) + " übernehmen", "Use " + money(suggested))}
          </button>
          <button
            className="textbtn"
            onClick={() => choose(scenario.currentMonthlyCents)}
          >
            <RotateCcw />
            {t(`Auf ${before} zurücksetzen`, `Reset to ${before}`)}
          </button>
        </div>
        {f.next > maxMonthlyCents && (
          <p className="tip">
            {t(
              `Für diesen Verbrauch wären ${money(f.next)} pro Monat nötig. Die Demo erlaubt höchstens ${limit}.`,
              `This usage would need ${money(f.next)} per month. The demo allows up to ${limit}.`,
            )}
          </p>
        )}
        <p className="tip">
          {en
            ? changeBy === 0
              ? `Your current payment is ${before} per month.`
              : "Each of the four remaining payments will be " +
                amount(changeBy) +
                (changeBy > 0 ? " higher" : " lower") +
                `, changing from ${before} to ` +
                money(monthly) +
                "."
            : changeBy === 0
              ? `Ihr bisheriger Abschlag beträgt ${before} pro Monat.`
              : "Sie zahlen viermal " +
                amount(changeBy) +
                (changeBy > 0 ? " mehr." : " weniger.") +
                ` Aus dem bisherigen Abschlag von ${before} werden ` +
                money(monthly) +
                "."}{" "}
          {t(
            "Ihre geschätzten Jahreskosten bleiben bei " +
              money(f.totalCents) +
              ". Der Abschlag legt nur fest, wie viel Sie davon im Voraus zahlen.",
            "Your estimated annual cost stays at " +
              money(f.totalCents) +
              ". The monthly payment only sets how much of it you pay in advance.",
          )}
        </p>
      </section>
      <section className="card">
        <h2>{t("Prognose zum Jahresende", "Year-end forecast")}</h2>
        <div className={"outcome " + tone(f.balanceCents)} role="status">
          {balance(f.balanceCents)}
          <strong>{amount(f.balanceCents)}</strong>
        </div>
        <Rows
          rows={[
            [t("Jahreskosten", "Annual cost"), money(f.totalCents)],
            [t("Bereits gezahlt", "Already paid"), money(scenario.paidCents)],
            [
              scenario.remainingMonths + " × " + money(monthly),
              money(f.payments),
            ],
            [
              t("Vorauszahlungen gesamt", "Total payments"),
              money(f.payments + scenario.paidCents),
            ],
          ]}
        />
        <p>
          {t(
            "Alle Änderungen gelten nur in dieser Demo.",
            "Changes apply only to this demo.",
          )}
        </p>
        <Primary click={go}>{t("Zur Übersicht", "Back to overview")}</Primary>
      </section>
    </div>
  );
}
