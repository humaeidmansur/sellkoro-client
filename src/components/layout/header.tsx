import Link from "next/link";
import { ArrowUpRight, Search, ShoppingBag } from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { Container } from "@/components/ui/container";

const navigation = [
  { label: "Home", href: "/", active: true },
  { label: "Browse Products", href: "/browse" },
  { label: "Categories", href: "/#categories" },
  { label: "How It Works", href: "/#how-it-works" },
];

export function Header() {
  return (
    <header className="market-header">
      <Container className="market-header-inner">
        <Link aria-label="SellKoro home" className="market-brand" href="/">
          <BrandMark />
        </Link>

        <nav aria-label="Main navigation" className="market-nav">
          {navigation.map((item) => (
            <Link
              aria-current={item.active ? "page" : undefined}
              className={`market-nav-link${item.active ? " is-active" : ""}`}
              href={item.href}
              key={item.label}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <form action="/browse" className="header-search" role="search">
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

        <div className="header-account-links">
          <Link className="header-login" href="/login">
            Log in
          </Link>
          <Link className="header-register" href="/register">
            Register
          </Link>
        </div>

        <Link className="header-sell-cta" href="/sell">
          <ShoppingBag aria-hidden="true" size={16} />
          <span>Sell an Item</span>
          <ArrowUpRight aria-hidden="true" size={14} />
        </Link>

        <MobileNavigation />
      </Container>
    </header>
  );
}
