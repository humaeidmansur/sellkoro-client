import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { AssistantChat } from "@/components/assistant/assistant-chat";

export const metadata: Metadata = {
  title: "Shopping Assistant | SellKoro",
  description: "Ask SellKoro's AI shopping assistant to help you find real listings.",
};

export default function AssistantPage() {
  return (
    <>
      <Header />
      <main className="min-h-[calc(100vh-80px)] bg-base-100">
        <AssistantChat />
      </main>
      <Footer />
    </>
  );
}