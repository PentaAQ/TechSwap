import { createServer } from "vite";

const server = await createServer({
  configFile: "./vite.config.ts",
  server: { middlewareMode: true },
  appType: "custom",
});

const { filterProducts } = await server.ssrLoadModule("/src/utils/techTags.ts");
const purchase = await server.ssrLoadModule("/src/utils/purchase.ts");
const auth = await server.ssrLoadModule("/src/utils/auth.ts");
const transactions = await server.ssrLoadModule("/src/utils/transactions.ts");

const baseProduct = (overrides = {}) => ({
  id: "p-test",
  title: "Test GPU",
  category: "GPU",
  price: 500,
  description: "Test",
  thumbnailUrl: "https://example.com/a.jpg",
  galleryUrls: ["https://example.com/a.jpg"],
  condition: "Excellent",
  specs: {
    performance: { vramGb: 12, ramType: "DDR5" },
    physical: { cosmeticGrade: "A", hasOriginalBox: true, hasOriginalAccessories: true },
  },
  diagnosticScreenshots: [],
  lifecycle: { manufacturedYear: 2023, yearsOfUse: 1, previousOwners: 1, repairs: [] },
  techTags: [],
  seller: {
    id: "u-seller",
    username: "seller",
    avatarUrl: "https://example.com/av.jpg",
    trustBadges: ["Verified"],
    fulfillmentRatePct: 99,
    cancellationRatePct: 1,
    technicalTrustScore: 90,
    totalSales: 5,
    memberSince: "2024-01-01",
  },
  reviews: [],
  stock: 1,
  active: true,
  createdAt: "2025-01-01",
  ...overrides,
});

const buyer = {
  id: "u-buyer",
  username: "buyer",
  email: "buyer@test.com",
  role: "buyer",
  avatarUrl: "https://example.com/b.jpg",
  bio: "",
  techStack: [],
  githubConnected: false,
  linkedinConnected: false,
  trustBadges: [],
  reputation: {
    fulfillmentRatePct: 100,
    cancellationRatePct: 0,
    technicalTrustScore: 80,
    totalSales: 0,
    totalPurchases: 0,
  },
  memberSince: "2024-01-01",
};

const seller = { ...buyer, id: "u-seller", username: "seller", email: "s@test.com", role: "seller" };

const memoryStore = {};
globalThis.localStorage = {
  getItem: (k) => memoryStore[k] ?? null,
  setItem: (k, v) => {
    memoryStore[k] = v;
  },
  removeItem: (k) => delete memoryStore[k],
  clear: () => {
    for (const k of Object.keys(memoryStore)) delete memoryStore[k];
  },
  key: () => null,
  get length() {
    return Object.keys(memoryStore).length;
  },
};

let failed = 0;
const assert = (c, m) => {
  if (!c) {
    failed++;
    console.error(`FAIL: ${m}`);
  }
};

console.log("Running TechSwap unit tests...");

assert(filterProducts([baseProduct({ active: false }), baseProduct()], {}).length === 1, "inactive hidden");

assert(
  filterProducts(
    [baseProduct({ specs: { performance: { ramType: "DDR5" }, physical: baseProduct().specs.physical } })],
    { ramType: "DDR5" },
  ).length === 1,
  "ramType filter",
);

assert(!purchase.canPurchase(baseProduct(), null), "guest blocked");
assert(!purchase.canPurchase(baseProduct(), seller), "seller blocked");

const txs = [
  { id: "1", buyerUsername: "buyer", sellerUsername: "seller" },
  { id: "2", buyerUsername: "other", sellerUsername: "seller" },
  { id: "3", buyerUsername: "buyer", sellerUsername: "x" },
];
assert(purchase.filterUserTransactions(txs, buyer).length === 2, "buyer tx filter");
assert(purchase.filterUserTransactions(txs, seller).length === 2, "seller tx filter");

// Auth no longer holds a local credential store — view-permission rules are
// the only pure logic worth testing in this layer.
assert(auth.isViewAllowed("marketplace", null), "guest can see marketplace");
assert(!auth.isViewAllowed("transactions", null), "guest cannot see transactions");
assert(auth.isViewAllowed("create-listing", seller), "seller can create listings");
assert(!auth.isViewAllowed("create-listing", buyer), "buyer cannot create listings");
assert(auth.defaultViewForRole("buyer") === "marketplace", "buyer default view");
assert(auth.defaultViewForRole("seller") === "seller-home", "seller default view");

const tx = {
  id: "tx-1",
  productId: "p-test",
  productTitle: "GPU",
  productThumbnailUrl: "https://example.com/a.jpg",
  amount: 100,
  buyerUsername: "buyer",
  sellerUsername: "seller",
  currentStatus: "Escrow Held",
  steps: transactions.createTransactionSteps(),
  createdAt: "2025-01-01",
};
const shipped = transactions.markShipped(tx, "TS-1");
assert(shipped.currentStatus === "Shipped", "markShipped");
assert(transactions.confirmReceipt(shipped).currentStatus === "Released", "confirmReceipt");

await server.close();
if (failed) process.exit(1);
console.log("All unit tests passed");
