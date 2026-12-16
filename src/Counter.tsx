import { Minus, Plus } from "lucide-react";
import { useLocale } from "./locale";

export function Counter({
  label,
  n,
  onChange,
  max,
  step = 1,
  unit,
}: {
  label: string;
  n: number;
  onChange: (n: number) => void;
  max: number;
  step?: number;
  unit: string;
}) {
  const { t, money, decimal } = useLocale();

  const clamp = (v: number) => onChange(Math.max(0, Math.min(max, v)));
  return (
    <div className="control">
      <div className="between">
        <button
          aria-label={t(
            label + " verringern",
            "Decrease " + label.toLowerCase(),
          )}
          aria-disabled={n <= 0}
          onClick={() => clamp(n - step)}
        >
          <Minus />
        </button>
        <strong>{unit === "€" ? money(n) : decimal(n) + " " + unit}</strong>
        <button
          aria-label={t(label + " erhöhen", "Increase " + label.toLowerCase())}
          aria-disabled={n >= max}
          onClick={() => clamp(n + step)}
        >
          <Plus />
        </button>
      </div>
      <input
        aria-label={label}
        type="range"
        min="0"
        max={max}
        step={step}
        value={n}
        aria-valuetext={unit === "€" ? money(n) : n + " " + unit}
        onChange={(e) => clamp(Number(e.target.value))}
        style={{
          background:
            "linear-gradient(to right,var(--action) " +
            (n / max) * 100 +
            "%, var(--track) " +
            (n / max) * 100 +
            "%)",
        }}
      />
      <div className="between">
        <small>{unit === "€" ? t("0 €", "€0") : "0"}</small>
        <small>{unit === "€" ? money(max) : max}</small>
      </div>
    </div>
  );
}
