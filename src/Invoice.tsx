import { ChevronDown } from "lucide-react";
import { bill, lastYear, tariff, tone } from "./energy";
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
            [
              t("Nachzahlung", "Balance due"),
              money(past.balanceCents),
              tone(past.balanceCents),
            ],
          ]}
        />
        <p className="tip">
          {t(
            `Der Strom hat ${euros(past.totalCents)} gekostet, vorausgezahlt waren ${euros(lastYear.paidCents)}. Deshalb mussten Sie für 2025 noch ${euros(past.balanceCents)} nachzahlen.`,
            `Your electricity cost ${euros(past.totalCents)} and you had paid ${euros(lastYear.paidCents)} in advance. That left ${euros(past.balanceCents)} to pay for 2025.`,
          )}
        </p>
        <Primary click={() => window.print()}>
          {t("Rechnung drucken", "Print bill")}
        </Primary>
      </section>
      <section className="card">
        <h2>{t("Begriffe auf der Rechnung", "Billing terms")}</h2>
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
              `Für den Stromanschluss fallen im Beispiel jährlich ${euros(tariff.annualBaseCents)} an, auch wenn Sie keinen Strom verbrauchen.`,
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
              "Haben Sie mehr gezahlt, als der Strom gekostet hat, bekommen Sie ein Guthaben. Haben Sie weniger gezahlt, müssen Sie den Rest nachzahlen.",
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
            "Für die Prognose 2026 spielt diese Rechnung keine Rolle.",
            "This bill does not affect your 2026 forecast.",
          )}
        </p>
        <Primary click={go}>
          {t("Abschlag 2026 prüfen", "Review 2026 payments")}
        </Primary>
      </section>
    </div>
  );
}
