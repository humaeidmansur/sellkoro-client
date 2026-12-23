import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Compass,
  Handshake,
  Heart,
  Leaf,
  LockKeyhole,
  MapPin,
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
import { Container } from "@/components/ui/container";

const buyerSteps = [
  {
    icon: Compass,
    title: "Discover products",
    description: "Explore public listings and find something that feels just right.",
  },
  {
    icon: Handshake,
    title: "Connect with sellers",
    description: "Get to know the people behind the good things in your community.",
  },
  {
    icon: PackageCheck,
    title: "Buy and enjoy",
    description: "Choose a pre-owned find and give it a happy next chapter.",
  },
];

const sellerSteps = [
  {
    number: "01",
    title: "Apply to become a seller",
    description: "Tell us a little about your shop and what you hope to offer.",
  },
  {
    number: "02",
    title: "Get approved",
    description: "Applications are reviewed before seller access is granted.",
  },
  {
    number: "03",
    title: "List your products",
    description: "Add clear details and photos so your items can find a new home.",
  },
];

const benefits = [
  {
    icon: Heart,
    title: "Community marketplace",
    description: "A welcoming place to discover what people nearby are sharing.",
  },
  {
    icon: Tag,
    title: "Affordable pre-owned finds",
    description: "Explore second-hand options and choose what works for you.",
  },
  {
    icon: LockKeyhole,
    title: "A considered payment experience",
    description: "The marketplace is designed to make each step easy to understand.",
  },
  {
    icon: UserRoundCheck,
    title: "Seller approval",
    description: "Seller applications are reviewed before sellers can list products.",
  },
  {
    icon: Search,
    title: "Easy product discovery",
    description: "Browse public listings and explore categories in one place.",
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
        <span className="art-camera"><span /></span>
      </div>
      <div className="art-chip art-chip-chair">
        <span className="art-chair"><span /><i /></span>
      </div>
      <svg className="handoff-illustration" viewBox="0 0 640 520">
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
      <div className="art-caption"><Heart aria-hidden="true" size={16} /> Good things travel</div>
      <div className="art-location"><MapPin aria-hidden="true" size={14} /> Around the corner</div>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <Header />
      <main id="top">
        <section aria-labelledby="hero-title" className="hero-section">
          <Container className="hero-grid">
            <div className="hero-copy">
              <div className="hero-kicker"><span className="kicker-dot" />A community marketplace</div>
              <h1 id="hero-title">Good finds.<br />Good people.<br /><span>Right nearby.</span></h1>
              <p className="hero-description">
                Buy and sell quality pre-owned goods in your community. Find a new favorite,
                or pass along something good.
              </p>
              <div className="hero-actions">
                <Link className="primary-cta" href="/products">Explore Products <ArrowRight aria-hidden="true" size={17} /></Link>
                <Link className="text-cta" href="/seller/apply">Start Selling <ArrowDown aria-hidden="true" size={15} /></Link>
              </div>
              <form action="/products" className="hero-search" role="search">
                <Search aria-hidden="true" size={19} />
                <label className="sr-only" htmlFor="hero-search">Search products</label>
                <input autoComplete="off" id="hero-search" name="search" placeholder="What are you looking for?" type="search" />
                <button aria-label="Search products" type="submit"><ArrowRight aria-hidden="true" size={18} /></button>
              </form>
              <div className="hero-note"><span className="note-line" />A little more local. A little less waste.</div>
            </div>
            <CommunityArtwork />
          </Container>
          <div aria-hidden="true" className="hero-bottom-glow" />
        </section>

        <CategorySection />
        <ProductSection featured />
        <ProductSection />

        <section aria-labelledby="how-title" className="market-section how-section" id="how-it-works">
          <Container>
            <div className="how-intro">
              <div>
                <p className="eyebrow">Good things, simply</p>
                <h2 className="section-title" id="how-title">A better find is only a few steps away.</h2>
                <p className="section-description">Whether you&apos;re looking for something or ready to let something go, SellKoro keeps the journey clear.</p>
              </div>
              <div aria-hidden="true" className="how-stamp"><Sparkles size={26} /><span>Keep good<br />things moving</span></div>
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
                <div><p className="eyebrow">For the next good owner</p><h3>Your seller journey</h3></div>
                <Link href="/seller/apply">Become a seller <ArrowRight aria-hidden="true" size={15} /></Link>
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
              <div><p className="eyebrow">The SellKoro spirit</p><h2 className="section-title" id="benefits-title">Good things deserve another go.</h2><p className="section-description">A thoughtful way to discover, exchange and keep useful things in the community.</p></div>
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
            <p className="eyebrow">Welcome to SellKoro</p>
            <h2 id="cta-title">Make room for a better kind of find.</h2>
            <p>Explore community listings or take the first step toward selling something good.</p>
            <div className="closing-actions">
              <Link className="closing-primary" href="/products">Explore products <ArrowRight aria-hidden="true" size={16} /></Link>
              <Link className="closing-link" href="/seller/apply">Become a seller <ArrowUpRight aria-hidden="true" size={15} /></Link>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
    </>
  );
}
