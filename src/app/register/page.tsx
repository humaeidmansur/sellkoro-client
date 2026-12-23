import type { Metadata } from "next";
import { RegistrationForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a SellKoro account to explore community marketplace listings.",
};

export default function RegisterPage() {
  return <RegistrationForm />;
}
