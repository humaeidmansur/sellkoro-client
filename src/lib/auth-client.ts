"use client";

import { createAuthClient } from "better-auth/react";
import {
  adminClient,
  inferAdditionalFields,
  jwtClient,
} from "better-auth/client/plugins";
import { API_BASE_URL } from "@/lib/api";

export type SellerStatus =
  | "not_applied"
  | "pending"
  | "approved"
  | "rejected";

export const authClient = createAuthClient({
  baseURL: API_BASE_URL,
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    adminClient(),
    jwtClient(),
    inferAdditionalFields<{
      user: {
        sellerStatus: SellerStatus;
      };
    }>(),
  ],
});

export type AuthSession = NonNullable<
  ReturnType<typeof authClient.useSession>["data"]
>;
export type AuthUser = AuthSession["user"];

export const googleAuthEnabled =
  process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

export function safeReturnPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/account";
  }
  return value;
}
