"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LoaderCircle, LogOut, Search, ShoppingBag } from "lucide-react";
import { ProfileAvatar } from "@/components/account/profile-avatar";
import { BrandMark } from "@/components/layout/brand-mark";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Container } from "@/components/ui/container";
import { useAuth } from "@/hooks/use-auth";
import { getSellDestination } from "@/lib/sell-navigation";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Browse Products", href: "/products" },
  { label: "Categories", href: "/#categories" },
  { label: "AI Assistant", href: "/assistant" },
];

export function Header() {
  const { user, roles, sellerStatus, isAuthenticated, isPending, signOut } = useAuth();
  const pathname = usePathname();
  const sellDestination = getSellDestination({ isAuthenticated, roles, sellerStatus });

  return (
    <header className="market-header">
      <Container className="market-header-inner">
        <Link aria-label="SellKoro home" className="market-brand" href="/">
          <BrandMark />
        </Link>

        <nav aria-label="Main navigation" className="market-nav">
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
            Search products
          </label>
          <input
            autoComplete="off"
            id="header-search"
            name="search"
            placeholder="Search products..."
            type="search"
          />
        </form>

        {isPending ? (
          <span aria-label="Checking account" className="header-account-loading"><LoaderCircle aria-hidden="true" size={16} /></span>
        ) : isAuthenticated ? (
          <div className="header-account-links">
          <Link aria-label="Your account" className="header-login header-account-name" href="/account">
              <ProfileAvatar email={user?.email} image={user?.image} name={user?.name} />
              {user?.name || "My account"}
            </Link>
            <button className="header-register header-logout" onClick={() => void signOut()} type="button">
              <LogOut aria-hidden="true" size={14} /> Log out
            </button>
          </div>
        ) : (
          <div className="header-account-links">
            <Link className="header-login" href="/login">Log in</Link>
            <Link className="header-register" href="/register">Register</Link>
          </div>
        )}
        <ThemeToggle />

        <Link className="header-sell-cta" href={sellDestination}>
          <ShoppingBag aria-hidden="true" size={16} />
          <span>Sell an Item</span>
          <ArrowUpRight aria-hidden="true" size={14} />
        </Link>

        <MobileNavigation />
      </Container>
    </header>
  );
}
