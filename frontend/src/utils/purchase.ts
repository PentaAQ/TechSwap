import type { Product, User } from "../types";

export type PurchaseBlockReason =
  | "inactive"
  | "out_of_stock"
  | "own_listing"
  | "not_logged_in"
  | "wrong_role";

export function getPurchaseBlockReason(
  product: Product,
  currentUser: User | null,
): PurchaseBlockReason | null {
  if (!currentUser) return "not_logged_in";
  if (currentUser.role !== "buyer") return "wrong_role";
  if (!product.active) return "inactive";
  if (product.stock <= 0) return "out_of_stock";
  if (product.seller.id === currentUser.id) return "own_listing";
  return null;
}

export function canPurchase(product: Product, currentUser: User | null): boolean {
  return getPurchaseBlockReason(product, currentUser) === null;
}

export function applyPurchaseToProduct(product: Product): Product {
  const nextStock = Math.max(0, product.stock - 1);
  return {
    ...product,
    stock: nextStock,
    active: nextStock > 0 ? product.active : false,
  };
}

export function mergeProducts(
  products: Product[],
  myListings: Product[],
): Product[] {
  const externalIds = new Set(products.map((p) => p.id));
  const ownOnly = myListings.filter((m) => !externalIds.has(m.id));
  return [...ownOnly, ...products];
}

export function filterUserTransactions<
  T extends { buyerUsername: string; sellerUsername: string },
>(transactions: T[], currentUser: User | null): T[] {
  if (!currentUser) return [];
  if (currentUser.role === "buyer") {
    return transactions.filter((tx) => tx.buyerUsername === currentUser.username);
  }
  return transactions.filter((tx) => tx.sellerUsername === currentUser.username);
}
