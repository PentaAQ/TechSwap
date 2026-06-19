import { getCategoryFallback } from "../data/productImages";
import type { ProductCategory } from "../types";

const LOCAL_MEDIA_PREFIXES = [
  "http://localhost:8000/media/",
  "http://127.0.0.1:8000/media/",
];

export function normalizeMediaUrl(url: string): string {
  for (const prefix of LOCAL_MEDIA_PREFIXES) {
    if (url.startsWith(prefix)) {
      return `/media/${url.slice(prefix.length)}`;
    }
  }
  return url;
}

export function resolveListingImageUrls(
  photos: string[],
  category: ProductCategory,
): { thumbnailUrl: string; galleryUrls: string[] } {
  const fallback = getCategoryFallback(category);
  const resolved = photos
    .map((photo, index) => resolvePhotoUrl(photo, category, index))
    .filter(Boolean) as string[];

  if (resolved.length === 0) {
    return { thumbnailUrl: fallback, galleryUrls: [fallback] };
  }

  return {
    thumbnailUrl: resolved[0],
    galleryUrls: resolved,
  };
}

function resolvePhotoUrl(
  photo: string,
  category: ProductCategory,
  index: number,
): string {
  if (photo.startsWith("http://") || photo.startsWith("https://")) {
    return normalizeMediaUrl(photo);
  }
  if (photo.startsWith("/media/")) {
    return photo;
  }
  if (photo.startsWith("blob:")) {
    return photo;
  }
  const seed = encodeURIComponent(`${category}-${photo}-${index}`);
  return `https://picsum.photos/seed/${seed}/800/600`;
}
