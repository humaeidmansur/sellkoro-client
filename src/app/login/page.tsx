import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your SellKoro community marketplace account.",
};

export default function LoginPage() {
  return <LoginForm />;
}
