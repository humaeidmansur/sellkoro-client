"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { languageOptions } from "@/i18n/translations";
import { useI18n } from "@/i18n/LanguageProvider";

export function LanguageSelector() {
  const { language, setLanguage } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const current = languageOptions.find((option) => option.code === language) ?? languageOptions[0];

  return (
    <div className="relative" ref={containerRef}>
      <button
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Language: ${current.label}`}
        className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#d4b86a]/45 bg-[#0a4a3d] px-3 py-2 text-[0.76rem] font-bold tracking-[0.01em] text-[#f7f1df] shadow-[0_6px_16px_rgba(6,42,35,0.18)] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#e8c96a] hover:bg-[#0c5947] hover:shadow-[0_10px_22px_rgba(6,42,35,0.24)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8c96a] dark:border-[#d4b86a]/35 dark:bg-[#123d34] dark:text-[#f7f1df] dark:hover:bg-[#165044]"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span aria-hidden="true" className="text-[0.95rem] leading-none">{current.flag}</span>
        <span>{current.label}</span>
        <ChevronDown aria-hidden="true" size={14} className={`text-[#e8c96a] transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <ul
          className="absolute right-0 z-[70] mt-2 min-w-[180px] rounded-2xl border border-[#d4b86a]/30 bg-[#fffaf0] p-1.5 shadow-[0_18px_40px_rgba(20,36,31,0.16)] backdrop-blur-sm transition-all duration-200 dark:border-[#d4b86a]/20 dark:bg-[#16332d]"
          role="listbox"
        >
          {languageOptions.map((option) => {
            const active = option.code === language;
            return (
              <li key={option.code} role="option" aria-selected={active}>
                <button
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[0.78rem] font-semibold transition-all duration-150 ${active ? "bg-[#0c5947] text-[#f8f2df] shadow-[inset_0_0_0_1px_rgba(232,201,106,0.28)]" : "text-[#1f3a33] hover:bg-[#f2ead6] dark:text-[#f3ede0] dark:hover:bg-[#1d433b]"}`}
                  onClick={() => {
                    setLanguage(option.code);
                    setOpen(false);
                  }}
                  type="button"
                >
                  <span aria-hidden="true" className="text-[1rem] leading-none">{option.flag}</span>
                  <span className="flex-1">{option.label}</span>
                  {active ? <Check aria-hidden="true" size={14} className="text-[#e8c96a]" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
