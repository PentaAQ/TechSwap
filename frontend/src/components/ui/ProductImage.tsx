import { useState } from "react";
import type { ProductCategory } from "../../types";
import { getCategoryFallback } from "../../data/productImages";

interface ProductImageProps {
  src: string;
  alt: string;
  category?: ProductCategory;
  className?: string;
}

export function ProductImage({
  src,
  alt,
  category = "Laptop",
  className = "",
}: ProductImageProps) {
  const fallback = getCategoryFallback(category);
  const [failedForSrc, setFailedForSrc] = useState<string | null>(null);
  const failed = failedForSrc === src;
  const displaySrc = failed ? fallback : src;

  const handleError = () => {
    if (displaySrc !== fallback) {
      setFailedForSrc(src);
    }
  };

  if (failed && displaySrc === fallback) {
    return (
      <div
        className={`flex items-center justify-center bg-zinc-950 text-zinc-600 ${className}`}
        role="img"
        aria-label={alt}
      >
        <span className="font-mono text-[10px] uppercase tracking-wider">Sin imagen</span>
      </div>
    );
  }

  return (
    <img
      key={displaySrc}
      src={displaySrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={handleError}
      className={`bg-zinc-950 ${className}`}
    />
  );
}
