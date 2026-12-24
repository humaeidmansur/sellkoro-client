"use client";

import Image from "next/image";
import { useState } from "react";
import { LoaderCircle, PackageOpen } from "lucide-react";

interface MarketplaceImageProps {
  src?: string;
  alt: string;
  className?: string;
  sizes?: string;
}

interface ImageState {
  src?: string;
  failed: boolean;
  loaded: boolean;
}

export function MarketplaceImage({
  src,
  alt,
  className = "",
  sizes = "(max-width: 700px) 90vw, 360px",
}: MarketplaceImageProps) {
  const [state, setState] = useState<ImageState>({
    src,
    failed: false,
    loaded: false,
  });
  const current = state.src === src ? state : { src, failed: false, loaded: false };

  return (
    <div className="relative h-full w-full overflow-hidden">
      {!src || current.failed ? (
        <div
          className={`marketplace-image-placeholder !min-h-0 ${className}`.trim()}
          role="img"
          aria-label={alt}
        >
          <PackageOpen aria-hidden="true" size={28} strokeWidth={1.5} />
        </div>
      ) : (
        <>
          {!current.loaded ? (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-0 grid place-items-center bg-[var(--sk-ivory)] text-[var(--sk-muted)]"
            >
              <LoaderCircle className="animate-spin" size={22} strokeWidth={1.6} />
            </div>
          ) : null}
          <Image
            alt={alt}
            className={`object-cover ${className}`.trim()}
            fill
            key={src}
            onError={() => setState({ src, failed: true, loaded: false })}
            onLoad={() => setState({ src, failed: false, loaded: true })}
            sizes={sizes}
            src={src}
            unoptimized
          />
        </>
      )}
    </div>
  );
}
