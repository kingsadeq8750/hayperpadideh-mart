
"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";

import { dictionaries } from "../../lib/dictionary";
import type { Language, TranslationKey } from "../../lib/dictionary";

type LanguageContextType = {
  lang: Language;
  toggleLang: () => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined
);

export function LanguageProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [lang, setLang] = useState<Language>("fa");

  // بازیابی زبان ذخیره‌شده
  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("hayper_lang");

      if (savedLang === "fa" || savedLang === "en") {
        setLang(savedLang);
      }
    } catch (error) {
      console.error("Language loading error:", error);
    }
  }, []);

  // تنظیم خودکار زبان و جهت صفحه
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  }, [lang]);

  // تغییر زبان و ذخیره آن
  const toggleLang = () => {
    setLang((currentLang) => {
      const newLang = currentLang === "fa" ? "en" : "fa";

      try {
        localStorage.setItem("hayper_lang", newLang);
      } catch (error) {
        console.error("Language saving error:", error);
      }

      return newLang;
    });
  };

  // دریافت ترجمه
  const t = (key: TranslationKey): string => {
    return dictionaries[lang][key];
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        toggleLang,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error(
      "useLanguage must be used within LanguageProvider"
    );
  }

  return context;
}
