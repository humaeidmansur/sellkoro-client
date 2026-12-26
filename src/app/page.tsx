"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Compass,
  Handshake,
  Heart,
  Leaf,
  LockKeyhole,
  PackageCheck,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  UserRoundCheck,
} from "lucide-react";
import { CategorySection } from "@/components/home/category-section";
import { ProductSection } from "@/components/home/product-sections";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { SellCtaLink } from "@/components/layout/sell-cta-link";
import { Container } from "@/components/ui/container";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";

function localeForLanguage(language: "en" | "bn" | "de") {
  switch (language) {
    case "bn":
      return "bn-BD";
    case "de":
      return "de-DE";
    default:
      return "en-GB";
  }
}

export default function HomePage() {
  const { t, language } = useI18n();
  const [heroDate, setHeroDate] = useState("");
  const [dateTick, setDateTick] = useState(0);

  useEffect(() => {
    const sync = () => setDateTick((value) => value + 1);
    sync();
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
    const timeout = window.setTimeout(sync, nextMidnight + 250);
    const interval = window.setInterval(sync, 60_000);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const formatter = new Intl.DateTimeFormat(localeForLanguage(language), {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- format local browser date after mount/language change to keep SSR/initial render hydration-safe
    setHeroDate(formatter.format(new Date()));
  }, [language, dateTick]);

  const buyerSteps = [
    {
      icon: Compass,
      title: t("home.buyerStep1Title"),
      description: t("home.buyerStep1Description"),
    },
    {
      icon: Handshake,
      title: t("home.buyerStep2Title"),
      description: t("home.buyerStep2Description"),
    },
    {
      icon: PackageCheck,
      title: t("home.buyerStep3Title"),
      description: t("home.buyerStep3Description"),
    },
  ];

  const sellerSteps = [
    {
      number: "01",
      title: t("home.sellerStep1Title"),
      description: t("home.sellerStep1Description"),
    },
    {
      number: "02",
      title: t("home.sellerStep2Title"),
      description: t("home.sellerStep2Description"),
    },
    {
      number: "03",
      title: t("home.sellerStep3Title"),
      description: t("home.sellerStep3Description"),
    },
  ];

  const benefits = [
    {
      icon: Heart,
      title: t("home.benefit1Title"),
      description: t("home.benefit1Description"),
    },
    {
      icon: Tag,
      title: t("home.benefit2Title"),
      description: t("home.benefit2Description"),
    },
    {
      icon: LockKeyhole,
      title: t("home.benefit3Title"),
      description: t("home.benefit3Description"),
    },
    {
      icon: UserRoundCheck,
      title: t("home.benefit4Title"),
      description: t("home.benefit4Description"),
    },
    {
      icon: Search,
      title: t("home.benefit5Title"),
      description: t("home.benefit5Description"),
    },
  ];

  return (
    <>
      <Header />
      <main id="top">
        <section aria-labelledby="hero-title" className="hero-section">
          <Container className="hero-grid">
            <div className="hero-copy">
              <div className="hero-kicker"><span className="inline-block min-w-[7.5ch] tabular-nums">{heroDate || "\u00A0"}</span></div>
              <h1 id="hero-title">{t("home.titleGoodFinds")}<br />{t("home.titleGoodPeople")}<br /><span>{t("home.titleRightNearby")}</span></h1>
              <p className="hero-description">
                {t("home.description")}
              </p>
              <div className="hero-actions">
                <Link className="primary-cta" href="/products">{t("home.exploreProducts")}</Link>
                <SellCtaLink className="secondary-cta">{t("home.startSelling")}</SellCtaLink>
              </div>
              <div className="hero-note">{t("home.note")}</div>
            </div>
            <div className="hero-visual" aria-label="SellKoro marketplace welcome illustration">
              <div aria-hidden="true" className="hero-visual-glow" />
              {/* <div aria-hidden="true" className="hero-visual-ring" /> */}
              {/* <div aria-hidden="true" className="hero-visual-inner-ring" /> */}
              {/* <div aria-hidden="true" className="hero-visual-backdrop">
                <span className="hero-visual-highlight" />
              </div> */}

              <svg aria-hidden="true" className="hero-visual-platform" viewBox="0 0 100 100" fill="none">
                <defs>
                  <linearGradient id="heroPlatformGold" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="rgba(212,175,55,0)" />
                    <stop offset="22%" stopColor="rgba(232,201,106,.62)" />
                    <stop offset="50%" stopColor="rgba(255,235,174,.92)" />
                    <stop offset="78%" stopColor="rgba(232,201,106,.62)" />
                    <stop offset="100%" stopColor="rgba(212,175,55,0)" />
                  </linearGradient>
                </defs>
                <ellipse cx="50" cy="82" rx="38" ry="7.5" stroke="url(#heroPlatformGold)" strokeWidth="1.15" />
                <ellipse cx="50" cy="82" rx="32" ry="5.2" stroke="rgba(232,201,106,.2)" strokeWidth=".5" />
              </svg>

              <div className="hero-visual-image">
                <Image
                  alt={t("hero.alt")}
                  className="hero-person-image"
                  height={1173}
                  priority
                  sizes="(max-width: 700px) 90vw, (max-width: 1024px) 58vw, 690px"
                  src="/hero-person-basket.png"
                  width={1341}
                />
              </div>

              <svg aria-hidden="true" className="hero-visual-front-arc" viewBox="0 0 100 100" fill="none">
                <path d="M 17 80 C 31 91, 69 91, 83 80" stroke="rgba(246,220,157,.58)" strokeWidth=".8" strokeLinecap="round" />
              </svg>
            </div>
          </Container>
        </section>

        <CategorySection />
        <ProductSection featured />
        <ProductSection />

        <section aria-labelledby="how-title" className="market-section how-section" id="how-it-works">
          <Container>
            <div className="how-intro">
              <div>
                <p className="eyebrow">{t("home.howEyebrow")}</p>
                <h2 className="section-title" id="how-title">{t("home.howTitle")}</h2>
                <p className="section-description">{t("home.howDescription")}</p>
              </div>
              <div aria-hidden="true" className="how-stamp"><Sparkles size={26} /><span>{t("home.howStampLine1")}<br />{t("home.howStampLine2")}</span></div>
            </div>
            <div className="steps-grid buyer-steps">
              {buyerSteps.map(({ icon: Icon, title, description }, index) => (
                <article className="step-card" key={title}>
                  <span className="step-number">0{index + 1}</span>
                  <div className="step-icon"><Icon aria-hidden="true" size={22} /></div>
                  <h3>{title}</h3><p>{description}</p>
                </article>
              ))}
            </div>
            <div className="seller-journey">
              <div className="seller-journey-heading">
                <span className="seller-journey-icon"><ShoppingBag aria-hidden="true" size={19} /></span>
                <div><p className="eyebrow">{t("home.sellerJourneyEyebrow")}</p><h3>{t("home.sellerJourneyTitle")}</h3></div>
                <SellCtaLink>{t("home.closingBecomeSeller")} <ArrowRight aria-hidden="true" size={15} /></SellCtaLink>
              </div>
              <ol className="seller-steps">
                {sellerSteps.map((step) => <li key={step.number}><span>{step.number}</span><div><h4>{step.title}</h4><p>{step.description}</p></div></li>)}
              </ol>
            </div>
          </Container>
        </section>

        <section aria-labelledby="benefits-title" className="market-section benefits-section" id="our-values">
          <Container>
            <div className="benefits-heading">
              <div><p className="eyebrow">{t("home.benefitsEyebrow")}</p><h2 className="section-title" id="benefits-title">{t("home.benefitsTitle")}</h2><p className="section-description">{t("home.benefitsDescription")}</p></div>
              <div aria-hidden="true" className="values-sparkle"><Leaf size={27} /></div>
            </div>
            <div className="benefits-grid">
              {benefits.map(({ icon: Icon, title, description }, index) => (
                <article className="benefit-card" key={title}>
                  <span className="benefit-index">0{index + 1}</span>
                  <span className="benefit-icon"><Icon aria-hidden="true" size={20} /></span>
                  <h3>{title}</h3><p>{description}</p>
                </article>
              ))}
            </div>
          </Container>
        </section>

        <section aria-labelledby="cta-title" className="closing-section">
          <Container className="closing-card">
            <div aria-hidden="true" className="closing-mark"><BadgeCheck size={23} /></div>
            <p className="eyebrow">{t("home.closingEyebrow")}</p>
            <h2 id="cta-title">{t("home.closingTitle")}</h2>
            <p>{t("home.closingDescription")}</p>
            <div className="closing-actions">
              <Link className="closing-primary" href="/products">{t("home.closingExplore")} <ArrowRight aria-hidden="true" size={16} /></Link>
              <SellCtaLink className="closing-link">{t("home.closingBecomeSeller")} <ArrowUpRight aria-hidden="true" size={15} /></SellCtaLink>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
    </>
  );
}

