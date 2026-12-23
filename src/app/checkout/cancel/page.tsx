import { CheckoutResult } from "@/components/checkout/checkout-result";

export default async function CheckoutCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string | string[] }>;
}) {
  const params = await searchParams;
  const orderId = typeof params.orderId === "string" ? params.orderId : "";
  return <CheckoutResult cancelled orderId={orderId} />;
}
