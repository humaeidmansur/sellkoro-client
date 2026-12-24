"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getSellDestination } from "@/lib/sell-navigation";

export function SellCtaLink({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const { roles, sellerStatus, isAuthenticated } = useAuth();
  return (
    <Link className={className} href={getSellDestination({ isAuthenticated, roles, sellerStatus })}>
      {children}
    </Link>
  );
}
