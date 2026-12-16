import { ArrowRight } from "lucide-react";
import { tone, type ApplianceId, type Plan, type Uses } from "./energy";
import { useLocale } from "./locale";
import { Breakdown } from "./Breakdown";
import { Chart } from "./Chart";
import { Landscape } from "./Landscape";
import { Primary } from "./Primary";
import { Quick } from "./Quick";
import Room from "./Room";

export function Overview({
  f,
  reading,
  monthly,
  uses,
  go,
  showMath,
  hint,
  dismiss,
}: {
  f: Plan;
  reading: number;
  monthly: number;
  uses: Uses;
  go: (page: number, appliance?: ApplianceId) => void;
  showMath: () => void;
  hint: boolean;
  dismiss: () => void;
}) {
  const { t, money, amount } = useLocale();

  return (
    <div className="layout home">
      <section
        className={Math.abs(f.balanceCents) > 999999 ? "hero extreme" : "hero"}
      >
        <Landscape />
        <div className="heroCopy">
          <span className="flag">
            <span />
            {t("Prognose 2026", "2026 forecast")}
          </span>
          <div className={"heroSum " + tone(f.balanceCents)}>
            {amount(f.balanceCents)}
          </div>
          <h2>
            {f.balanceCents === 0
              ? t("Voraussichtlich ausgeglichen", "No balance expected")
              : f.balanceCents > 0
                ? t("Voraussichtliche Nachzahlung", "Estimated balance due")
                : t("Voraussichtliches Guthaben", "Estimated credit")}
          </h2>
          <p>
            {t("Aktueller Abschlag:", "Current payment")}{" "}
            <b>{money(monthly)}</b> {t("/ Monat", "/ month")}
          </p>
          <Primary click={() => go(2)}>
            {t("Abschlag prüfen", "Review payment")}
          </Primary>
        </div>
      </section>
      <Breakdown f={f} open={showMath} />
      <Chart f={f} />
      <section className="card apartment">
        <h2>{t("Ihre Wohnung", "Your apartment")}</h2>
        <Room
          compact
          uses={uses}
          id={null}
          pick={(id) => go(4, id)}
          hint={hint}
          dismiss={dismiss}
        />
        <button className="textbtn" onClick={() => go(4)}>
          {t("Energie-Labor öffnen", "Open Energy Lab")}{" "}
          <ArrowRight size={16} />
        </button>
      </section>
      <Quick go={go} reading={reading} />
    </div>
  );
}
