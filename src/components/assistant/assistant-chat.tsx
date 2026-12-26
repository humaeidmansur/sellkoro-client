"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Bot, LoaderCircle, RotateCcw, Send, Sparkles } from "lucide-react";
import { usePathname } from "next/navigation";
import { ProductCard } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useAuth } from "@/hooks/use-auth";
import { authenticatedFetch, AuthTokenError } from "@/lib/auth-token";
import { getPublicProductById } from "@/lib/api";
import { MarkdownMessage, stripInternalIds } from "@/components/assistant/markdown-message";
import type { PublicProduct } from "@/types/api";
import type { AssistantChatResponse, AssistantRecommendation } from "@/types/assistant";
import { useI18n } from "@/i18n/LanguageProvider";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  products?: PublicProduct[];
  status?: "error";
};

const SUGGESTION_KEYS = [
  "assistant.suggestion1",
  "assistant.suggestion2",
  "assistant.suggestion3",
  "assistant.suggestion4",
  "assistant.suggestion5",
] as const;

function toConversation(messages: ChatMessage[]) {
  return messages
    .filter((m) => !m.status)
    .slice(-6)
    .map((m) => ({ role: m.role, text: m.text.slice(0, 500) }));
}

function productId(value: AssistantRecommendation): string | undefined {
  return typeof value.id === "string" && /^[0-9a-fA-F]{24}$/.test(value.id) ? value.id : undefined;
}

export function AssistantChat() {
  const { t } = useI18n();
  const { isAuthenticated, isPending } = useAuth();
  const pathname = usePathname();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retryText, setRetryText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const canSend = useMemo(() => input.trim().length > 0 && !loading, [input, loading]);

  async function resolveRecommendations(items: AssistantRecommendation[]): Promise<PublicProduct[]> {
    const ids = items.map(productId).filter((id): id is string => Boolean(id)).slice(0, 5);
    const results = await Promise.all(ids.map(async (id) => {
      try { return await getPublicProductById(id); } catch { return null; }
    }));
    return results.filter((item): item is PublicProduct => item !== null);
  }

  async function send(textValue?: string) {
    const text = (textValue ?? input).trim();
    if (!text || loading) return;
    if (!isAuthenticated) return;
    setError("");
    setRetryText("");
    setInput("");
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: "user", text };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setLoading(true);
    try {
      const response = await authenticatedFetch("/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, conversation: toConversation(messages) }),
      });
      const payload = (await response.json().catch(() => undefined)) as AssistantChatResponse | { message?: string } | undefined;
      if (!response.ok || !payload || !("success" in payload) || payload.success !== true) {
        const message = payload && "message" in payload && typeof payload.message === "string"
          ? payload.message : t("assistant.errorDefault");
        throw new Error(message);
      }
      const products = await resolveRecommendations(payload.data.recommendations || []);
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text: payload.data.message, products }]);
    } catch (caught) {
      const message = caught instanceof AuthTokenError
        ? t("assistant.sessionExpired")
        : caught instanceof Error ? caught.message : t("assistant.errorDefault");
      setError(message);
      setRetryText(text);
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text: message, status: "error" }]);
    } finally {
      setLoading(false);
    }
  }

  function clearConversation() {
    setMessages([]);
    setError("");
    setRetryText("");
    setInput("");
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pt-8 pb-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <aside className="py-2 lg:py-4">
          <p className="text-[0.7rem] font-bold tracking-[0.16em] text-primary uppercase">{t("assistant.brand")}</p>
          <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3rem)] leading-[1.1] font-bold text-base-content">{t("assistant.heading")}</h1>
          <p className="mt-3 max-w-[34rem] text-[0.875rem] leading-[1.75] text-base-content/70">
            {t("assistant.intro")}
          </p>
          <div className="my-5 flex flex-wrap gap-2.5">
            {SUGGESTION_KEYS.map((key) => {
              const suggestion = t(key);
              return (
              <button
                className="inline-flex items-center gap-2 rounded-full border border-base-300 bg-base-200 px-3.5 py-2 text-[0.8rem] font-medium text-base-content transition-colors hover:border-primary/40 hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-55"
                disabled={loading || !isAuthenticated}
                key={key}
                onClick={() => void send(suggestion)}
                type="button"
              >
                <Sparkles aria-hidden="true" className="text-accent" size={14} />
                <span>{suggestion}</span>
              </button>
              );
            })}
          </div>
          <p className="border-t border-base-300 pt-4 text-[0.78rem] leading-[1.6] text-base-content/65">
            {t("assistant.disclaimer")}
          </p>
        </aside>

        <section aria-label={t("assistant.conversationAria")} className="min-w-0 overflow-hidden rounded-2xl border border-base-300 bg-base-200">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-base-300 bg-base-200 px-4 py-4 sm:px-5">
            <div className="min-w-0">
              <p className="m-0 flex items-center gap-2 text-[0.95rem] font-bold text-primary">
                <Bot aria-hidden="true" size={18} /> {t("assistant.brand")}
              </p>
              <p className="mt-1 mb-0 text-[0.8rem] text-base-content/65">{t("assistant.brandSubtitle")}</p>
            </div>
            <button
              className="inline-flex items-center gap-1.5 rounded-lg border border-base-300 bg-transparent px-3 py-2 text-[0.76rem] font-medium text-base-content/70 transition-colors hover:border-primary/40 hover:text-base-content disabled:cursor-not-allowed disabled:opacity-50"
              disabled={loading || messages.length === 0}
              onClick={clearConversation}
              type="button"
            >
              <RotateCcw aria-hidden="true" size={14} /> {t("assistant.clear")}
            </button>
          </div>

          {!isPending && !isAuthenticated ? (
            <div className="grid gap-3 px-4 pt-4 sm:px-5">
              <EmptyState title={t("assistant.signInTitle")} description={t("assistant.signInDescription")} />
              <Link className="btn-market-primary w-fit no-underline" href={`/login?returnTo=${encodeURIComponent(pathname || "/assistant")}`}>{t("assistant.signInButton")}</Link>
            </div>
          ) : null}

          <div aria-live="polite" className="grid max-h-[min(62vh,720px)] min-h-[360px] gap-5 overflow-y-auto bg-base-100/60 p-4 sm:p-5" ref={listRef}>
            <div className="flex w-full flex-col items-start gap-3">
              <div className="w-full max-w-[min(760px,100%)] rounded-2xl rounded-bl-sm border border-base-300 bg-base-100 px-4 py-3.5 text-base-content sm:px-5 sm:py-4">
                <p className="m-0 mb-2 text-[0.68rem] font-bold tracking-[0.08em] text-base-content/60 uppercase">
                  {t("assistant.brand")}
                </p>
                <MarkdownMessage text={t("assistant.welcome")} />
              </div>
            </div>
            {messages.map((message) => (
              <div className={`flex w-full flex-col gap-3 ${message.role === "user" ? "items-end" : "items-start"}`} key={message.id}>
                <div
                  className={`w-full max-w-[min(760px,100%)] rounded-2xl border px-4 py-3.5 sm:px-5 sm:py-4 ${
                    message.role === "user"
                      ? "rounded-br-sm border-primary bg-primary text-primary-content"
                      : message.status === "error"
                        ? "rounded-bl-sm border-error/40 bg-error/10 text-base-content"
                        : "rounded-bl-sm border-base-300 bg-base-100 text-base-content"
                  }`}
                >
                  <p className={`m-0 mb-2 text-[0.68rem] font-bold tracking-[0.08em] uppercase ${message.role === "user" ? "text-primary-content/80" : "text-base-content/60"}`}>
                    {message.role === "user" ? t("assistant.you") : t("assistant.brand")}
                  </p>
                  {message.role === "assistant" && !message.status ? (
                    <MarkdownMessage text={message.text} />
                  ) : (
                    <p className="m-0 text-[0.875rem] leading-[1.7] break-words whitespace-pre-wrap">{stripInternalIds(message.text)}</p>
                  )}
                </div>
                {message.products?.length ? (
                  <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {message.products.map((product) => <ProductCard key={product.id || product._id || product.title} label={t("assistant.recommended")} product={product} />)}
                  </div>
                ) : null}
              </div>
            ))}
            {loading ? (
              <div className="flex w-full flex-col items-start">
                <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-bl-sm border border-base-300 bg-base-100 px-4 py-3 text-[0.85rem] text-base-content/70">
                  <LoaderCircle aria-hidden="true" className="auth-spinner text-primary" size={16} />
                  <span>{t("assistant.finding")}</span>
                </div>
              </div>
            ) : null}
          </div>

          {error ? (
            <div className="grid gap-3 border-t border-base-300 px-4 py-4 sm:px-5">
              <ErrorState title={t("assistant.unavailableTitle")} message={error} />
              {retryText ? <Button disabled={loading} onClick={() => void send(retryText)} type="button" variant="outline">{t("assistant.tryAgain")}</Button> : null}
            </div>
          ) : null}

          <form className="border-t border-base-300 bg-base-200 px-4 py-4 sm:px-5" onSubmit={(event) => { event.preventDefault(); void send(); }}>
            <label className="sr-only" htmlFor="assistant-message">{t("assistant.messageLabel")}</label>
            <textarea
              className="min-h-[84px] w-full resize-y rounded-xl border border-base-300 bg-base-100 px-4 py-3 text-[0.9rem] text-base-content placeholder:text-base-content/50 focus:border-primary focus:outline-2 focus:outline-primary/20 disabled:cursor-not-allowed disabled:opacity-70"
              disabled={loading || !isAuthenticated || isPending}
              id="assistant-message"
              maxLength={2000}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); if (canSend) void send(); }
              }}
              placeholder={isAuthenticated ? t("assistant.placeholderActive") : t("assistant.placeholderInactive")}
              rows={2}
              value={input}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[0.74rem] text-base-content/60">{t("assistant.keyboardHint")}</span>
              <button className="btn-market-primary inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border-0 px-4 text-[0.82rem] font-semibold disabled:cursor-not-allowed disabled:opacity-55" disabled={!canSend || !isAuthenticated || isPending} type="submit">
                {loading ? <LoaderCircle aria-hidden="true" className="auth-spinner" size={16} /> : <Send aria-hidden="true" size={16} />}
                <span>{t("assistant.send")}</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
