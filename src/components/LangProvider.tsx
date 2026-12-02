"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getDict, LANGS, RTL_LANGS, type DictKey, type LangCode } from "../i18n";
import { getTheme, setTheme, getLang, setLang } from "../lib/store";

type LangCtx = { lang: LangCode; t: (k: DictKey) => string; setLangCode: (c: LangCode) => void; theme: "dark" | "light"; toggleTheme: () => void };
const Ctx = createContext<LangCtx>({ lang: "en", t: (k) => getDict("en")[k], setLangCode: () => {}, theme: "dark", toggleTheme: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(() => (typeof window === "undefined" ? "en" : (getLang() as LangCode) || "en"));
  const [theme, setThemeState] = useState<"dark" | "light">(() => (typeof window === "undefined" ? "dark" : getTheme()));
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = (RTL_LANGS as string[]).includes(lang) ? "rtl" : "ltr";
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle("light", theme === "light");
  }, [lang, theme]);
  const setLangCode = (c: LangCode) => { setLang(c); setLangState(c); };
  const toggleTheme = () => { const n = theme === "dark" ? "light" : "dark"; setTheme(n); setThemeState(n); };
  const dict = getDict(lang);
  return <Ctx.Provider value={{ lang, t: (k) => dict[k] ?? k, setLangCode, theme, toggleTheme }}>{children}</Ctx.Provider>;
}

export function useLang() { return useContext(Ctx); }
/** Translated chrome string usable inside server components. */
export function T({ k }: { k: DictKey }) {
  const { t } = useLang();
  return <>{t(k)}</>;
}
export { LANGS };
