"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CircleAlert, LoaderCircle, ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/i18n/LanguageProvider";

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
  const { t } = useI18n();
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
        <p>{t("gate.checkingSession")}</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main aria-live="polite" className="auth-gate">
        {error ? <CircleAlert aria-hidden="true" size={24} /> : <LoaderCircle aria-hidden="true" className="auth-spinner" size={27} />}
        <p>{error ? t("gate.sessionCheckError") : t("gate.takingToSignIn")}</p>
        <Link href="/login">{t("gate.goToLogin")}</Link>
      </main>
    );
  }

  const roleAllowed = !allowedRoles || roles.some((role) => allowedRoles.includes(role));
  const sellerAllowed = !requireApprovedSeller || sellerStatus === "approved";

  if (!roleAllowed || !sellerAllowed) {
    return (
      <main className="auth-gate auth-gate-denied">
        <ShieldCheck aria-hidden="true" size={27} />
        <h1>{t("gate.accessUnavailable")}</h1>
        <p>
          {requireApprovedSeller
            ? t("gate.sellerRequiresApproval")
            : t("gate.noPermission")}
        </p>
        <Link href="/account">{t("gate.returnToAccount")}</Link>
      </main>
    );
  }

  return <>{children}</>;
}
