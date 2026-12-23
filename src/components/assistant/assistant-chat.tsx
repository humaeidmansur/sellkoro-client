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
import type { PublicProduct } from "@/types/api";
import type { AssistantChatResponse, AssistantRecommendation } from "@/types/assistant";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  products?: PublicProduct[];
  status?: "error";
};

const SUGGESTIONS = [
  "Find electronics under $200",
  "Show me budget-friendly furniture",
  "I need a gift for a student",
  "Find recently listed items",
  "Help me compare two laptops",
];

const WELCOME: ChatMessage = {
  id: "welcome",
  role: "assistant",
  text: "Hello! I'm your SellKoro shopping assistant. Tell me what you're looking for, and I'll help you discover something useful from real SellKoro listings.",
};

function toConversation(messages: ChatMessage[]) {
  return messages
    .filter((m) => m.id !== "welcome" && !m.status)
    .slice(-6)
    .map((m) => ({ role: m.role, text: m.text.slice(0, 500) }));
}

function productId(value: AssistantRecommendation): string | undefined {
  return typeof value.id === "string" && /^[0-9a-fA-F]{24}$/.test(value.id) ? value.id : undefined;
}

export function AssistantChat() {
  const { isAuthenticated, isPending } = useAuth();
  const pathname = usePathname();
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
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
          ? payload.message : "The shopping assistant could not respond right now.";
        throw new Error(message);
      }
      const products = await resolveRecommendations(payload.data.recommendations || []);
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text: payload.data.message, products }]);
    } catch (caught) {
      const message = caught instanceof AuthTokenError
        ? "Your session has expired. Please sign in again."
        : caught instanceof Error ? caught.message : "The shopping assistant could not respond right now.";
      setError(message);
      setRetryText(text);
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text: message, status: "error" }]);
    } finally {
      setLoading(false);
    }
  }

  function clearConversation() {
    setMessages([WELCOME]);
    setError("");
    setRetryText("");
    setInput("");
  }

  return (
    <div className="assistant-shell">
      <div className="assistant-layout">
        <aside className="assistant-aside">
          <p className="section-kicker">SellKoro AI</p>
          <h1>Shopping assistant</h1>
          <p>Ask for products by budget, category, condition, or need. Recommendations are grounded in real approved SellKoro listings.</p>
          <div className="assistant-suggestions">
            {SUGGESTIONS.map((suggestion) => (
              <button key={suggestion} type="button" className="assistant-suggestion" disabled={loading || !isAuthenticated} onClick={() => void send(suggestion)}>
                <Sparkles aria-hidden="true" size={14} />
                <span>{suggestion}</span>
              </button>
            ))}
          </div>
          <p className="assistant-note">The assistant can help you discover listings, but prices and availability come from actual product records.</p>
        </aside>

        <section className="assistant-chat" aria-label="Shopping assistant conversation">
          <div className="assistant-chat-header">
            <div>
              <p className="assistant-chat-title"><Bot aria-hidden="true" size={18} /> SellKoro Assistant</p>
              <p className="assistant-chat-subtitle">Conversational shopping help, grounded in real listings.</p>
            </div>
            <button type="button" className="assistant-clear" onClick={clearConversation} disabled={loading || messages.length <= 1}>
              <RotateCcw aria-hidden="true" size={14} /> Clear
            </button>
          </div>

          {!isPending && !isAuthenticated ? (
            <div className="assistant-auth-gate">
              <EmptyState title="Sign in to use the assistant" description="The shopping assistant uses your authenticated SellKoro session to protect the AI endpoint and enforce rate limits." />
              <Link className="btn-market-primary assistant-signin" href={`/login?returnTo=${encodeURIComponent(pathname || "/assistant")}`}>Sign in</Link>
            </div>
          ) : null}

          <div className="assistant-messages" ref={listRef} aria-live="polite">
            {messages.map((message) => (
              <div key={message.id} className={`assistant-message is-${message.role}${message.status === "error" ? " is-error" : ""}`}>
                <div className="assistant-message-bubble">
                  <p className="assistant-message-role">{message.role === "user" ? "You" : "SellKoro Assistant"}</p>
                  <p className="assistant-message-text">{message.text}</p>
                </div>
                {message.products?.length ? (
                  <div className="assistant-products">
                    {message.products.map((product) => <ProductCard key={product.id || product._id || product.title} product={product} label="Recommended" />)}
                  </div>
                ) : null}
              </div>
            ))}
            {loading ? (
              <div className="assistant-message is-assistant">
                <div className="assistant-message-bubble assistant-loading">
                  <LoaderCircle aria-hidden="true" className="auth-spinner" size={16} />
                  <span>Finding the best matching listings…</span>
                </div>
              </div>
            ) : null}
          </div>

          {error ? (
            <div className="assistant-error-row">
              <ErrorState title="Assistant unavailable" message={error} />
              {retryText ? <Button type="button" variant="outline" onClick={() => void send(retryText)} disabled={loading}>Try again</Button> : null}
            </div>
          ) : null}

          <form className="assistant-compose" onSubmit={(event) => { event.preventDefault(); void send(); }}>
            <label className="sr-only" htmlFor="assistant-message">Message the shopping assistant</label>
            <textarea
              id="assistant-message"
              className="assistant-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={isAuthenticated ? "Describe what you're looking for…" : "Sign in to start chatting"}
              rows={2}
              maxLength={2000}
              disabled={loading || !isAuthenticated || isPending}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); if (canSend) void send(); }
              }}
            />
            <div className="assistant-compose-actions">
              <span className="assistant-compose-hint">Enter to send, Shift+Enter for a new line.</span>
              <button type="submit" className="btn-market-primary assistant-send" disabled={!canSend || !isAuthenticated || isPending}>
                {loading ? <LoaderCircle aria-hidden="true" className="auth-spinner" size={16} /> : <Send aria-hidden="true" size={16} />}
                <span>Send</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}