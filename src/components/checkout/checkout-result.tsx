"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

export function CheckoutResult({ orderId, cancelled }: { orderId: string; cancelled: boolean }) {
  const [order, setOrder] = useState<Order>();
  const [error, setError] = useState("");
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
        const payload = await response.json().catch(() => undefined) as { data?: Order; message?: string } | undefined;
        if (!response.ok || !payload?.data) throw new Error(payload?.message || "Could not retrieve this order.");
        if (active) setOrder(payload.data);
      })
      .catch((caught: unknown) => { if (active) setError(caught instanceof Error ? caught.message : "Could not retrieve this order."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [orderId]);
  const paid = order?.paymentStatus === "paid";
  return <><Header /><main className="checkout-result-page"><section className="checkout-result-card"><p className="eyebrow">{cancelled ? "Checkout cancelled" : "Payment update"}</p><h1>{cancelled ? "You left checkout" : paid ? "Payment confirmed" : "Payment is being verified"}</h1><p>{cancelled ? "No payment was confirmed from this checkout. Your order and inventory state are shown below when available." : paid ? "SellKoro has received confirmation from the payment provider." : "Your return from Stripe is not proof of payment. The order status below is authoritative and may take a moment to update."}</p>{loading ? <p role="status">Checking order status…</p> : error ? <p className="dashboard-inline-error" role="alert">{error}</p> : order ? <div className="checkout-result-order"><strong>{order.listingSnapshot?.title || "Marketplace order"}</strong><span>Order {orderId.slice(-8).toUpperCase()}</span><div><span>Order status</span><b>{order.status || "Unknown"}</b></div><div><span>Payment status</span><b>{order.paymentStatus || "Unknown"}</b></div></div> : null}<div className="dashboard-action-group"><Link className="dashboard-button" href="/dashboard/orders">View my orders</Link>{order ? <Link className="dashboard-button dashboard-button-subtle" href={`/dashboard/orders/${encodeURIComponent(orderId)}`}>Order details</Link> : <Link className="dashboard-button dashboard-button-subtle" href="/products">Return to products</Link>}</div></section></main><Footer /></>;
}
