// Wrapper around the Django marketplace service.
// Owns: products, reviews, escrow transactions, demand analytics.
import type { DemandItem, Product, Review, Transaction } from "../types";
import { normalizeMediaUrl } from "../utils/listingImages";
import { request } from "./http";

const BASE = (import.meta.env.VITE_DJANGO_URL ?? (import.meta.env.DEV ? "" : "http://localhost:8000")) as string;

// --- Helpers ----------------------------------------------------------------

// Django returns Decimal fields as strings; normalize them to numbers so the
// existing TS code (which assumes `number`) keeps working.
function normalizeProduct(raw: Product): Product {
  return {
    ...raw,
    price: Number(raw.price),
    originalPrice:
      raw.originalPrice === null || raw.originalPrice === undefined
        ? undefined
        : Number(raw.originalPrice),
    thumbnailUrl: normalizeMediaUrl(raw.thumbnailUrl),
    galleryUrls: (raw.galleryUrls ?? []).map(normalizeMediaUrl),
    diagnosticScreenshots: (raw.diagnosticScreenshots ?? []).map((s) => ({
      ...s,
      imageUrl: normalizeMediaUrl(s.imageUrl),
    })),
    reviews: (raw.reviews ?? []).map((r) => ({ ...r, rating: Number(r.rating) })),
  } as Product;
}

function normalizeTransaction(raw: Transaction): Transaction {
  return {
    ...raw,
    amount: Number(raw.amount),
    productThumbnailUrl: normalizeMediaUrl(raw.productThumbnailUrl),
    verificationSecondsRemaining:
      raw.verificationSecondsRemaining !== undefined &&
      raw.verificationSecondsRemaining !== null
        ? Number(raw.verificationSecondsRemaining)
        : undefined,
  } as Transaction;
}

function normalizeDemandItem(raw: DemandItem): DemandItem {
  return {
    ...raw,
    demandScore: Number(raw.demandScore),
    weeklyGrowthPct: Number(raw.weeklyGrowthPct),
    monthlyGrowthPct: Number(raw.monthlyGrowthPct),
    searches: Number(raw.searches),
    scarcityScore: Number(raw.scarcityScore),
    avgPriceUsd: Number(raw.avgPriceUsd),
  } as DemandItem;
}

// --- Products ---------------------------------------------------------------

export async function fetchProducts(filters?: {
  category?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  seller?: string;
}): Promise<Product[]> {
  const qs = new URLSearchParams();
  if (filters?.category) qs.set("category", filters.category);
  if (filters?.q) qs.set("q", filters.q);
  if (filters?.minPrice !== undefined) qs.set("min_price", String(filters.minPrice));
  if (filters?.maxPrice !== undefined) qs.set("max_price", String(filters.maxPrice));
  if (filters?.seller) qs.set("seller", filters.seller);
  const path = qs.toString() ? `/api/products/?${qs}` : "/api/products/";
  const list = await request<Product[]>(BASE, path);
  return list.map(normalizeProduct);
}

export async function fetchProduct(id: string): Promise<Product> {
  return normalizeProduct(await request<Product>(BASE, `/api/products/${encodeURIComponent(id)}/`));
}

export async function createProduct(payload: Partial<Product>): Promise<Product> {
  return normalizeProduct(
    await request<Product>(BASE, "/api/products/", {
      method: "POST",
      body: payload,
    }),
  );
}

export async function updateProduct(id: string, payload: Partial<Product>): Promise<Product> {
  return normalizeProduct(
    await request<Product>(BASE, `/api/products/${encodeURIComponent(id)}/`, {
      method: "PATCH",
      body: payload,
    }),
  );
}

export async function deactivateProduct(id: string): Promise<void> {
  await request<void>(BASE, `/api/products/${encodeURIComponent(id)}/`, { method: "DELETE" });
}

export interface UploadResult {
  url: string;
  caption: string;
  tool: string;
  kind: "photo" | "diagnostic";
}

export async function uploadListingFile(
  file: File,
  kind: "photo" | "diagnostic",
): Promise<UploadResult> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("kind", kind);
  return request<UploadResult>(BASE, "/api/products/uploads/", {
    method: "POST",
    formData,
  });
}

export async function postReview(
  productId: string,
  payload: {
    rating: number;
    performanceScore: number;
    accuracyScore: number;
    comment: string;
  },
): Promise<Review> {
  return request<Review>(BASE, `/api/products/${encodeURIComponent(productId)}/reviews/`, {
    method: "POST",
    body: payload,
  });
}

// --- Transactions -----------------------------------------------------------

export async function fetchTransactions(): Promise<Transaction[]> {
  const list = await request<Transaction[]>(BASE, "/api/transactions/");
  return list.map(normalizeTransaction);
}

export async function createTransaction(
  productId: string,
  idempotencyKey?: string,
): Promise<Transaction> {
  return normalizeTransaction(
    await request<Transaction>(BASE, "/api/transactions/", {
      method: "POST",
      body: { productId },
      // Si el mismo POST se repite (doble clic o reintento), Django devuelve la
      // misma transacción en lugar de crear otra compra.
      headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
    }),
  );
}

export async function shipTransaction(id: string, trackingCode: string): Promise<Transaction> {
  return normalizeTransaction(
    await request<Transaction>(BASE, `/api/transactions/${encodeURIComponent(id)}/ship/`, {
      method: "POST",
      body: { trackingCode },
    }),
  );
}

export async function confirmTransaction(id: string): Promise<Transaction> {
  return normalizeTransaction(
    await request<Transaction>(BASE, `/api/transactions/${encodeURIComponent(id)}/confirm/`, {
      method: "POST",
    }),
  );
}

export async function verifyTransaction(id: string): Promise<Transaction> {
  return normalizeTransaction(
    await request<Transaction>(BASE, `/api/transactions/${encodeURIComponent(id)}/verify/`, {
      method: "POST",
    }),
  );
}

export async function disputeTransaction(id: string, reason: string): Promise<Transaction> {
  return normalizeTransaction(
    await request<Transaction>(BASE, `/api/transactions/${encodeURIComponent(id)}/dispute/`, {
      method: "POST",
      body: { reason },
    }),
  );
}

export async function markReviewSubmitted(id: string): Promise<Transaction> {
  return normalizeTransaction(
    await request<Transaction>(
      BASE,
      `/api/transactions/${encodeURIComponent(id)}/review-submitted/`,
      { method: "POST" },
    ),
  );
}

// --- Demand -----------------------------------------------------------------

export async function fetchDemandItems(): Promise<DemandItem[]> {
  const list = await request<DemandItem[]>(BASE, "/api/demand/");
  return list.map(normalizeDemandItem);
}
