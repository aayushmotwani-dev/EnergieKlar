import { ChevronRight, FlaskConical, Gauge, ReceiptText } from "lucide-react";
import { useLocale } from "./locale";

export function Quick({
  go,
  reading,
}: {
  go: (page: number) => void;
  reading: number;
}) {
  const { t, decimal } = useLocale();

  return (
    <section className="card quick">
      <h2>{t("Schnellzugriff", "Quick links")}</h2>
      {(
        [
          [
            t("Zählerstand eingeben", "Enter meter reading"),
            decimal(reading) + t(" kWh · 31.08.2026", " kWh · 31 Aug 2026"),
            Gauge,
            3,
          ],
          [
            t("Rechnung verstehen", "Understand your bill"),
            t("Abrechnung 2025", "2025 statement"),
            ReceiptText,
            1,
          ],
          [
            t("Energie-Labor", "Energy Lab"),
            t("Gerätekosten vergleichen", "Compare appliance costs"),
            FlaskConical,
            4,
          ],
        ] as const
      ).map(([name, label, Icon, index]) => (
        <button key={name} onClick={() => go(index)}>
          <span className={"tile t" + index}>
            <Icon />
          </span>
          <span>
            {name}
            <small>{label}</small>
          </span>
          <ChevronRight size={18} />
        </button>
      ))}
    </section>
  );
}
