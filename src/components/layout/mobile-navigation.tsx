"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut, Menu, X } from "lucide-react";
import { ProfileAvatar } from "@/components/account/profile-avatar";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useAuth } from "@/hooks/use-auth";
import { getSellDestination } from "@/lib/sell-navigation";

const links = [
  { label: "Home", href: "/" },
  { label: "Browse products", href: "/products" },
  { label: "Categories", href: "/#categories" },
  { label: "AI Assistant", href: "/assistant" },
];

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const { user, roles, sellerStatus, isAuthenticated, isPending, signOut } = useAuth();
  const sellDestination = getSellDestination({ isAuthenticated, roles, sellerStatus });

  return (
    <div className="mobile-navigation">
      <ThemeToggle compact />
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
          {!isPending && isAuthenticated ? (
            <div className="mobile-menu-actions mobile-menu-signed-in">
              <Link className="mobile-account-link" href="/account" onClick={() => setOpen(false)}>
                <ProfileAvatar email={user?.email} image={user?.image} name={user?.name} />
                {user?.name || "My account"}
              </Link>
              <Link className="mobile-menu-sell" href={sellDestination} onClick={() => setOpen(false)}>Sell an item</Link>
              <button
                onClick={async () => {
                  await signOut();
                  setOpen(false);
                }}
                type="button"
              >
                <LogOut aria-hidden="true" size={15} /> Log out
              </button>
            </div>
          ) : !isPending ? (
            <div className="mobile-menu-actions">
              <Link href="/login" onClick={() => setOpen(false)}>Log in</Link>
              <Link href="/register" onClick={() => setOpen(false)}>Create account</Link>
              <Link className="mobile-menu-sell" href={sellDestination} onClick={() => setOpen(false)}>Sell an item</Link>
            </div>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
