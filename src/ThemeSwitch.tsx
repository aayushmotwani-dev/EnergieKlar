import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useLocale } from "./locale";

// The small pre-paint script in index.html sets the initial preference.
const key = "energieklar.theme";
const query = "(prefers-color-scheme: dark)";
export function ThemeSwitch() {
  const { t } = useLocale();
  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme || "light",
  );
  const [automatic, setAutomatic] = useState(() => {
    try {
      return !["light", "dark"].includes(localStorage.getItem(key) || "");
    } catch {
      return true;
    }
  });
  const dark = theme === "dark";
  useEffect(() => {
    if (!automatic || !window.matchMedia) return;
    const media = window.matchMedia(query);
    const update = () => setTheme(media.matches ? "dark" : "light");
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, [automatic]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#151617" : "#f6f6f7");
  }, [theme, dark]);
  const label = dark
    ? t("Hellen Modus aktivieren", "Switch to light mode")
    : t("Dunklen Modus aktivieren", "Switch to dark mode");
  return (
    <button
      type="button"
      className="iconbtn themeSwitch"
      aria-label={label}
      title={label}
      onClick={() => {
        const next = dark ? "light" : "dark";
        setAutomatic(false);
        setTheme(next);
        try {
          localStorage.setItem(key, next);
        } catch {
          /* The preference still applies for this session. */
        }
      }}
    >
      {dark ? <Sun size={19} /> : <Moon size={18} />}
    </button>
  );
}
