import { API_BASE_URL } from "@/lib/api";
import type { Language } from "@/i18n/translations";

const memoryCache = new Map<string, string>();

function key(lang: Language, text: string): string {
  return `${lang}::${text}`;
}

export async function translateDynamicTexts(texts: string[], lang: Language): Promise<string[]> {
  if (lang === "en") return texts;
  const out: string[] = new Array(texts.length);
  const missing: { index: number; text: string }[] = [];
  for (let i = 0; i < texts.length; i++) {
    const t = texts[i] ?? "";
    if (!t.trim()) { out[i] = t; continue; }
    const k = key(lang, t);
    const cached = memoryCache.get(k);
    if (cached !== undefined) { out[i] = cached; } else { missing.push({ index: i, text: t }); }
  }
  if (missing.length === 0) return out;
  try {
    const res = await fetch(`${API_BASE_URL}/api/ai/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target: lang, texts: missing.map((m) => m.text) }),
    });
    const payload = await res.json().catch(() => undefined) as { data?: { translations?: string[] } } | undefined;
    const translations = payload?.data?.translations;
    for (let i = 0; i < missing.length; i++) {
      const translated = Array.isArray(translations) && typeof translations[i] === "string" ? translations[i] : missing[i].text;
      out[missing[i].index] = translated;
      memoryCache.set(key(lang, missing[i].text), translated);
    }
  } catch {
    for (const m of missing) out[m.index] = m.text;
  }
  for (let i = 0; i < out.length; i++) if (typeof out[i] !== "string") out[i] = texts[i] ?? "";
  return out;
}
