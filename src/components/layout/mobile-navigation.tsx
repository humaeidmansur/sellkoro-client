"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut, Menu, UserRound, X } from "lucide-react";
import { ProfileAvatar } from "@/components/account/profile-avatar";
import { LanguageSelector } from "@/components/layout/language-selector";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/i18n/LanguageProvider";
import { getSellDestination } from "@/lib/sell-navigation";

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const { user, roles, sellerStatus, isAuthenticated, isPending, signOut } = useAuth();
  const sellDestination = getSellDestination({ isAuthenticated, roles, sellerStatus });

  const links = [
    { label: t("nav.home"), href: "/" },
    { label: t("nav.browseProducts"), href: "/products" },
    { label: t("nav.categories"), href: "/#categories" },
    { label: t("nav.assistant"), href: "/assistant" },
  ];

  return (
    <div className="mobile-navigation">
      <ThemeToggle compact />
      {!isPending && isAuthenticated ? (
        <Link aria-label={t("nav.myAccount")} className="mobile-account-trigger" href="/account" onClick={() => setOpen(false)}>
          <ProfileAvatar email={user?.email} image={user?.image} name={user?.name} />
        </Link>
      ) : !isPending ? (
        <Link aria-label={t("nav.login")} className="mobile-account-trigger mobile-account-trigger--guest" href="/login" onClick={() => setOpen(false)}>
          <UserRound aria-hidden="true" size={18} />
        </Link>
      ) : null}
      <button
        aria-controls="mobile-menu"
        aria-expanded={open}
        aria-label={open ? t("nav.closeMenu") : t("nav.openMenu")}
        className="mobile-menu-trigger"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        {open ? <X aria-hidden="true" size={21} /> : <Menu aria-hidden="true" size={21} />}
      </button>
      {open ? (
        <nav aria-label={t("nav.mainNavigation")} className="mobile-menu" id="mobile-menu">
          <div className="mobile-menu-language">
            <LanguageSelector />
          </div>
          {links.map((link) => (
            <Link href={link.href} key={link.label} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
          {!isPending && isAuthenticated ? (
            <div className="mobile-menu-actions mobile-menu-signed-in">
              <Link className="mobile-account-link" href="/account" onClick={() => setOpen(false)}>
                <ProfileAvatar email={user?.email} image={user?.image} name={user?.name} />
                {user?.name || t("nav.myAccount")}
              </Link>
              <Link className="mobile-menu-sell" href={sellDestination} onClick={() => setOpen(false)}>{t("nav.sell")}</Link>
              <button
                onClick={async () => {
                  await signOut();
                  setOpen(false);
                }}
                type="button"
              >
                <LogOut aria-hidden="true" size={15} /> {t("nav.logout")}
              </button>
            </div>
          ) : !isPending ? (
            <div className="mobile-menu-actions">
              <Link href="/login" onClick={() => setOpen(false)}>{t("nav.login")}</Link>
              <Link href="/register" onClick={() => setOpen(false)}>{t("nav.createAccount")}</Link>
              <Link className="mobile-menu-sell" href={sellDestination} onClick={() => setOpen(false)}>{t("nav.sell")}</Link>
            </div>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
