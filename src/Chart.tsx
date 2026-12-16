import { useState } from "react";
import { ChartNoAxesColumn, Table2 } from "lucide-react";
import { forecastMonths, future, history, tariff, type Plan } from "./energy";
import { useLocale } from "./locale";

export function Chart({ f }: { f: Plan }) {
  const { en, t, money, decimal, rate } = useLocale();
  const months = en
    ? "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")
    : [
        "Jan",
        "Feb",
        "Mär",
        "Apr",
        "Mai",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Okt",
        "Nov",
        "Dez",
      ];
  const fullMonth = en
    ? "January February March April May June July August September October November December".split(
        " ",
      )
    : [
        "Januar",
        "Februar",
        "März",
        "April",
        "Mai",
        "Juni",
        "Juli",
        "August",
        "September",
        "Oktober",
        "November",
        "Dezember",
      ];

  const [cost, setCost] = useState(false),
    [selected, select] = useState<number>(history.length),
    [table, showTable] = useState(false);
  const values = [
    ...history,
    f.august,
    ...forecastMonths.map((n) => (n * f.remaining) / future),
  ];
  const recorded = history.length + 1;
  const x = values.map((n) => (cost ? (n * tariff.centsPerKwh) / 100 : n)),
    peak = Math.max(...x),
    step = Math.max(1, Math.ceil(peak / 100) * 25),
    max = step * 4;
  const value = (n: number) =>
    cost ? money(Math.round(n * tariff.centsPerKwh)) : decimal(n) + " kWh";
  return (
    <section className="card chart">
      <div className="between">
        <h2>
          {cost
            ? t("Verbrauchskosten", "Usage charges")
            : t("Stromverbrauch", "Electricity use")}
        </h2>
        <div className="toggle">
          {["kWh", "€"].map((u, i) => (
            <button
              key={u}
              aria-pressed={cost === !!i}
              onClick={() => setCost(!!i)}
            >
              {u}
            </button>
          ))}
        </div>
      </div>
      <div className="chartInfo" aria-live="polite">
        <b>{value(values[selected])}</b> {fullMonth[selected]} 2026{" "}
        {selected >= recorded ? t("· Prognose", "· Forecast") : ""}
      </div>
      {table ? (
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>{t("Monat", "Month")}</th>
                <th>{t("Verbrauch", "Usage")}</th>
                <th>{t("Kosten¹", "Cost¹")}</th>
              </tr>
            </thead>
            <tbody>
              {values.map((n, i) => (
                <tr key={i}>
                  <td>
                    {fullMonth[i]}
                    {i >= recorded ? "*" : ""}
                  </td>
                  <td>{decimal(n)} kWh</td>
                  <td>{money(Math.round(n * tariff.centsPerKwh))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <small>
            {t(
              "* Prognose · ¹ Ohne Grundpreis",
              "* Forecast · ¹ Excludes the fixed charge",
            )}
          </small>
        </div>
      ) : (
        <div
          className="plot"
          style={{ marginLeft: `calc(${decimal(max).length}ch + 14px)` }}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="gridline" style={{ bottom: i * 25 + "%" }}>
              <span>{decimal(step * i)}</span>
            </div>
          ))}
          {x.map((n, i) => (
            <button
              key={i}
              aria-label={
                fullMonth[i] +
                " " +
                value(values[i]) +
                (i >= recorded ? t(" Prognose", " forecast") : "")
              }
              aria-pressed={selected === i}
              onClick={() => select(i)}
              className={"bar " + (i >= recorded ? "pred" : "")}
            >
              <i style={{ height: Math.max((n / max) * 100, 1) + "%" }} />
              <span>{months[i]}</span>
            </button>
          ))}
        </div>
      )}
      <div className="between chartBottom">
        <div>
          <i className="solid" />
          {t("Erfasst", "Recorded")}
          <i className="hatch" />
          {t("Prognose", "Forecast")}
        </div>
        <button className="textbtn" onClick={() => showTable(!table)}>
          {table ? <ChartNoAxesColumn /> : <Table2 />}
          {table ? t("Diagramm", "Chart") : t("Tabelle", "Table")}
        </button>
      </div>
      {cost && (
        <small>
          {rate}
          {t(
            ", ohne Grundpreis. Einzelwerte gerundet.",
            ", excluding the fixed charge. Monthly amounts are rounded.",
          )}
        </small>
      )}
    </section>
  );
}
