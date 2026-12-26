"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LoaderCircle, LogOut, Search, ShoppingBag } from "lucide-react";
import { ProfileAvatar } from "@/components/account/profile-avatar";
import { BrandMark } from "@/components/layout/brand-mark";
import { LanguageSelector } from "@/components/layout/language-selector";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Container } from "@/components/ui/container";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/i18n/LanguageProvider";
import { getSellDestination } from "@/lib/sell-navigation";

export function Header() {
  const { t } = useI18n();
  const { user, roles, sellerStatus, isAuthenticated, isPending, signOut } = useAuth();
  const pathname = usePathname();
  const sellDestination = getSellDestination({ isAuthenticated, roles, sellerStatus });

  const navigation = [
    { label: t("nav.home"), href: "/" },
    { label: t("nav.browseProducts"), href: "/products" },
    { label: t("nav.categories"), href: "/#categories" },
    { label: t("nav.assistant"), href: "/assistant" },
  ];

  return (
    <header className="market-header">
      <Container className="market-header-inner">
        <Link aria-label={t("nav.brandHome")} className="market-brand" href="/">
          <BrandMark />
        </Link>

        <nav aria-label={t("nav.mainNavigation")} className="market-nav">
          {navigation.map((item) => (
            <Link
              aria-current={(item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)) ? 'page' : undefined}
              className={`market-nav-link${(item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)) ? ' is-active' : ''}`}
              href={item.href}
              key={item.label}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <form action="/products" className="header-search" role="search">
          <Search aria-hidden="true" size={17} />
          <label className="sr-only" htmlFor="header-search">
            {t("nav.searchLabel")}
          </label>
          <input
            autoComplete="off"
            id="header-search"
            name="search"
            placeholder={t("nav.searchPlaceholder")}
            type="search"
          />
        </form>

        {isPending ? (
          <span aria-label={t("nav.accountChecking")} className="header-account-loading"><LoaderCircle aria-hidden="true" size={16} /></span>
        ) : isAuthenticated ? (
          <div className="header-account-links">
          <Link aria-label={t("nav.myAccount")} className="header-login header-account-name" href="/account">
              <ProfileAvatar email={user?.email} image={user?.image} name={user?.name} />
              {user?.name || t("nav.myAccount")}
            </Link>
            <button className="header-register header-logout" onClick={() => void signOut()} type="button">
              <LogOut aria-hidden="true" size={14} /> {t("nav.logout")}
            </button>
          </div>
        ) : (
          <div className="header-account-links">
            <Link className="header-login" href="/login">{t("nav.login")}</Link>
            <Link className="header-register" href="/register">{t("nav.register")}</Link>
          </div>
        )}
        <ThemeToggle />

        <Link className="header-sell-cta" href={sellDestination}>
          <ShoppingBag aria-hidden="true" size={16} />
          <span>{t("nav.sell")}</span>
          <ArrowUpRight aria-hidden="true" size={14} />
        </Link>
        <div className="header-language-desktop">
          <LanguageSelector />
        </div>

        <MobileNavigation />
      </Container>
    </header>
  );
}
