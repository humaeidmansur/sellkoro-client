"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CircleAlert, LoaderCircle, ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: readonly string[];
  requireApprovedSeller?: boolean;
}

export function ProtectedRoute({
  children,
  allowedRoles,
  requireApprovedSeller = false,
}: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { roles, isAuthenticated, isPending, sellerStatus, error } = useAuth();

  useEffect(() => {
    if (!isPending && !isAuthenticated) {
      const returnTo =
        typeof window === "undefined"
          ? pathname
          : `${pathname}${window.location.search}`;
      router.replace(`/login?returnTo=${encodeURIComponent(returnTo)}`);
    }
  }, [isAuthenticated, isPending, pathname, router]);

  if (isPending) {
    return (
      <main aria-live="polite" className="auth-gate">
        <LoaderCircle aria-hidden="true" className="auth-spinner" size={27} />
        <p>Checking your SellKoro session…</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main aria-live="polite" className="auth-gate">
        {error ? <CircleAlert aria-hidden="true" size={24} /> : <LoaderCircle aria-hidden="true" className="auth-spinner" size={27} />}
        <p>{error ? "Your session could not be checked. Please sign in again." : "Taking you to sign in…"}</p>
        <Link href="/login">Go to login</Link>
      </main>
    );
  }

  const roleAllowed = !allowedRoles || roles.some((role) => allowedRoles.includes(role));
  const sellerAllowed = !requireApprovedSeller || sellerStatus === "approved";

  if (!roleAllowed || !sellerAllowed) {
    return (
      <main className="auth-gate auth-gate-denied">
        <ShieldCheck aria-hidden="true" size={27} />
        <h1>Access not available</h1>
        <p>
          {requireApprovedSeller
            ? "Seller features are available after your seller application is approved."
            : "Your account does not have permission to view this area."}
        </p>
        <Link href="/account">Return to your account</Link>
      </main>
    );
  }

  return <>{children}</>;
}
