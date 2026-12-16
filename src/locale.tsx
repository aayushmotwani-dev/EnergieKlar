import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { tariff, type ApplianceId } from "./energy";

type Language = "de" | "en";
const preference = "energieklar.language";
const names = { de: "Deutsch", en: "English" };
const devices = {
  en: {
    dryer: ["Dryer", "Drying cycles", "drying cycle"],
    washer: ["Washing machine", "Wash cycles", "wash cycle"],
    tv: ["TV", "Hours", "hour"],
    light: ["Lighting", "Hours", "hour"],
  },
  de: {
    dryer: ["Wäschetrockner", "Trockengänge", "Trockengang"],
    washer: ["Waschmaschine", "Waschgänge", "Waschgang"],
    tv: ["Fernseher", "Stunden", "Stunde"],
    light: ["Beleuchtung", "Stunden", "Stunde"],
  },
};

// Every new tab starts in German. A reload keeps the chosen language.
function initialLanguage(): Language {
  try {
    return sessionStorage.getItem(preference) === "en" ? "en" : "de";
  } catch {
    return "de";
  }
}

function localeFor(lang: Language, choose: (next: Language) => void) {
  const en = lang === "en";
  const locale = en ? "en-GB" : "de-DE";
  const t = (german: string, english: string) => (en ? english : german);
  const currency = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
  });
  const wholeCurrency = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const money = (cents: number) => currency.format(cents / 100);
  const euros = (cents: number) =>
    cents % 100 ? money(cents) : wholeCurrency.format(cents / 100);
  const rate = en
    ? money(tariff.centsPerKwh) + "/kWh"
    : tariff.centsPerKwh + "\u00a0ct/kWh";
  const decimal = (n: number) => number.format(n);
  const amount = (cents: number) => money(Math.abs(cents));
  const balance = (cents: number) =>
    cents > 0
      ? t("Nachzahlung", "Balance due")
      : cents < 0
        ? t("Guthaben", "Credit")
        : t("Ausgeglichen", "Paid in full");
  const device = (id: ApplianceId) => devices[lang][id][0];
  const unit = (id: ApplianceId, count?: number) =>
    devices[lang][id][count === 1 ? 2 : 1];
  return {
    lang,
    en,
    t,
    money,
    euros,
    rate,
    decimal,
    amount,
    balance,
    device,
    unit,
    choose,
  };
}

const LanguageContext = createContext<ReturnType<typeof localeFor> | null>(
  null,
);
export function useLocale() {
  const locale = useContext(LanguageContext);
  if (!locale) throw new Error("Missing language provider");
  return locale;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, choose] = useState(initialLanguage);
  const locale = useMemo(() => localeFor(lang, choose), [lang]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      "EnergieKlar · " +
      locale.t("Stromprognose 2026", "Electricity forecast 2026");
    try {
      sessionStorage.setItem(preference, lang);
    } catch {
      /* The current tab still works without storage. */
    }
  }, [lang, locale]);
  return (
    <LanguageContext.Provider value={locale}>
      {children}
    </LanguageContext.Provider>
  );
}

export function LanguageSwitch() {
  const { lang, choose, t } = useLocale();
  return (
    <div
      className="languages"
      role="group"
      aria-label={t("Sprache", "Language")}
    >
      {(["de", "en"] as const).map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          title={names[code]}
          aria-label={names[code]}
          aria-pressed={lang === code}
          onClick={() => choose(code)}
        >
          <span className="fullName">{names[code]}</span>
          <span className="shortName">{code.toUpperCase()}</span>
        </button>
      ))}
    </div>
  );
}
