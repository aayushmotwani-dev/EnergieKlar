import { ChevronDown } from "lucide-react";
import { bill, lastYear, tariff } from "./energy";
import { useLocale } from "./locale";
import { Rows } from "./Rows";
import { Primary } from "./Primary";

export function Invoice({ go }: { go: () => void }) {
  const { t, money, euros, decimal, rate } = useLocale();

  const past = bill(lastYear.kwh, lastYear.paidCents);
  return (
    <div className="layout">
      <section className="card">
        <div className="between">
          <h2>{t("Stromrechnung", "Electricity bill")}</h2>
          <span className="chip">
            {t("01.01. – 31.12.2025", "1 Jan – 31 Dec 2025")}
          </span>
        </div>
        <Rows
          rows={[
            [
              t("Stromverbrauch", "Electricity use"),
              decimal(lastYear.kwh) + " kWh",
            ],
            [t("Arbeitspreis", "Unit rate"), rate],
            [t("Verbrauchskosten", "Usage charges"), money(past.usageCents)],
            [t("Grundpreis", "Fixed charge"), money(tariff.annualBaseCents)],
            [t("Jahreskosten", "Annual cost"), money(past.totalCents)],
            [
              t("Gezahlte Abschläge", "Payments made"),
              "− " + money(lastYear.paidCents),
            ],
            [t("Nachzahlung", "Balance due"), money(past.balanceCents)],
          ]}
        />
        <p className="tip">
          {t(
            `Sie haben ${euros(lastYear.paidCents)} vorausgezahlt. Die Stromkosten lagen bei ${euros(past.totalCents)}. Die Differenz von ${euros(past.balanceCents)} gehört zur Abrechnung 2025.`,
            `You paid ${euros(lastYear.paidCents)} towards a total electricity cost of ${euros(past.totalCents)}. The remaining ${euros(past.balanceCents)} belongs to your 2025 bill.`,
          )}
        </p>
        <Primary click={() => window.print()}>
          {t("Rechnung drucken", "Print bill")}
        </Primary>
      </section>
      <section className="card">
        <h2>{t("Einfach erklärt", "Billing terms")}</h2>
        {[
          [
            t("Arbeitspreis", "Unit rate"),
            t(
              `Jede verbrauchte Kilowattstunde kostet hier ${tariff.centsPerKwh} Cent.`,
              `Each kilowatt-hour of electricity costs ${tariff.centsPerKwh} cents in this example.`,
            ),
          ],
          [
            t("Grundpreis", "Fixed charge"),
            t(
              `Für den Stromanschluss fallen im Beispiel jährlich ${euros(tariff.annualBaseCents)} an, auch bei null Verbrauch.`,
              `The annual fixed charge is ${euros(tariff.annualBaseCents)}, even if you use no electricity.`,
            ),
          ],
          [
            t("Abschlag", "Payments"),
            t(
              "Ihre regelmäßige Vorauszahlung wird mit den tatsächlichen Kosten verrechnet.",
              "Your monthly payments go towards your actual electricity costs.",
            ),
          ],
          [
            t("Guthaben und Nachzahlung", "Credit and balance due"),
            t(
              "Wenn Sie mehr gezahlt haben als der Strom kostet, entsteht ein Guthaben. Bei zu niedrigen Abschlägen bleibt eine Nachzahlung.",
              "If you pay more than the cost of the electricity you use, you get a credit. If you pay less, you owe the difference.",
            ),
          ],
        ].map(([term, d], i) => (
          <details key={i}>
            <summary>
              {term}
              <ChevronDown size={16} />
            </summary>
            <p>{d}</p>
          </details>
        ))}
        <p>
          {t(
            "Die Prognose für 2026 wird separat berechnet.",
            "Your 2026 forecast is calculated separately.",
          )}
        </p>
        <Primary click={go}>
          {t("Abschlag 2026 prüfen", "Review 2026 payments")}
        </Primary>
      </section>
    </div>
  );
}
