import type { ProductCategory } from "../types";

/** Unsplash CDN — 800×500, ratio 16:10 para tarjetas del mercado */
function u(photoId: string, w = 800, h = 500) {
  return `https://images.unsplash.com/${photoId}?w=${w}&h=${h}&fit=crop&q=80&auto=format`;
}

export interface ProductImageSet {
  thumbnail: string;
  gallery: string[];
  diagnostics: string[];
}

/** Fotos por categoría si falla la carga principal (solo Unsplash) */
export const CATEGORY_FALLBACK: Record<ProductCategory, string> = {
  Laptop: u("photo-1603566234966-63aff3736a36"),
  GPU: u("photo-1555618254-84e2cf498b01"),
  CPU: u("photo-1518770660439-4636190af475"),
  SSD: u("photo-1757083840018-cd665233a112"),
  RAM: u("photo-1758577675588-c5bbbbbf8e97"),
  Motherboard: u("photo-1760623227551-2eae8f9cb675"),
};

export function getCategoryFallback(category: ProductCategory): string {
  return CATEGORY_FALLBACK[category];
}

/** Mesa de trabajo / diagnóstico técnico */
export const WORKSPACE_DIAGNOSTIC = u("photo-1550751827-4bd374c3f58b");

const PC_INTERIOR = u("photo-1751830631604-c25655ea9ffd");

/**
 * URLs verificadas (HTTP 200, >10 KB) — cada entrada muestra el tipo de hardware correcto.
 */
export const PRODUCT_IMAGES: Record<string, ProductImageSet> = {
  /** ThinkPad X1 — Lenovo ThinkPad negro */
  "p-101": {
    thumbnail: u("photo-1603566234966-63aff3736a36"),
    gallery: [
      u("photo-1603566234966-63aff3736a36"),
      u("photo-1730311380262-25cff8497a10"),
      u("photo-1740721455292-e5cd29544381"),
    ],
    diagnostics: [PC_INTERIOR, WORKSPACE_DIAGNOSTIC],
  },
  /** MacBook Pro — MacBook plateado, producto visible */
  "p-102": {
    thumbnail: u("photo-1758979792186-32a5da91f24d"),
    gallery: [
      u("photo-1758979792186-32a5da91f24d"),
      u("photo-1629461461750-ef5b81781bc2"),
      u("photo-1740721455292-e5cd29544381"),
    ],
    diagnostics: [WORKSPACE_DIAGNOSTIC, PC_INTERIOR],
  },
  /** Framework 16 — portátil negro sobre mesa, sin personas */
  "p-103": {
    thumbnail: u("photo-1740721455292-e5cd29544381"),
    gallery: [
      u("photo-1740721455292-e5cd29544381"),
      u("photo-1581091226507-ca552def2daf"),
      u("photo-1730311380262-25cff8497a10"),
    ],
    diagnostics: [WORKSPACE_DIAGNOSTIC, PC_INTERIOR],
  },
  /** RTX 4090 — tarjeta GeForce RTX */
  "p-201": {
    thumbnail: u("photo-1555618254-84e2cf498b01"),
    gallery: [
      u("photo-1555618254-84e2cf498b01"),
      u("photo-1752179634046-5159d1b13f6f"),
      u("photo-1591489237701-57358ac6d20d"),
    ],
    diagnostics: [PC_INTERIOR, u("photo-1752179634046-5159d1b13f6f")],
  },
  /** RX 7900 XTX — GPUs en primer plano */
  "p-202": {
    thumbnail: u("photo-1751830631604-c25655ea9ffd"),
    gallery: [
      u("photo-1751830631604-c25655ea9ffd"),
      u("photo-1591489237701-57358ac6d20d"),
      u("photo-1727895949000-da3c10a7d562"),
    ],
    diagnostics: [PC_INTERIOR, u("photo-1591489237701-57358ac6d20d")],
  },
  /** Ryzen 9 7950X3D — chip / módulo hardware en macro */
  "p-301": {
    thumbnail: u("photo-1722900879089-221a411fc7c6"),
    gallery: [
      u("photo-1722900879089-221a411fc7c6"),
      u("photo-1518770660439-4636190af475"),
      u("photo-1760623227551-2eae8f9cb675"),
    ],
    diagnostics: [PC_INTERIOR, WORKSPACE_DIAGNOSTIC],
  },
  /** Intel i9-13900K — placa / circuito (CPU) */
  "p-302": {
    thumbnail: u("photo-1518770660439-4636190af475"),
    gallery: [
      u("photo-1518770660439-4636190af475"),
      u("photo-1760623227551-2eae8f9cb675"),
      u("photo-1722900879089-221a411fc7c6"),
    ],
    diagnostics: [PC_INTERIOR, WORKSPACE_DIAGNOSTIC],
  },
  /** Samsung 990 Pro — SSD Samsung junto a teclado */
  "p-401": {
    thumbnail: u("photo-1756836857559-4c8161fe07f3"),
    gallery: [
      u("photo-1756836857559-4c8161fe07f3"),
      u("photo-1757083840018-cd665233a112"),
      u("photo-1760623227551-2eae8f9cb675"),
    ],
    diagnostics: [u("photo-1757083840018-cd665233a112"), WORKSPACE_DIAGNOSTIC],
  },
  /** WD Black SN850X — SSD desmontado / chips */
  "p-402": {
    thumbnail: u("photo-1757083840018-cd665233a112"),
    gallery: [
      u("photo-1757083840018-cd665233a112"),
      u("photo-1756836857559-4c8161fe07f3"),
      u("photo-1672923491001-3e58a608e418"),
    ],
    diagnostics: [u("photo-1757083840018-cd665233a112"), WORKSPACE_DIAGNOSTIC],
  },
  /** Crucial T700 — M.2 SSD en placa base */
  "p-403": {
    thumbnail: u("photo-1760623227551-2eae8f9cb675"),
    gallery: [
      u("photo-1760623227551-2eae8f9cb675"),
      u("photo-1757083840018-cd665233a112"),
      u("photo-1756836857559-4c8161fe07f3"),
    ],
    diagnostics: [PC_INTERIOR, WORKSPACE_DIAGNOSTIC],
  },
  /** G.Skill Trident Z5 — módulos RAM en superficie */
  "p-501": {
    thumbnail: u("photo-1758577675588-c5bbbbbf8e97"),
    gallery: [
      u("photo-1758577675588-c5bbbbbf8e97"),
      u("photo-1635717004369-aad620a9d0c3"),
      u("photo-1672923491001-3e58a608e418"),
    ],
    diagnostics: [WORKSPACE_DIAGNOSTIC, u("photo-1758577675588-c5bbbbbf8e97")],
  },
  /** Corsair SODIMM — módulo SODIMM / RAM portátil */
  "p-502": {
    thumbnail: u("photo-1542978709-19c95dc3bc7e"),
    gallery: [
      u("photo-1542978709-19c95dc3bc7e"),
      u("photo-1704026437278-77f1db74859c"),
      u("photo-1635717004369-aad620a9d0c3"),
    ],
    diagnostics: [WORKSPACE_DIAGNOSTIC, u("photo-1542978709-19c95dc3bc7e")],
  },
};

export function getProductImages(productId: string, category: ProductCategory): ProductImageSet {
  return (
    PRODUCT_IMAGES[productId] ?? {
      thumbnail: getCategoryFallback(category),
      gallery: [getCategoryFallback(category)],
      diagnostics: [WORKSPACE_DIAGNOSTIC],
    }
  );
}
