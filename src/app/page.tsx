import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  HeartHandshake,
  Leaf,
  LockKeyhole,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { siteNavigation } from "@/constants/site";

const values = [
  {
    icon: BadgeCheck,
    title: "People you can trust",
    copy: "A community shaped around thoughtful, accountable exchanges.",
  },
  {
    icon: LockKeyhole,
    title: "A safer way to shop",
    copy: "Clear steps from finding something to completing a purchase.",
  },
  {
    icon: Leaf,
    title: "Good things, again",
    copy: "Give useful pre-loved pieces a chance to find their next home.",
  },
];

function CommunityArtwork() {
  return (
    <div className="community-art" aria-hidden="true">
      <div className="art-orbit art-orbit-one" />
      <div className="art-orbit art-orbit-two" />
      <div className="art-sun" />
      <div className="art-chip art-chip-headphones">
        <span className="art-chip-icon">♫</span>
      </div>
      <div className="art-chip art-chip-camera">
        <span className="art-camera">
          <span />
        </span>
      </div>
      <div className="art-chip art-chip-chair">
        <span className="art-chair">
          <span />
          <i />
        </span>
      </div>
      <svg
        className="handoff-illustration"
        viewBox="0 0 640 520"
        role="img"
        aria-label="Illustration of two neighbors passing a parcel to one another"
      >
        <defs>
          <linearGradient id="parcel" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#f4d888" />
            <stop offset="1" stopColor="#d7a949" />
          </linearGradient>
          <linearGradient id="jacket" x1="0" x2="1">
            <stop offset="0" stopColor="#0d5142" />
            <stop offset="1" stopColor="#082f28" />
          </linearGradient>
        </defs>
        <ellipse cx="327" cy="468" rx="240" ry="25" fill="#062c25" opacity=".18" />
        <path d="M92 180c-5-46 28-83 70-83 44 0 70 35 65 84l-8 47H99z" fill="#252c28" />
        <path d="M103 166c6-40 29-59 60-59 30 0 50 22 53 57-21 17-44 25-71 22-16-2-29-8-42-20" fill="#e1a97b" />
        <path d="M105 159c15-46 77-59 111-25-10-37-37-57-70-53-37 4-61 36-52 78z" fill="#292d2a" />
        <path d="M79 288c11-45 44-68 81-68 38 0 70 24 83 68l24 177H54z" fill="url(#jacket)" />
        <path d="m148 225 33 0 21 107-38 27-32-30z" fill="#f3e8d1" />
        <path d="m105 286 96 8 96 83-23 27-118-60-71 29z" fill="#0c463a" />
        <path d="M198 315c21-15 41-17 62-4l47 37-18 25-64-23-33 0z" fill="#e5b68f" />
        <path d="M431 178c-5-45 27-81 67-81 40 0 67 34 63 79l-9 49h-112z" fill="#5a4538" />
        <path d="M443 165c6-39 28-58 57-58 28 0 48 22 51 55-20 17-42 24-67 22-15-1-28-7-41-19" fill="#edc19d" />
        <path d="M446 157c12-41 66-56 101-26-8-35-33-56-65-54-35 3-57 34-51 72z" fill="#49382f" />
        <path d="M416 287c12-44 41-66 77-66 37 0 67 23 79 66l20 169H395z" fill="#e8e1d3" />
        <path d="m468 225 30 0 19 107-34 25-31-31z" fill="#c6d1bc" />
        <path d="m431 291 87 7-100 70 17 28 132-60 44 17-4-78z" fill="#eee7d9" />
        <path d="M429 350c-18-14-36-14-55-1l-46 34 17 23 62-19 31 1z" fill="#edc19d" />
        <path d="m272 287 123-8 67 76-25 91-156-8-39-85z" fill="url(#parcel)" />
        <path d="m272 287 60 43 130-51-67-40z" fill="#f7e1a8" />
        <path d="m332 330 0 108m-60-151 60 43 130-51" fill="none" stroke="#b37c2b" strokeWidth="5" opacity=".65" />
        <path d="m365 264 21-1 16 26-28 2z" fill="#f8e9be" opacity=".8" />
        <circle cx="238" cy="153" r="3" fill="#f5d580" />
        <circle cx="399" cy="123" r="4" fill="#f5d580" />
      </svg>
      <div className="art-caption">
        <HeartHandshake aria-hidden="true" size={17} />
        <span>Good things travel</span>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <main id="top">
      <header className="site-header">
        <Container className="header-inner">
          <Link href="/" aria-label="SellKoro home" className="brand-link">
            <BrandMark />
          </Link>
          <nav aria-label="Main navigation" className="desktop-nav">
            {siteNavigation.map((item) => (
              <Link
                className={`nav-link${item.current ? " nav-link-active" : ""}`}
                href={item.href}
                key={item.label}
                aria-current={item.current ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Link className="header-cta" href="#how-it-works">
            <ShoppingBag aria-hidden="true" size={16} strokeWidth={2.2} />
            <span>Discover SellKoro</span>
            <ArrowUpRight aria-hidden="true" className="header-arrow" size={15} />
          </Link>
        </Container>
        <nav className="mobile-nav" aria-label="Mobile navigation">
          <Link href="/" aria-current="page">
            Home
          </Link>
          <Link href="#our-values">Our values</Link>
          <Link href="#how-it-works">How it works</Link>
        </nav>
      </header>

      <section className="hero-section" aria-labelledby="hero-title">
        <Container className="hero-grid">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span className="kicker-dot" />
              A community marketplace
            </div>
            <h1 id="hero-title">
              Buy &amp; sell
              <br />
              pre-owned goods
              <br />
              <span>near you.</span>
            </h1>
            <p className="hero-description">
              Find a new favorite. Pass along something good. Make more room
              for the things that matter.
            </p>
            <div className="hero-actions">
              <Link className="primary-cta" href="#how-it-works">
                Find your way around
                <ArrowRight aria-hidden="true" size={17} />
              </Link>
              <Link className="text-cta" href="#our-values">
                Get to know us
                <ArrowDown aria-hidden="true" size={15} />
              </Link>
            </div>
            <div className="hero-note">
              <span className="note-line" />
              A little more local. A little less waste.
            </div>
          </div>
          <CommunityArtwork />
        </Container>
        <div className="hero-bottom-glow" aria-hidden="true" />
      </section>

      <section
        className="values-section"
        id="our-values"
        aria-labelledby="values-title"
      >
        <Container>
          <div className="values-heading">
            <SectionHeading
              eyebrow="The SellKoro spirit"
              title="Good things deserve another go."
              description="A more considered way to discover, exchange and keep useful things in the community."
              id="values-title"
            />
            <div className="values-sparkle" aria-hidden="true">
              <Sparkles size={30} />
            </div>
          </div>
          <div className="values-grid">
            {values.map(({ icon: Icon, title, copy }, index) => (
              <article className="value-card" key={title}>
                <span className="value-index">0{index + 1}</span>
                <div className="value-icon">
                  <Icon aria-hidden="true" size={21} strokeWidth={1.9} />
                </div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </Container>
      </section>

      <section className="closing-section" id="how-it-works">
        <Container className="closing-card">
          <div className="closing-mark">
            <ShoppingBag aria-hidden="true" size={23} />
          </div>
          <p className="eyebrow">Welcome to SellKoro</p>
          <h2>Make room for a better kind of find.</h2>
          <p>
            We&apos;re building a friendly place for good things to keep moving.
          </p>
          <Link className="closing-link" href="#top">
            Back to the beginning <ArrowUpRight aria-hidden="true" size={16} />
          </Link>
        </Container>
      </section>

      <footer className="site-footer">
        <Container className="footer-inner">
          <Link href="/" aria-label="SellKoro home">
            <BrandMark compact />
          </Link>
          <p>Good finds. Good people. A lighter footprint.</p>
          <span className="footer-copyright">
            © {new Date().getFullYear()} SellKoro
          </span>
        </Container>
      </footer>
    </main>
  );
}
