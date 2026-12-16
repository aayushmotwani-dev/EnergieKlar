import { ThemeSwitch } from "./ThemeSwitch";
import { LanguageProvider, LanguageSwitch, useLocale } from "./locale";
import Room from "./Room";
import {
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  ChartNoAxesColumn,
  CircleHelp,
  FlaskConical,
  Gauge,
  LayoutGrid,
  Lightbulb,
  Minus,
  Plus,
  ReceiptText,
  RotateCcw,
  Tv,
  WashingMachine,
  X,
  Zap,
  Info,
  House,
  Wallet,
  Wind,
  ChevronDown,
  Table2,
} from "lucide-react";
import {
  appliances,
  bill,
  change,
  defaults,
  demoReading,
  history,
  july,
  meterError,
  parseEuro,
  project,
  scenario,
  tariff,
  weeks,
  type Uses,
  type ApplianceId,
} from "./energy";
import { Landscape } from "./Landscape";
import "./style.css";

const deviceIcons = {
  dryer: Wind,
  washer: WashingMachine,
  tv: Tv,
  light: Lightbulb,
};
type Plan = ReturnType<typeof project>;
function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl>
      {rows.map(([key, v]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
function Primary({
  children,
  click,
}: {
  children: ReactNode;
  click?: () => void;
}) {
  return (
    <button
      className="primary"
      type={click ? "button" : "submit"}
      onClick={click}
    >
      {children}
      <ArrowRight size={17} />
    </button>
  );
}
function Breakdown({ f, open }: { f: Plan; open: () => void }) {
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
            <b>{amount([paid, f.payments, f.balanceCents][i])}</b>
          </div>
        ))}
      </div>
    </section>
  );
}
function Chart({ f }: { f: Plan }) {
  const { en, t, money, decimal } = useLocale();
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
    [selected, select] = useState(7),
    [table, showTable] = useState(false);
  const values = [
    ...history,
    f.august,
    ...[190, 207, 227, 255].map((n) => (n * f.remaining) / 879),
  ];
  const x = values.map((n) => (cost ? n * 0.34 : n)),
    peak = Math.max(...x),
    step = Math.max(1, Math.ceil(peak / 100) * 25),
    max = step * 4;
  const value = (n: number) =>
    cost ? money(Math.round(n * 34)) : decimal(n) + " kWh";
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
        {selected >= 8 ? t("· Prognose", "· Forecast") : ""}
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
                    {i >= 8 ? "*" : ""}
                  </td>
                  <td>{decimal(n)} kWh</td>
                  <td>{money(Math.round(n * 34))}</td>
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
          style={{ marginLeft: max >= 10000 ? 73 : max >= 1000 ? 45 : 33 }}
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
                (i >= 8 ? t(" Prognose", " forecast") : "")
              }
              aria-pressed={selected === i}
              onClick={() => select(i)}
              className={"bar " + (i >= 8 ? "pred" : "")}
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
          {t(
            "34 ct/kWh, ohne Grundpreis. Einzelwerte gerundet.",
            "€0.34/kWh, excluding the fixed charge. Monthly amounts are rounded.",
          )}
        </small>
      )}
    </section>
  );
}
function Quick({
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
function Invoice({ go }: { go: () => void }) {
  const { t, money } = useLocale();

  const past = bill(2200, 84000);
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
              t("2.200 kWh", "2,200 kWh"),
            ],
            [t("Arbeitspreis", "Unit rate"), t("34 ct/kWh", "€0.34/kWh")],
            [t("Verbrauchskosten", "Usage charges"), money(past.usageCents)],
            [t("Grundpreis", "Fixed charge"), money(tariff.annualBaseCents)],
            [t("Jahreskosten", "Annual cost"), money(past.totalCents)],
            [t("Gezahlte Abschläge", "Payments made"), "− " + money(84000)],
            [t("Nachzahlung", "Balance due"), money(past.balanceCents)],
          ]}
        />
        <p className="tip">
          {t(
            "Sie haben 840 € vorausgezahlt. Die Stromkosten lagen bei 876 €. Die Differenz von 36 € gehört zur Abrechnung 2025.",
            "You paid €840 towards a total electricity cost of €876. The remaining €36 belongs to your 2025 bill.",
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
              "Jede verbrauchte Kilowattstunde kostet hier 34 Cent.",
              "Each kilowatt-hour of electricity costs 34 cents in this example.",
            ),
          ],
          [
            t("Grundpreis", "Fixed charge"),
            t(
              "Für den Stromanschluss fallen im Beispiel jährlich 128 € an, auch bei null Verbrauch.",
              "The annual fixed charge is €128, even if you use no electricity.",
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
function Counter({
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
          disabled={n <= 0}
          onClick={() => clamp(n - step)}
        >
          <Minus />
        </button>
        <strong>{unit === "€" ? money(n) : decimal(n) + " " + unit}</strong>
        <button
          aria-label={t(label + " erhöhen", "Increase " + label.toLowerCase())}
          disabled={n >= max}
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
            "linear-gradient(to right,var(--green) " +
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
function Payment({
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
  const { t, en, money, amount, balance } = useLocale();

  const [draft, edit] = useState((monthly / 100).toFixed(2));
  function choose(n: number) {
    set(n);
    edit((n / 100).toFixed(2));
  }
  const changeBy = monthly - 7000;
  return (
    <div className="layout">
      <section className="card">
        <h2>{t("Monatlicher Abschlag", "Monthly payment")}</h2>
        <p>
          {t(
            "Noch vier Zahlungen von September bis Dezember 2026. Probieren Sie aus, welcher Betrag zu Ihrem Budget passt.",
            "Four payments remain from September to December 2026. Try an amount that fits your budget.",
          )}
        </p>
        <Counter
          label={t("Monatsbetrag", "Monthly amount")}
          unit="€"
          n={monthly}
          max={Math.min(
            9999999900,
            Math.max(
              16000,
              Math.ceil(f.next / 1000) * 1000,
              Math.ceil(monthly / 1000) * 1000,
            ),
          )}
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
            parseEuro(draft) === null
              ? draft
              : en
                ? draft.replace(",", ".")
                : draft.replace(".", ",")
          }
          aria-invalid={parseEuro(draft) === null}
          onChange={(e) => {
            const s = e.target.value;
            edit(s);
            const v = parseEuro(s);
            if (v !== null) set(v);
          }}
        />
        {parseEuro(draft) === null && (
          <small role="alert">
            {t(
              "Bitte geben Sie einen gültigen Betrag ein, z. B. 85,50. Die Prognose zeigt den letzten gültigen Wert.",
              "Enter a valid amount, such as 85.50. The forecast still uses the last valid amount.",
            )}
          </small>
        )}
        <div className="actions">
          <button className="primary" onClick={() => choose(f.next)}>
            {t(money(f.next) + " übernehmen", "Use " + money(f.next))}
          </button>
          <button className="textbtn" onClick={() => choose(7000)}>
            <RotateCcw />
            {t("Auf 70 € zurücksetzen", "Reset to €70")}
          </button>
        </div>
        <p className="tip">
          {en
            ? changeBy === 0
              ? "Your current payment is €70 per month."
              : "Each of the four remaining payments will be " +
                amount(changeBy) +
                (changeBy > 0 ? " higher" : " lower") +
                ", changing from €70 to " +
                money(monthly) +
                "."
            : changeBy === 0
              ? "Ihr bisheriger Abschlag beträgt 70 € pro Monat."
              : "Sie zahlen viermal " +
                amount(changeBy) +
                (changeBy > 0 ? " mehr." : " weniger.") +
                " Aus dem bisherigen Abschlag von 70 € werden " +
                money(monthly) +
                "."}{" "}
          {t(
            "Ihre geschätzten Jahreskosten bleiben bei " +
              money(f.totalCents) +
              ". Der Abschlag verteilt die Kosten auf das Jahr.",
            "Your estimated annual cost stays at " +
              money(f.totalCents) +
              ". Monthly payments spread the cost over the year.",
          )}
        </p>
      </section>
      <section className="card">
        <h2>{t("Prognose zum Jahresende", "Year-end forecast")}</h2>
        <div className="outcome" role="status">
          {balance(f.balanceCents)}
          <strong>{amount(f.balanceCents)}</strong>
        </div>
        <Rows
          rows={[
            [t("Jahreskosten", "Annual cost"), money(f.totalCents)],
            [t("Bereits gezahlt", "Already paid"), money(56000)],
            ["4 × " + money(monthly), money(f.payments)],
            [
              t("Vorauszahlungen gesamt", "Total payments"),
              money(f.payments + 56000),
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
function Meter({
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
  const high = !meterError(raw, july, true) && Number(raw) - july > 5000;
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
                "Über 5.000 kWh in einem Monat. Ich habe den Wert geprüft.",
                "Over 5,000 kWh in one month. I have checked the reading.",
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
function Lab({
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
  const { t, en, money, decimal, amount, balance, device, unit } = useLocale();

  const [focus, setFocus] = useState<ApplianceId | null>(null),
    [over, setOver] = useState<ApplianceId | null>(null);
  const [id, pick] = useState<ApplianceId>(initial),
    [draft, update] = useState(uses);
  const a = appliances.find((a) => a.id === id)!,
    year = change(draft, 52),
    rest = change(draft, weeks),
    diff = draft[id] - a.uses;
  const next = project(reading, monthly, draft),
    base = project(reading, monthly, defaults);
  rest.cents = base.totalCents - next.totalCents;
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
        <div className="mobileImpact" aria-live="polite">
          {rest.kwh >= 0
            ? t("Ersparnis bis Jahresende", "Savings by year-end")
            : t("Mehrkosten bis Jahresende", "Extra cost by year-end")}
          <b>{amount(rest.cents)}</b>
        </div>
        <p>
          {decimal(a.kwhPerUse)} kWh{" "}
          {id === "light" || id === "tv"
            ? t("pro Stunde", "per hour")
            : t("pro Durchgang", "per cycle")}{" "}
          × {draft[id]} {t("× 52 Wochen ergeben", "× 52 weeks equals")}{" "}
          {decimal(a.kwhPerUse * draft[id] * 52)}{" "}
          {t("kWh im Jahr. Das kostet", "kWh per year. This costs")}{" "}
          {money(Math.round(a.kwhPerUse * draft[id] * 52 * 34))}.
        </p>
        <p className="tip">
          {diff === 0
            ? t(
                "Ändern Sie die Nutzung, um den Unterschied zu sehen.",
                "Adjust your usage to see the difference.",
              )
            : en
              ? Math.abs(diff) * weeks +
                " " +
                (diff > 0 ? "more " : "fewer ") +
                unit(id).toLowerCase() +
                " over 17 weeks " +
                (diff > 0 ? "cost an extra " : "save ") +
                amount(Math.round(Math.abs(diff) * weeks * a.kwhPerUse * 34)) +
                "."
              : Math.abs(diff) * weeks +
                " " +
                unit(id) +
                (diff > 0 ? " mehr" : " weniger") +
                " in 17 Wochen ergeben " +
                amount(Math.round(Math.abs(diff) * weeks * a.kwhPerUse * 34)) +
                (diff > 0 ? " Mehrkosten." : " Ersparnis.")}
        </p>
        <button className="textbtn" onClick={() => update({ ...defaults })}>
          <RotateCcw />
          {t("Alle Geräte zurücksetzen", "Reset all appliances")}
        </button>
      </section>
      <section className="card">
        <h2>{t("Alle vier Geräte", "All four appliances")}</h2>
        <div className="outcome" role="status">
          {rest.kwh >= 0
            ? t("Ersparnis bis Jahresende", "Savings by year-end")
            : t("Mehrkosten bis Jahresende", "Extra cost by year-end")}
          <strong>{amount(rest.cents)}</strong>
          {decimal(Math.abs(rest.kwh))} {t("kWh · 17 Wochen", "kWh · 17 weeks")}
        </div>
        <Rows
          rows={[
            [
              t("Jahreskosten 2026", "2026 annual cost"),
              money(next.totalCents),
            ],
            [balance(next.balanceCents) + " 2026", amount(next.balanceCents)],
            [
              year.kwh >= 0
                ? t("Ersparnis über 52 Wochen", "Savings over 52 weeks")
                : t("Mehrkosten über 52 Wochen", "Extra cost over 52 weeks"),
              amount(year.cents),
            ],
          ]}
        />
        <p>
          {t(
            "Vergleich mit der ursprünglichen Nutzung bei 34 ct/kWh. Die Geräteleistung ist angenommen, der Grundpreis bleibt gleich.",
            "Compared with your original usage at €0.34/kWh. Appliance ratings are estimates. The fixed charge stays the same.",
          )}
        </p>
        <p>
          {t(
            "Nur der Unterschied für 17 Wochen fließt in die Prognose ein. Ihre Auswahl ersetzt frühere Experimente.",
            "Only the change over the remaining 17 weeks affects your forecast. Applying this scenario replaces your previous one.",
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
function App() {
  const { t, money, decimal, amount, lang } = useLocale();
  const bar = useRef<HTMLDivElement>(null);
  const pages = [
    [t("Übersicht", "Overview"), LayoutGrid],
    [t("Rechnung", "Bill"), ReceiptText],
    [t("Abschlag", "Payments"), Wallet],
    [t("Zählerstand", "Meter"), Gauge],
    [t("Energie-Labor", "Energy Lab"), FlaskConical],
  ] as const;
  const titles = [
    t("Stromübersicht", "Electricity overview"),
    t("Jahresrechnung 2025", "2025 annual bill"),
    t("Abschlag planen", "Plan payments"),
    t("Zählerstand erfassen", "Enter a meter reading"),
    t("Energie-Labor", "Energy Lab"),
  ];

  const [page, setPage] = useState(0),
    [reading, setReading] = useState(demoReading),
    [monthly, setMonthly] = useState(7000),
    [uses, setUses] = useState<Uses>({ ...defaults });
  useLayoutEffect(() => {
    const header = bar.current!;
    const nav = header.querySelector("nav")!;
    const utilities = header.querySelector<HTMLElement>(".utilities")!;
    // Measure the real labels after language, font and available space changes.
    const fit = () => {
      header.removeAttribute("data-symbol");
      nav.removeAttribute("data-fit");
      if (
        header.querySelector(".logo")!.getBoundingClientRect().right >
          utilities.getBoundingClientRect().left ||
        (header.scrollWidth > header.clientWidth && nav.clientWidth === 0)
      )
        header.setAttribute("data-symbol", "");
      if (nav.scrollWidth > nav.clientWidth + 1) nav.dataset.fit = "text";
      if (nav.scrollWidth > nav.clientWidth + 1) nav.dataset.fit = "icons";
      if (header.scrollWidth > header.clientWidth + 1)
        header.setAttribute("data-symbol", "");
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(header);
    observer.observe(utilities);
    window.addEventListener("resize", fit);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [lang, page]);
  const [modal, open] = useState(""),
    ref = useRef<HTMLDialogElement>(null),
    heading = useRef<HTMLHeadingElement>(null);
  const f = project(reading, monthly, uses);
  const [initial, selectInitial] = useState<ApplianceId>("dryer");
  const [hint, setHint] = useState(true);
  const dismiss = () => setHint(false);
  function go(i: number, appliance: ApplianceId = "dryer") {
    if (i === 4) selectInitial(appliance);
    setPage(i);
    window.scrollTo(0, 0);
    requestAnimationFrame(() =>
      heading.current?.focus({ preventScroll: true }),
    );
  }
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (
      typeof dialog.showModal !== "function" ||
      typeof dialog.close !== "function"
    ) {
      dialog.hidden = !modal;
      dialog.toggleAttribute("open", Boolean(modal));
    } else if (modal && !dialog.open) dialog.showModal();
    else if (!modal && dialog.open) dialog.close();
  }, [modal]);
  const changed =
    reading !== demoReading ||
    monthly !== 7000 ||
    appliances.some((a) => uses[a.id] !== a.uses);
  return (
    <>
      <a href="#main" className="skip">
        {t("Zum Inhalt", "Skip to content")}
      </a>
      <header>
        <div ref={bar} className="shell top">
          <button
            className="logo"
            onClick={() => go(0)}
            aria-label={t("EnergieKlar Startseite", "EnergieKlar home")}
          >
            <span>
              <Zap size={24} strokeWidth={2.2} fill="currentColor" />
            </span>
            EnergieKlar
          </button>
          <nav aria-label={t("Hauptnavigation", "Main navigation")}>
            {pages.map(([name, Icon], i) => (
              <button
                key={i}
                onClick={() => go(i)}
                title={name}
                aria-current={page === i ? "page" : undefined}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <div className="utilities">
            <LanguageSwitch />
            <ThemeSwitch />
            <button
              title={t("Hilfe zur Demo", "Demo help")}
              className="iconbtn"
              aria-label={t("Hilfe zur Demo", "Demo help")}
              onClick={() => open("help")}
            >
              <CircleHelp size={21} />
            </button>
            <button className="demo" onClick={() => open("demo")}>
              <i />
              Demo
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="shell">
        <div className="intro">
          <h1 tabIndex={-1} ref={heading}>
            {titles[page]}
          </h1>
          <span className="date">
            <CalendarDays size={16} />
            {t("Stand: 31. August 2026", "As of 31 August 2026")}
          </span>
        </div>
        {page === 0 && (
          <div className="layout home">
            <section
              className={
                Math.abs(f.balanceCents) > 999999 || monthly > 99999
                  ? "hero extreme"
                  : "hero"
              }
            >
              <Landscape />
              <div className="heroCopy">
                <span className="flag">
                  <span />
                  {t("Prognose 2026", "2026 forecast")}
                </span>
                <div className="heroSum">{amount(f.balanceCents)}</div>
                <h2>
                  {f.balanceCents === 0
                    ? t("Voraussichtlich ausgeglichen", "No balance expected")
                    : f.balanceCents > 0
                      ? t(
                          "Voraussichtliche Nachzahlung",
                          "Estimated balance due",
                        )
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
            <Breakdown f={f} open={() => open("math")} />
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
        )}
        {page === 1 && <Invoice go={() => go(2)} />}
        {page === 2 && (
          <Payment f={f} monthly={monthly} set={setMonthly} go={() => go(0)} />
        )}
        {page === 3 && (
          <Meter reading={reading} save={setReading} go={() => go(0)} />
        )}
        {page === 4 && (
          <Lab
            initial={initial}
            hint={hint}
            dismiss={dismiss}
            reading={reading}
            monthly={monthly}
            uses={uses}
            apply={setUses}
            go={() => go(0)}
          />
        )}
        <footer>
          <span>
            <House size={15} />
            {t(
              "Musterhaushalt · Fiktive Daten · Keine Vertragsänderung",
              "Sample household · Fictional data · No contract changes",
            )}
          </span>
          <button className="textbtn" onClick={() => open("demo")}>
            <RotateCcw />
            {t("Demo zurücksetzen", "Reset demo")}
          </button>
        </footer>
      </main>
      <dialog
        aria-labelledby="modalHeading"
        ref={ref}
        onCancel={() => open("")}
      >
        <div className="between">
          <h2 id="modalHeading">
            {modal === "math"
              ? t("So entsteht die Prognose", "How the forecast works")
              : modal === "help"
                ? t("Hilfe zur Demo", "Demo help")
                : t("Ihre Demo", "Your demo")}
          </h2>
          <button
            className="iconbtn"
            aria-label={t("Schließen", "Close")}
            onClick={() => open("")}
          >
            <X />
          </button>
        </div>
        {modal === "math" ? (
          <>
            <p>
              {t(
                "Ein Bruttopreis über das ganze Kalenderjahr. Der Januar startet bei 12.500 kWh.",
                "One rate, including tax, applies for the whole year. The meter started January at 12,500 kWh.",
              )}
            </p>
            <Rows
              rows={[
                [
                  t("Januar bis August", "January to August"),
                  decimal(f.toDate) + " kWh",
                ],
                [
                  t("September bis Dezember", "September to December"),
                  decimal(f.remaining) + " kWh",
                ],
                [t("Jahresverbrauch", "Annual usage"), decimal(f.kwh) + " kWh"],
                [
                  t("Strom zu 34 ct/kWh", "Electricity at €0.34/kWh"),
                  money(f.usageCents),
                ],
                [t("Grundpreis", "Fixed charge"), money(12800)],
                [t("Gesamtkosten", "Total cost"), money(f.totalCents)],
              ]}
            />
            <p>
              {t(
                "Für die letzten vier Monate sind 879 kWh angenommen. Das Energie-Labor ändert nur diesen Anteil. Monatswerte sind gerundet.",
                "The forecast assumes 879 kWh for the final four months. The Energy Lab changes only this estimate. Monthly values are rounded.",
              )}
            </p>
          </>
        ) : modal === "help" ? (
          <>
            <p>
              {t(
                "Die Übersicht zeigt, ob Ihre Vorauszahlungen für 2026 voraussichtlich ausreichen. Ändern Sie den Abschlag oder testen Sie den Verbrauch Ihrer Geräte.",
                "The overview shows whether your payments are likely to cover your electricity costs in 2026. Try a new monthly payment or adjust how often you use your appliances.",
              )}
            </p>
            <p>
              {t(
                "Die Rechnung von 2025 dient als Vergleich. Im Bereich Zählerstand können Sie die Augustablesung korrigieren.",
                "Use the 2025 bill for comparison. Open Meter to correct the August reading.",
              )}
            </p>
            <Primary
              click={() => {
                open("");
                go(4);
              }}
            >
              {t("Zum Energie-Labor", "Open Energy Lab")}
            </Primary>
          </>
        ) : (
          <>
            <p>
              {t(
                "Dieses unabhängige Beispiel verwendet fiktive Stromdaten. Es sendet keine Zählerstände oder Zahlungen. Beim Neuladen werden alle Werte zurückgesetzt.",
                "This independent demo uses fictional electricity data. It sends no meter readings or payments. Reloading resets all scenario values.",
              )}
            </p>
            <p>
              {changed
                ? t(
                    "Beim Zurücksetzen gehen Ihre Änderungen verloren.",
                    "Resetting will discard your changes.",
                  )
                : t(
                    "Die Übersicht verwendet die Ausgangswerte.",
                    "The overview uses the original values.",
                  )}
            </p>
            <Primary
              click={() => {
                setReading(demoReading);
                setMonthly(7000);
                setUses({ ...defaults });
                open("");
                go(0);
              }}
            >
              {t("Ausgangswerte wiederherstellen", "Restore original values")}
            </Primary>
          </>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
);
