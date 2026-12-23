"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const links = [
  { label: "Home", href: "/" },
  { label: "Browse products", href: "/browse" },
  { label: "Categories", href: "/#categories" },
  { label: "How it works", href: "/#how-it-works" },
];

export function MobileNavigation() {
  const [open, setOpen] = useState(false);

  return (
    <div className="mobile-navigation">
      <button
        aria-controls="mobile-menu"
        aria-expanded={open}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        className="mobile-menu-trigger"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        {open ? <X aria-hidden="true" size={21} /> : <Menu aria-hidden="true" size={21} />}
      </button>
      {open ? (
        <nav aria-label="Mobile navigation" className="mobile-menu" id="mobile-menu">
          {links.map((link) => (
            <Link href={link.href} key={link.label} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
          <div className="mobile-menu-actions">
            <Link href="/login" onClick={() => setOpen(false)}>
              Log in
            </Link>
            <Link href="/register" onClick={() => setOpen(false)}>
              Create account
            </Link>
            <Link className="mobile-menu-sell" href="/sell" onClick={() => setOpen(false)}>
              Sell an item
            </Link>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
