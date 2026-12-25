import Link from "next/link";
import {
  ArrowUpRight,
  Camera,
  Heart,
  ShoppingBag,
  UsersRound,
} from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { Container } from "@/components/ui/container";

const linkGroups = [
  {
    title: "Marketplace",
    links: [
        { label: "Browse products", href: "/products" },
      { label: "Categories", href: "/#categories" },
      { label: "How it works", href: "/#how-it-works" },
    ],
  },
  {
    title: "Your SellKoro",
    links: [
      { label: "Create an account", href: "/register" },
      { label: "Log in", href: "/login" },
      { label: "Become a seller", href: "/register" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="market-footer">
      <Container>
        <div className="footer-main">
          <div className="footer-brand-column">
            <Link aria-label="SellKoro home" href="/">
              <BrandMark compact />
            </Link>
            <p>
              Discover, buy and sell pre-owned products in your community.
              Good things deserve another go.
            </p>
            <span className="footer-community-note">
              <UsersRound aria-hidden="true" size={16} />
              Made for good finds and good neighbors
            </span>
          </div>

          {linkGroups.map((group) => (
            <nav aria-label={group.title} className="footer-link-group" key={group.title}>
              <h2>{group.title}</h2>
              {group.links.map((link) => (
                <Link href={link.href} key={link.label}>
                  {link.label}
                  <ArrowUpRight aria-hidden="true" size={13} />
                </Link>
              ))}
            </nav>
          ))}

          <div className="footer-contact">
            <h2>Stay in the loop</h2>
            <p>Community updates and contact options are coming soon.</p>
            <span className="footer-social-note">
              <Camera aria-hidden="true" size={15} />
              Social media links are coming soon.
            </span>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} SellKoro</span>
          <span className="footer-made-with">
            A little more local, with <Heart aria-label="care" size={13} />.
          </span>
          <span className="footer-bag-mark">
            <ShoppingBag aria-hidden="true" size={16} />
          </span>
        </div>
      </Container>
    </footer>
  );
}
