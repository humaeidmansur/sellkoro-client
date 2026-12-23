import Link from "next/link";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-ivory py-20">
      <Container className="flex min-h-[65vh] flex-col items-center justify-center text-center">
        <div className="mb-6 grid size-16 place-items-center rounded-2xl bg-forest text-gold">
          <ShoppingBag aria-hidden="true" size={30} />
        </div>
        <p className="eyebrow">404 · Page not found</p>
        <h1 className="mt-3 max-w-xl text-balance text-4xl font-extrabold tracking-[-0.05em] text-charcoal sm:text-5xl">
          This page hasn&apos;t found a new home yet.
        </h1>
        <p className="mt-4 max-w-md text-base leading-7 text-muted">
          Let&apos;s get you back to the SellKoro community.
        </p>
        <Link className="btn ui-button ui-button-primary mt-8" href="/">
          <ArrowLeft aria-hidden="true" size={17} />
          Back home
        </Link>
      </Container>
    </main>
  );
}
