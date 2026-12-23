import { LoadingSpinner } from "@/components/ui/loading-spinner";

export default function Loading() {
  return (
    <main className="loading-screen" aria-label="Loading SellKoro">
      <LoadingSpinner label="Loading SellKoro" />
    </main>
  );
}
