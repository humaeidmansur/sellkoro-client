"use client";

import Image from "next/image";
import { useState } from "react";
import { PackageOpen } from "lucide-react";

interface MarketplaceImageProps {
  src?: string;
  alt: string;
  className?: string;
  sizes?: string;
}

export function MarketplaceImage({
  src,
  alt,
  className = "",
  sizes = "(max-width: 700px) 90vw, 360px",
}: MarketplaceImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`marketplace-image-placeholder ${className}`.trim()} role="img" aria-label={alt}>
        <PackageOpen aria-hidden="true" size={28} strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <Image
      alt={alt}
      className={className}
      fill
      onError={() => setFailed(true)}
      sizes={sizes}
      src={src}
      unoptimized
    />
  );
}
