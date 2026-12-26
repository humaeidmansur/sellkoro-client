import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import { translateDynamicTexts } from "@/lib/translate-content";

export function useTranslatedContent(texts: string[]): string[] {
  const { language } = useI18n();
  const [out, setOut] = useState<string[]>(texts);

  useEffect(() => {
    let active = true;
    if (language === "en") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset to source texts when switching back to default language
      setOut(texts);
      return;
    }
    void translateDynamicTexts(texts, language).then((translated) => {
      if (active) setOut(translated);
    });
    return () => { active = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, JSON.stringify(texts)]);

  return language === "en" ? texts : out;
}
