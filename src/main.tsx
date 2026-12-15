import Room from "./Room";
import { useEffect, useRef, useState, type ReactNode } from "react";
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
  decimal,
  defaults,
  demoReading,
  history,
  july,
  meterError,
  money,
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

const pages = [
  ["Übersicht", LayoutGrid],
  ["Rechnung", ReceiptText],
  ["Abschlag", Wallet],
  ["Zählerstand", Gauge],
  ["Energie-Labor", FlaskConical],
] as const;
const titles = [
  "Stromübersicht",
  "Jahresrechnung 2025",
  "Abschlag planen",
  "Zählerstand erfassen",
  "Energie-Labor",
];
const months = [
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
const fullMonth = [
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
const deviceIcons = {
  dryer: Wind,
  washer: WashingMachine,
  tv: Tv,
  light: Lightbulb,
};
type Plan = ReturnType<typeof project>;
const balance = (n: number) =>
  n > 0 ? "Nachzahlung" : n < 0 ? "Guthaben" : "Ausgeglichen";
const amount = (n: number) => money(Math.abs(n));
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
  const paid = scenario.paidCents,
    total = paid + f.payments + Math.max(f.balanceCents, 0);
  return (
    <section className="card breakdown">
      <div className="between">
        <h2>Jahreskosten</h2>
        <button
          className="iconbtn"
          aria-label="Berechnung anzeigen"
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
        {["Bereits gezahlt", "Geplante Abschläge", balance(f.balanceCents)].map(
          (s, i) => (
            <div key={s}>
              <i className={"dot d" + i} />
              {s}
              <b>{amount([paid, f.payments, f.balanceCents][i])}</b>
            </div>
          ),
        )}
      </div>
    </section>
  );
}
function Chart({ f }: { f: Plan }) {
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
        <h2>{cost ? "Verbrauchskosten" : "Stromverbrauch"}</h2>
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
        {selected >= 8 ? "· Prognose" : ""}
      </div>
      {table ? (
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>Monat</th>
                <th>Verbrauch</th>
                <th>Kosten¹</th>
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
          <small>* Prognose · ¹ Ohne Grundpreis</small>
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
                (i >= 8 ? " Prognose" : "")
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
          Erfasst
          <i className="hatch" />
          Prognose
        </div>
        <button className="textbtn" onClick={() => showTable(!table)}>
          {table ? <ChartNoAxesColumn /> : <Table2 />}
          {table ? "Diagramm" : "Tabelle"}
        </button>
      </div>
      {cost && <small>34 ct/kWh, ohne Grundpreis. Einzelwerte gerundet.</small>}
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
  return (
    <section className="card quick">
      <h2>Schnellzugriff</h2>
      {(
        [
          [
            "Zählerstand eingeben",
            decimal(reading) + " kWh · 31.08.2026",
            Gauge,
            3,
          ],
          ["Rechnung verstehen", "Abrechnung 2025", ReceiptText, 1],
          ["Energie-Labor", "Gerätekosten vergleichen", FlaskConical, 4],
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
  const past = bill(2200, 84000);
  return (
    <div className="layout">
      <section className="card">
        <div className="between">
          <h2>Stromrechnung</h2>
          <span className="chip">01.01. – 31.12.2025</span>
        </div>
        <Rows
          rows={[
            ["Stromverbrauch", "2.200 kWh"],
            ["Arbeitspreis", "34 ct/kWh"],
            ["Verbrauchskosten", money(past.usageCents)],
            ["Grundpreis", money(tariff.annualBaseCents)],
            ["Jahreskosten", money(past.totalCents)],
            ["Gezahlte Abschläge", "− " + money(84000)],
            ["Nachzahlung", money(past.balanceCents)],
          ]}
        />
        <p className="tip">
          Sie haben 840 € vorausgezahlt. Die Stromkosten lagen bei 876 €. Die
          Differenz von 36 € gehört zur Abrechnung 2025.
        </p>
        <Primary click={() => window.print()}>Rechnung drucken</Primary>
      </section>
      <section className="card">
        <h2>Einfach erklärt</h2>
        {[
          [
            "Arbeitspreis",
            "Jede verbrauchte Kilowattstunde kostet hier 34 Cent.",
          ],
          [
            "Grundpreis",
            "Für den Stromanschluss fallen im Beispiel jährlich 128 € an, auch bei null Verbrauch.",
          ],
          [
            "Abschlag",
            "Ihre regelmäßige Vorauszahlung wird mit den tatsächlichen Kosten verrechnet.",
          ],
          [
            "Guthaben und Nachzahlung",
            "Wenn Sie mehr gezahlt haben als der Strom kostet, entsteht ein Guthaben. Bei zu niedrigen Abschlägen bleibt eine Nachzahlung.",
          ],
        ].map(([t, d]) => (
          <details key={t}>
            <summary>
              {t}
              <ChevronDown size={16} />
            </summary>
            <p>{d}</p>
          </details>
        ))}
        <p>Die Prognose für 2026 wird separat berechnet.</p>
        <Primary click={go}>Abschlag 2026 prüfen</Primary>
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
  const clamp = (v: number) => onChange(Math.max(0, Math.min(max, v)));
  return (
    <div className="control">
      <div className="between">
        <button
          aria-label={label + " verringern"}
          disabled={n <= 0}
          onClick={() => clamp(n - step)}
        >
          <Minus />
        </button>
        <strong>{unit === "€" ? money(n) : decimal(n) + " " + unit}</strong>
        <button
          aria-label={label + " erhöhen"}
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
            "linear-gradient(to right,#087456 " +
            (n / max) * 100 +
            "%, #d7e3de " +
            (n / max) * 100 +
            "%)",
        }}
      />
      <div className="between">
        <small>0{unit === "€" ? " €" : ""}</small>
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
  const [draft, edit] = useState((monthly / 100).toFixed(2).replace(".", ","));
  function choose(n: number) {
    set(n);
    edit((n / 100).toFixed(2).replace(".", ","));
  }
  const changeBy = monthly - 7000;
  return (
    <div className="layout">
      <section className="card">
        <h2>Monatlicher Abschlag</h2>
        <p>
          Noch vier Zahlungen von September bis Dezember 2026. Probieren Sie
          aus, welcher Betrag zu Ihrem Budget passt.
        </p>
        <Counter
          label="Monatsbetrag"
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
        <label htmlFor="euro">Betrag in Euro</label>
        <input
          id="euro"
          className="field"
          inputMode="decimal"
          value={draft}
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
            Bitte geben Sie einen gültigen Betrag ein, z. B. 85,50. Die Prognose
            zeigt den letzten gültigen Wert.
          </small>
        )}
        <div className="actions">
          <button className="primary" onClick={() => choose(f.next)}>
            {money(f.next)} übernehmen
          </button>
          <button className="textbtn" onClick={() => choose(7000)}>
            <RotateCcw />
            Auf 70 € zurücksetzen
          </button>
        </div>
        <p className="tip">
          {changeBy === 0
            ? "Ihr bisheriger Abschlag beträgt 70 € pro Monat."
            : "Sie zahlen viermal " +
              amount(changeBy) +
              (changeBy > 0 ? " mehr." : " weniger.") +
              " Aus dem bisherigen Abschlag von 70 € werden " +
              money(monthly) +
              "."}{" "}
          Ihre geschätzten Jahreskosten bleiben bei {money(f.totalCents)}. Der
          Abschlag verteilt die Kosten auf das Jahr.
        </p>
      </section>
      <section className="card">
        <h2>Prognose zum Jahresende</h2>
        <div className="outcome" role="status">
          {balance(f.balanceCents)}
          <strong>{amount(f.balanceCents)}</strong>
        </div>
        <Rows
          rows={[
            ["Jahreskosten", money(f.totalCents)],
            ["Bereits gezahlt", money(56000)],
            ["4 × " + money(monthly), money(f.payments)],
            ["Vorauszahlungen gesamt", money(f.payments + 56000)],
          ]}
        />
        <p>Alle Änderungen gelten nur in dieser Demo.</p>
        <Primary click={go}>Zur Übersicht</Primary>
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
  const [raw, edit] = useState(""),
    [error, invalid] = useState(""),
    [checked, check] = useState(false),
    [done, record] = useState(false);
  const high = !meterError(raw, july, true) && Number(raw) - july > 5000;
  return (
    <div className="layout">
      <section className="card">
        <h2>Stromzähler EK-001</h2>
        <p>
          Korrigieren Sie den Beispielwert für den 31. August. Die Prognose
          übernimmt den neuen Augustverbrauch. Die Schätzung für September bis
          Dezember bleibt gleich.
        </p>
        <Rows
          rows={[
            ["31. Juli 2026", decimal(july) + " kWh"],
            ["31. August 2026", decimal(reading) + " kWh"],
            ["Verbrauch im August", decimal(reading - july) + " kWh"],
          ]}
        />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const msg = meterError(raw, july, checked);
            invalid(msg);
            if (!msg) {
              save(Number(raw));
              record(true);
              edit("");
              check(false);
            }
          }}
        >
          <label htmlFor="reading">Zählerstand am 31.08.2026 (kWh)</label>
          <input
            id="reading"
            className="field"
            placeholder="z. B. 14100"
            inputMode="numeric"
            value={raw}
            onChange={(e) => {
              edit(e.target.value);
              invalid("");
              check(false);
              record(false);
            }}
            aria-invalid={!!error}
            aria-describedby="hint problem"
          />
          <small id="hint">
            Nur ganze kWh, ohne Tausenderpunkt oder Nachkommastellen.
          </small>
          {high && (
            <label className="tip">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => {
                  check(e.target.checked);
                  invalid("");
                }}
              />{" "}
              Über 5.000 kWh in einem Monat. Ich habe den Wert geprüft.
            </label>
          )}
          <div id="problem" role="alert">
            {error}
          </div>
          <div className="actions">
            <Primary>Prognose aktualisieren</Primary>
            {done && (
              <button type="button" className="textbtn" onClick={go}>
                Zur Übersicht
                <ArrowRight />
              </button>
            )}
          </div>
          {done && (
            <p role="status" className="tip">
              Zählerstand übernommen. Die Prognose ist aktualisiert.
            </p>
          )}
        </form>
      </section>
      <section className="card">
        <h2>So lesen Sie den Zähler ab</h2>
        <div className="dial">
          <span>1.8.0</span>014100 <small>kWh</small>
        </div>
        <p>
          Für diesen digitalen Beispielzähler zeigt 1.8.0 den gesamten
          Strombezug. Die führende Null können Sie mit eingeben.
        </p>
        <p>
          Zählernummer und Zählerstand sind zwei verschiedene Angaben. Diese
          Demo berücksichtigt nur einen Bezugszähler ohne Tarifwechsel oder
          Einspeisung.
        </p>
        <button
          className="textbtn"
          onClick={() => {
            save(demoReading);
            edit("");
            invalid("");
            record(true);
            check(false);
          }}
        >
          <RotateCcw />
          Beispielwert wiederherstellen
        </button>
      </section>
    </div>
  );
}
function Lab({
  uses,
  apply,
  go,
  reading,
  monthly,
}: {
  reading: number;
  monthly: number;
  uses: Uses;
  apply: (v: Uses) => void;
  go: () => void;
}) {
  const [id, pick] = useState<ApplianceId>("dryer"),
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
        <h2>Geräte im Haushalt</h2>
        <Room id={id} pick={pick} />
        <div className="devices">
          {appliances.map((item) => {
            const Icon = deviceIcons[item.id];
            return (
              <button
                key={item.id}
                aria-pressed={id === item.id}
                onClick={() => pick(item.id)}
              >
                <Icon />
                {item.name}
                {draft[item.id] !== item.uses && <span className="mark" />}
              </button>
            );
          })}
        </div>
        <div className="between">
          <h3>{a.unit} pro Woche</h3>
          <span className="chip">Bisher {a.uses}</span>
        </div>
        <Counter
          label={a.unit}
          unit={a.unit}
          n={draft[id]}
          max={a.max}
          onChange={(n) => update({ ...draft, [id]: n })}
        />
        <div className="mobileImpact" aria-live="polite">
          {rest.kwh >= 0 ? "Ersparnis" : "Mehrkosten"} bis Jahresende
          <b>{amount(rest.cents)}</b>
        </div>
        <p>
          {decimal(a.kwhPerUse)} kWh{" "}
          {a.unit === "Stunden" ? "pro Stunde" : "pro Durchgang"} × {draft[id]}{" "}
          × 52 Wochen ergeben {decimal(a.kwhPerUse * draft[id] * 52)} kWh im
          Jahr. Das kostet{" "}
          {money(Math.round(a.kwhPerUse * draft[id] * 52 * 34))}.
        </p>
        <p className="tip">
          {diff === 0
            ? "Ändern Sie die Nutzung, um den Unterschied zu sehen."
            : Math.abs(diff) * weeks +
              " " +
              a.unit +
              (diff > 0 ? " mehr" : " weniger") +
              " in 17 Wochen ergeben " +
              amount(Math.round(Math.abs(diff) * weeks * a.kwhPerUse * 34)) +
              (diff > 0 ? " Mehrkosten." : " Ersparnis.")}
        </p>
        <button className="textbtn" onClick={() => update({ ...defaults })}>
          <RotateCcw />
          Alle Geräte zurücksetzen
        </button>
      </section>
      <section className="card">
        <h2>Alle vier Geräte</h2>
        <div className="outcome" role="status">
          {rest.kwh >= 0 ? "Ersparnis" : "Mehrkosten"} bis Jahresende
          <strong>{amount(rest.cents)}</strong>
          {decimal(Math.abs(rest.kwh))} kWh · 17 Wochen
        </div>
        <Rows
          rows={[
            ["Jahreskosten 2026", money(next.totalCents)],
            [balance(next.balanceCents) + " 2026", amount(next.balanceCents)],
            [
              year.kwh >= 0
                ? "Ersparnis über 52 Wochen"
                : "Mehrkosten über 52 Wochen",
              amount(year.cents),
            ],
          ]}
        />
        <p>
          Vergleich mit der ursprünglichen Nutzung bei 34 ct/kWh. Die
          Geräteleistung ist angenommen, der Grundpreis bleibt gleich.
        </p>
        <p>
          Nur der Unterschied für 17 Wochen fließt in die Prognose ein. Ihre
          Auswahl ersetzt frühere Experimente.
        </p>
        <Primary
          click={() => {
            apply(draft);
            go();
          }}
        >
          In Prognose übernehmen
        </Primary>
        <button className="textbtn cancel" onClick={go}>
          Änderungen verwerfen
        </button>
      </section>
    </div>
  );
}
function App() {
  const [page, setPage] = useState(0),
    [reading, setReading] = useState(demoReading),
    [monthly, setMonthly] = useState(7000),
    [uses, setUses] = useState<Uses>({ ...defaults });
  const [modal, open] = useState(""),
    ref = useRef<HTMLDialogElement>(null),
    heading = useRef<HTMLHeadingElement>(null);
  const f = project(reading, monthly, uses);
  function go(i: number) {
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
        Zum Inhalt
      </a>
      <header>
        <div className="shell top">
          <button
            className="logo"
            onClick={() => go(0)}
            aria-label="EnergieKlar Startseite"
          >
            <span>
              <Zap size={24} strokeWidth={2.2} fill="currentColor" />
            </span>
            EnergieKlar
          </button>
          <nav aria-label="Hauptnavigation">
            {pages.map(([name, Icon], i) => (
              <button
                key={i}
                onClick={() => go(i)}
                aria-current={page === i ? "page" : undefined}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <div className="utilities">
            <button
              title="Hilfe zur Demo"
              className="iconbtn"
              aria-label="Hilfe zur Demo"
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
            Stand: 31. August 2026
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
                  Prognose 2026
                </span>
                <div
                  className={
                    Math.abs(f.balanceCents) > 999999
                      ? "heroSum large"
                      : "heroSum"
                  }
                >
                  {amount(f.balanceCents)}
                </div>
                <h2>
                  {f.balanceCents === 0
                    ? "Voraussichtlich ausgeglichen"
                    : "Voraussichtliche " + balance(f.balanceCents)}
                </h2>
                <p>
                  Aktueller Abschlag: <b>{money(monthly)}</b> / Monat
                </p>
                <Primary click={() => go(2)}>Abschlag prüfen</Primary>
              </div>
            </section>
            <Breakdown f={f} open={() => open("math")} />
            <Chart f={f} />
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
            Musterhaushalt · Fiktive Daten · Keine Vertragsänderung
          </span>
          <button className="textbtn" onClick={() => open("demo")}>
            <RotateCcw />
            Demo zurücksetzen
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
              ? "So entsteht die Prognose"
              : modal === "help"
                ? "Hilfe zur Demo"
                : "Ihre Demo"}
          </h2>
          <button
            className="iconbtn"
            aria-label="Schließen"
            onClick={() => open("")}
          >
            <X />
          </button>
        </div>
        {modal === "math" ? (
          <>
            <p>
              Ein Bruttopreis über das ganze Kalenderjahr. Der Januar startet
              bei 12.500 kWh.
            </p>
            <Rows
              rows={[
                ["Januar bis August", decimal(f.toDate) + " kWh"],
                ["September bis Dezember", decimal(f.remaining) + " kWh"],
                ["Jahresverbrauch", decimal(f.kwh) + " kWh"],
                ["Strom zu 34 ct/kWh", money(f.usageCents)],
                ["Grundpreis", money(12800)],
                ["Gesamtkosten", money(f.totalCents)],
              ]}
            />
            <p>
              Für die letzten vier Monate sind 879 kWh angenommen. Das
              Energie-Labor ändert nur diesen Anteil. Monatswerte sind gerundet.
            </p>
          </>
        ) : modal === "help" ? (
          <>
            <p>
              Die Übersicht zeigt, ob Ihre Vorauszahlungen für 2026
              voraussichtlich ausreichen. Ändern Sie den Abschlag oder testen
              Sie den Verbrauch Ihrer Geräte.
            </p>
            <p>
              Die Rechnung von 2025 dient als Vergleich. Im Bereich Zählerstand
              können Sie die Augustablesung korrigieren.
            </p>
            <Primary
              click={() => {
                open("");
                go(4);
              }}
            >
              Zum Energie-Labor
            </Primary>
          </>
        ) : (
          <>
            <p>
              Dieses unabhängige Beispiel verwendet fiktive Stromdaten. Es
              sendet keine Zählerstände oder Zahlungen. Beim Neuladen werden
              alle Werte zurückgesetzt.
            </p>
            <p>
              {changed
                ? "Beim Zurücksetzen gehen Ihre Änderungen verloren."
                : "Die Übersicht verwendet die Ausgangswerte."}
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
              Ausgangswerte wiederherstellen
            </Primary>
          </>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
