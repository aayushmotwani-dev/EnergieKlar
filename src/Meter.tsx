import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { demoReading, highUsageKwh, july, meterError } from "./energy";
import { useLocale } from "./locale";
import { Rows } from "./Rows";
import { Primary } from "./Primary";

export function Meter({
  reading,
  save,
  go,
}: {
  reading: number;
  save: (n: number) => void;
  go: () => void;
}) {
  const { t, lang, decimal } = useLocale();

  const [raw, edit] = useState(""),
    [showError, invalid] = useState(false),
    [checked, check] = useState(false),
    [done, record] = useState(false);
  const error = showError ? meterError(raw, july, checked, lang) : "";
  const high =
    !meterError(raw, july, true) && Number(raw) - july > highUsageKwh;
  return (
    <div className="layout">
      <section className="card">
        <h2>{t("Stromzähler EK-001", "Electricity meter EK-001")}</h2>
        <p>
          {t(
            "Korrigieren Sie den Beispielwert für den 31. August. Die Prognose übernimmt den neuen Augustverbrauch. Die Schätzung für September bis Dezember bleibt gleich.",
            "Correct the sample reading for 31 August. The forecast will use your updated August consumption. The estimate for September to December stays the same.",
          )}
        </p>
        <Rows
          rows={[
            [t("31. Juli 2026", "31 July 2026"), decimal(july) + " kWh"],
            [t("31. August 2026", "31 August 2026"), decimal(reading) + " kWh"],
            [
              t("Verbrauch im August", "August usage"),
              decimal(reading - july) + " kWh",
            ],
          ]}
        />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const msg = meterError(raw, july, checked);
            invalid(Boolean(msg));
            if (!msg) {
              save(Number(raw));
              record(true);
              edit("");
              check(false);
            }
          }}
        >
          <label htmlFor="reading">
            {t(
              "Zählerstand am 31.08.2026 (kWh)",
              "Meter reading on 31 August 2026 (kWh)",
            )}
          </label>
          <input
            id="reading"
            className="field"
            placeholder={t("z. B. 14100", "e.g. 14100")}
            inputMode="numeric"
            value={raw}
            onChange={(e) => {
              edit(e.target.value);
              invalid(false);
              check(false);
              record(false);
            }}
            aria-invalid={!!error}
            aria-describedby="hint problem"
          />
          <small id="hint">
            {t(
              "Nur ganze kWh, ohne Tausenderpunkt oder Nachkommastellen.",
              "Enter whole kWh only, without separators or decimals.",
            )}
          </small>
          {high && (
            <label className="tip">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => {
                  check(e.target.checked);
                  invalid(false);
                }}
              />{" "}
              {t(
                `Über ${decimal(highUsageKwh)} kWh in einem Monat. Ich habe den Wert geprüft.`,
                `Over ${decimal(highUsageKwh)} kWh in one month. I have checked the reading.`,
              )}
            </label>
          )}
          <div id="problem" role="alert">
            {error}
          </div>
          <div className="actions">
            <Primary>{t("Prognose aktualisieren", "Update forecast")}</Primary>
            {done && (
              <button type="button" className="textbtn" onClick={go}>
                {t("Zur Übersicht", "Back to overview")}
                <ArrowRight />
              </button>
            )}
          </div>
          {done && (
            <p role="status" className="tip">
              {t(
                "Zählerstand übernommen. Die Prognose ist aktualisiert.",
                "Reading saved. Your forecast is up to date.",
              )}
            </p>
          )}
        </form>
      </section>
      <section className="card">
        <h2>{t("So lesen Sie den Zähler ab", "How to read your meter")}</h2>
        <div className="dial">
          <span>1.8.0</span>014100 <small>kWh</small>
        </div>
        <p>
          {t(
            "Für diesen digitalen Beispielzähler zeigt 1.8.0 den gesamten Strombezug. Die führende Null können Sie mit eingeben.",
            "On this sample digital meter, 1.8.0 shows the total electricity drawn from the grid. You can include the leading zero.",
          )}
        </p>
        <p>
          {t(
            "Zählernummer und Zählerstand sind zwei verschiedene Angaben. Diese Demo berücksichtigt nur einen Bezugszähler ohne Tarifwechsel oder Einspeisung.",
            "The meter number identifies your meter. The reading measures consumption. This demo assumes one meter, a single rate and no electricity fed back into the grid.",
          )}
        </p>
        <button
          className="textbtn"
          onClick={() => {
            save(demoReading);
            edit("");
            invalid(false);
            record(true);
            check(false);
          }}
        >
          <RotateCcw />
          {t("Beispielwert wiederherstellen", "Restore sample reading")}
        </button>
      </section>
    </div>
  );
}
