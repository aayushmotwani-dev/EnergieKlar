import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import {
  CalendarDays,
  ChevronDown,
  CircleHelp,
  FlaskConical,
  Gauge,
  House,
  LayoutGrid,
  ReceiptText,
  RotateCcw,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import {
  appliances,
  defaults,
  demoReading,
  future,
  meterStart,
  project,
  scenario,
  tariff,
  type ApplianceId,
  type Uses,
} from "./energy";
import { LanguageProvider, LanguageSwitch, useLocale } from "./locale";
import { ThemeSwitch } from "./ThemeSwitch";
import { Invoice } from "./Invoice";
import { Lab } from "./Lab";
import { Meter } from "./Meter";
import { Overview } from "./Overview";
import { Payment } from "./Payment";
import { Primary } from "./Primary";
import { Rows } from "./Rows";
import "./style.css";

const slugs = [
  "uebersicht",
  "rechnung",
  "abschlag",
  "zaehlerstand",
  "energie-labor",
];
// Other anchors, such as the skip link, return -1 and leave the page as it is.
const linkedPage = () => slugs.indexOf(location.hash.slice(1) || slugs[0]);

function App() {
  const { t, money, decimal, rate, lang } = useLocale();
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
    t("Zählerstand korrigieren", "Correct the meter reading"),
    t("Energie-Labor", "Energy Lab"),
  ];

  const [page, setPage] = useState(() => Math.max(0, linkedPage())),
    [reading, setReading] = useState(demoReading),
    [monthly, setMonthly] = useState<number>(scenario.currentMonthlyCents),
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
    if (i !== page)
      try {
        history.pushState(null, "", "#" + slugs[i]);
      } catch {
        /* Some sandboxed previews have no history. */
      }
    show(i, appliance);
  }
  function show(i: number, appliance: ApplianceId = "dryer") {
    // Render first, so an open dialog is closed before the heading takes focus.
    flushSync(() => {
      if (i === 4) selectInitial(appliance);
      setPage(i);
    });
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }
  // Listen before the first paint. A quick Back after a reload would get lost otherwise.
  useLayoutEffect(() => {
    const back = () => {
      const i = linkedPage();
      if (i < 0 || i === page) return;
      open("");
      show(i);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [page]);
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
    monthly !== scenario.currentMonthlyCents ||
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
          <Overview
            f={f}
            reading={reading}
            monthly={monthly}
            uses={uses}
            go={go}
            showMath={() => open("math")}
            hint={hint}
            dismiss={dismiss}
          />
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
              ? t("Berechnung der Prognose", "How the forecast is calculated")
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
                `Die Berechnung nutzt das ganze Jahr über denselben Bruttopreis. Anfang Januar stand der Zähler bei ${decimal(meterStart)} kWh.`,
                `The calculation uses the same rate, including tax, for the whole year. The meter stood at ${decimal(meterStart)} kWh at the start of January.`,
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
                  t(`Strom zu ${rate}`, `Electricity at ${rate}`),
                  money(f.usageCents),
                ],
                [
                  t("Grundpreis", "Fixed charge"),
                  money(tariff.annualBaseCents),
                ],
                [t("Gesamtkosten", "Total cost"), money(f.totalCents)],
              ]}
            />
            <p>
              {t(
                `Für die letzten vier Monate werden ${decimal(future)} kWh geschätzt. Änderungen im Energie-Labor wirken sich nur auf diesen Teil aus. Die Monatswerte sind gerundet.`,
                `The last four months are estimated at ${decimal(future)} kWh. Changes in the Energy Lab only affect this part. Monthly values are rounded.`,
              )}
            </p>
          </>
        ) : modal === "help" ? (
          <>
            <p>
              {t(
                "Die Übersicht zeigt, ob Ihre Abschläge für 2026 voraussichtlich reichen. Unter „Abschlag“ können Sie den Betrag ändern, im Energie-Labor die Nutzung Ihrer Geräte.",
                "The overview shows whether your payments will probably cover your electricity costs in 2026. You can change the amount under Payments and your appliance use in the Energy Lab.",
              )}
            </p>
            <p>
              {t(
                "Zum Vergleich gibt es die Rechnung von 2025. Den Zählerstand für August können Sie unter „Zählerstand“ korrigieren.",
                "The 2025 bill is there for comparison. You can correct the August reading under Meter.",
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
                "Die Stromdaten in dieser Demo sind erfunden. Ihre Eingaben bleiben im Browser und sind nach dem Neuladen wieder weg.",
                "The electricity data in this demo is made up. What you enter stays in your browser and is gone after a reload.",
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
                setMonthly(scenario.currentMonthlyCents);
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
