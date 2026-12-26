"use client";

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
import { useI18n } from "@/i18n/LanguageProvider";

export function Footer() {
  const { t } = useI18n();
  const linkGroups = [
    {
      title: t("footer.marketplace"),
      links: [
        { label: t("footer.browseProducts"), href: "/products" },
        { label: t("footer.categories"), href: "/#categories" },
        { label: t("footer.howItWorks"), href: "/#how-it-works" },
      ],
    },
    {
      title: t("footer.yourSellKoro"),
      links: [
        { label: t("footer.createAccount"), href: "/register" },
        { label: t("footer.logIn"), href: "/login" },
        { label: t("footer.becomeSeller"), href: "/register" },
      ],
    },
  ];

  return (
    <footer className="market-footer">
      <Container>
        <div className="footer-main">
          <div className="footer-brand-column">
            <Link aria-label={t("nav.brandHome")} href="/">
              <BrandMark compact />
            </Link>
            <p>
              {t("footer.brandTagline")} {t("footer.brandNote")}
            </p>
            <span className="footer-community-note">
              <UsersRound aria-hidden="true" size={16} />
              {t("footer.communityNote")}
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
            <h2>{t("footer.stayInLoop")}</h2>
            <p>{t("footer.updates")}</p>
            <span className="footer-social-note">
              <Camera aria-hidden="true" size={15} />
              {t("footer.socialNote")}
            </span>
          </div>
        </div>
        <div className="footer-bottom">
          <span>{t("footer.copyright").replace("{year}", String(new Date().getFullYear()))}</span>
          <span className="footer-made-with">
            {t("footer.bottomNote")}
            <Heart aria-label="care" size={13} />
          </span>
          <span className="footer-bag-mark">
            <ShoppingBag aria-hidden="true" size={16} />
          </span>
        </div>
      </Container>
    </footer>
  );
}
