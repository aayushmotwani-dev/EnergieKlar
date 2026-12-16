import { Info } from "lucide-react";
import { scenario, tone, type Plan } from "./energy";
import { useLocale } from "./locale";

export function Breakdown({ f, open }: { f: Plan; open: () => void }) {
  const { t, money, balance, amount } = useLocale();

  const paid = scenario.paidCents,
    total = paid + f.payments + Math.max(f.balanceCents, 0);
  return (
    <section className="card breakdown">
      <div className="between">
        <h2>{t("Jahreskosten", "Annual cost")}</h2>
        <button
          className="iconbtn"
          aria-label={t("Berechnung anzeigen", "Show calculation")}
          onClick={open}
        >
          <Info size={19} />
        </button>
      </div>
      <div className="annual">{money(f.totalCents)}</div>
      <div className="strip" aria-hidden="true">
        {[paid, f.payments, Math.max(0, f.balanceCents)].map((n, i) => (
          <i
            key={i}
            style={{
              width: (n / total) * 100 + "%",
              display: n ? "block" : "none",
            }}
          />
        ))}
      </div>
      <div className={f.balanceCents <= 0 ? "legend credit" : "legend"}>
        {[
          t("Bereits gezahlt", "Already paid"),
          t("Geplante Abschläge", "Planned payments"),
          balance(f.balanceCents),
        ].map((s, i) => (
          <div key={s}>
            <i className={"dot d" + i} />
            {s}
            <b className={i === 2 ? tone(f.balanceCents) : undefined}>
              {amount([paid, f.payments, f.balanceCents][i])}
            </b>
          </div>
        ))}
      </div>
    </section>
  );
}
