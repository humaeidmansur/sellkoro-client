import { ShoppingBag } from "lucide-react";

interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <span
      className={`brand-mark${compact ? " brand-mark-compact" : ""}`}
      aria-hidden="true"
    >
      <span className="brand-icon-wrap">
        <ShoppingBag size={compact ? 18 : 22} strokeWidth={2.2} />
      </span>
      <span className="brand-word">
        Sell<span>Koro</span>
      </span>
    </span>
  );
}
