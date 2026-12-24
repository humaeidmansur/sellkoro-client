"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LoaderCircle, ShieldCheck } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { authenticatedFetch } from "@/lib/auth-token";

type Order = {
  id?: string;
  status?: string;
  paymentStatus?: string;
  totalPrice?: number;
  currency?: string;
  listingSnapshot?: { title?: string; image?: string };
};

export function CheckoutResult({
  orderId,
  cancelled,
}: {
  orderId: string;
  cancelled: boolean;
}) {
  const [order, setOrder] = useState<Order>();
  const [error, setError] = useState("");
  const [retrying, setRetrying] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!/^[\da-f]{24}$/i.test(orderId)) {
      void Promise.resolve().then(() => {
        if (active) {
          setError("A valid order reference was not provided.");
          setLoading(false);
        }
      });
      return;
    }
    void authenticatedFetch(`/orders/${encodeURIComponent(orderId)}`)
      .then(async (response) => {
        const payload = await response.json().catch(() => undefined) as
          | { data?: Order; message?: string }
          | undefined;
        if (!response.ok || !payload?.data) {
          throw new Error(payload?.message || "Could not retrieve this order.");
        }
        if (active) setOrder(payload.data);
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Could not retrieve this order."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  const paid = order?.paymentStatus === "paid";
  const failed = order?.paymentStatus === "failed";
  const eligibleForRetry =
    !paid && (order?.status === "pending" || order?.status === "confirmed");

  async function retryPayment() {
    setError("");
    setRetrying(true);
    try {
      const response = await authenticatedFetch(
        "/payments/create-checkout-session",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId }),
        }
      );
      const payload = await response.json().catch(() => undefined) as
        | { data?: { checkoutUrl?: string }; message?: string }
        | undefined;
      if (!response.ok || !payload?.data?.checkoutUrl) {
        throw new Error(
          payload?.message || "Could not start a new Stripe Checkout session."
        );
      }
      window.location.assign(payload.data.checkoutUrl);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not start a new Stripe Checkout session."
      );
      setRetrying(false);
    }
  }

  const heading = cancelled
    ? failed
      ? "Checkout did not complete"
      : "You left checkout"
    : paid
      ? "Payment confirmed"
      : failed
        ? "Payment was not completed"
        : "Payment is being verified";

  const description = cancelled
    ? failed
      ? "No payment was confirmed. Your order and inventory state are shown below; you may retry payment or cancel the unpaid order."
      : "No payment was confirmed from this checkout. Your order and inventory state are shown below when available."
    : paid
      ? "SellKoro has received confirmation from the payment provider. The order status below is authoritative."
      : failed
        ? "The payment provider reported a failed or expired checkout. No payment was recorded."
        : "Your return from Stripe is not proof of payment. The order status below is authoritative and may take a moment to update.";

  return (
    <>
      <Header />
      <main className="min-h-[70svh] bg-ivory px-5 py-12 sm:px-8 lg:py-20">
        <section className="mx-auto grid w-full max-w-[680px] gap-6 rounded-[1.5rem] border border-border-soft bg-cream p-6 shadow-[var(--sk-shadow-soft)] sm:p-10">
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[0.85rem] border border-emerald/25 bg-ivory text-emerald">
              <ShieldCheck aria-hidden="true" size={21} />
            </span>
            <div>
              <p className="m-0 text-[0.64rem] font-extrabold tracking-[0.14em] text-emerald uppercase">
                {cancelled ? "Checkout cancelled" : "Payment update"}
              </p>
              <h1 className="mt-1.5 mb-0 text-[clamp(1.6rem,3vw,2.15rem)] font-black tracking-[-0.05em] text-charcoal">
                {heading}
              </h1>
            </div>
          </div>
          <p className="m-0 text-[0.82rem] leading-[1.7] text-muted">
            {description}
          </p>
          {loading ? (
            <p
              className="m-0 inline-flex items-center gap-2 text-[0.78rem] font-bold text-muted"
              role="status"
            >
              <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
              Checking order status…
            </p>
          ) : error ? (
            <p
              className="m-0 rounded-[0.75rem] border border-error/40 bg-error/10 px-3.5 py-3 text-[0.74rem] font-bold text-error"
              role="alert"
            >
              {error}
            </p>
          ) : order ? (
            <div className="grid gap-3 rounded-[0.9rem] border border-border-soft bg-ivory p-4 text-[0.78rem]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <strong className="text-charcoal">
                  {order.listingSnapshot?.title || "Marketplace order"}
                </strong>
                <span className="font-mono text-[0.68rem] text-muted">
                  Order {orderId.slice(-8).toUpperCase()}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-border-soft pt-3">
                <div className="grid gap-1">
                  <span className="text-[0.66rem] text-muted">Order status</span>
                  <b className="text-charcoal">{order.status || "Unknown"}</b>
                </div>
                <div className="grid gap-1">
                  <span className="text-[0.66rem] text-muted">Payment status</span>
                  <b className={paid ? "text-emerald" : failed ? "text-error" : "text-charcoal"}>
                    {order.paymentStatus || "Unknown"}
                  </b>
                </div>
              </div>
            </div>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              className="inline-flex min-h-[44px] items-center justify-center rounded-[0.85rem] border border-emerald bg-[linear-gradient(135deg,#0c5947,#073b31)] px-5 text-[0.75rem] font-extrabold text-cream transition hover:-translate-y-px disabled:opacity-65"
              href="/dashboard/orders"
            >
              View my orders
            </Link>
            {eligibleForRetry ? (
              <button
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[0.85rem] border border-emerald/40 bg-ivory px-5 text-[0.75rem] font-extrabold text-forest transition hover:border-emerald disabled:cursor-wait disabled:opacity-65"
                disabled={retrying}
                onClick={() => void retryPayment()}
                type="button"
              >
                {retrying ? (
                  <LoaderCircle aria-hidden="true" className="animate-spin" size={15} />
                ) : null}
                {retrying ? "Opening Stripe..." : "Try payment again"}
              </button>
            ) : null}
            <Link
              className="inline-flex min-h-[44px] items-center justify-center rounded-[0.85rem] border border-border-soft px-5 text-[0.75rem] font-extrabold text-charcoal transition hover:border-emerald/40"
              href={
                order
                  ? `/dashboard/orders/${encodeURIComponent(orderId)}`
                  : "/products"
              }
            >
              {order ? "Order details" : "Return to products"}
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
