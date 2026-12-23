"use client";

import { authClient, type AuthUser } from "@/lib/auth-client";
import { clearAuthToken } from "@/lib/auth-token";
import { useEffect, useRef } from "react";

function getRoles(role: string | undefined): string[] {
  return role?.split(",").map((item) => item.trim()).filter(Boolean) ?? [];
}

export function useAuth() {
  const sessionState = authClient.useSession();
  const user = sessionState.data?.user as AuthUser | undefined;
  const previousUserId = useRef<string | undefined>(undefined);
  const roles = getRoles(
    typeof (user as { role?: unknown } | undefined)?.role === "string"
      ? (user as { role: string }).role
      : undefined,
  );

  useEffect(() => {
    const userId = user?.id;
    if (previousUserId.current !== userId) {
      clearAuthToken();
      previousUserId.current = userId;
    }
  }, [user?.id]);

  async function signOut(): Promise<void> {
    clearAuthToken();
    await authClient.signOut();
  }

  return {
    user,
    roles,
    sellerStatus:
      (user as (AuthUser & { sellerStatus?: string }) | undefined)?.sellerStatus ??
      "not_applied",
    isAuthenticated: Boolean(user),
    isPending: sessionState.isPending,
    error: sessionState.error,
    refetch: sessionState.refetch,
    signOut,
  };
}
