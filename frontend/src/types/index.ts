export type ProductCategory =
  | "Laptop"
  | "GPU"
  | "CPU"
  | "SSD"
  | "RAM"
  | "Motherboard";

export type ProductCondition =
  | "Like New"
  | "Excellent"
  | "Good"
  | "Fair"
  | "For Parts";

export interface PerformanceSpecs {
  cpu?: string;
  cpuCores?: number;
  cpuThreads?: number;
  cpuBoostGhz?: number;
  gpu?: string;
  vramGb?: number;
  ramGb?: number;
  ramSpeedMhz?: number;
  ramType?: "DDR3" | "DDR4" | "DDR5" | "LPDDR5" | "LPDDR4X";
  storageGb?: number;
  storageType?: "NVMe" | "SATA SSD" | "HDD";
  readSpeedMbs?: number;
  writeSpeedMbs?: number;
  tbwWritten?: number;
  tbwRated?: number;
  benchmarkScore?: number;
  benchmarkName?: string;
  displayInches?: number;
  displayHz?: number;
  displayResolution?: string;
  pboEnabled?: boolean;
  undervolted?: boolean;
  socket?: string;
  chipset?: string;
}

export interface PhysicalCondition {
  cosmeticGrade: "A" | "B" | "C" | "D";
  batteryHealthPct?: number;
  cycleCount?: number;
  hoursOfUse?: number;
  hasOriginalBox: boolean;
  hasOriginalAccessories: boolean;
  notes?: string;
}

export interface HardwareRepair {
  id: string;
  date: string;
  description: string;
  performedBy: "Self" | "Authorized Service" | "Third Party";
}

export interface HardwareLifecycle {
  manufacturedYear: number;
  yearsOfUse: number;
  previousOwners: number;
  repairs: HardwareRepair[];
}

export interface DiagnosticScreenshot {
  id: string;
  tool:
    | "CPU-Z"
    | "GPU-Z"
    | "CrystalDiskInfo"
    | "HWiNFO"
    | "AIDA64"
    | "Cinebench"
    | "3DMark"
    | "BatteryReport";
  caption: string;
  imageUrl: string;
}

export interface SellerMeta {
  id: string;
  username: string;
  avatarUrl: string;
  trustBadges: ("Pro Tech" | "Verified" | "OG Builder" | "Top Seller")[];
  fulfillmentRatePct: number;
  cancellationRatePct: number;
  technicalTrustScore: number;
  totalSales: number;
  memberSince: string;
}

export interface Review {
  id: string;
  reviewerUsername: string;
  rating: number;
  performanceScore: number;
  accuracyScore: number;
  comment: string;
  date: string;
}

export interface Product {
  id: string;
  title: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  description: string;
  thumbnailUrl: string;
  galleryUrls: string[];
  condition: ProductCondition;
  specs: {
    performance: PerformanceSpecs;
    physical: PhysicalCondition;
  };
  diagnosticScreenshots: DiagnosticScreenshot[];
  lifecycle: HardwareLifecycle;
  techTags: string[];
  seller: SellerMeta;
  reviews: Review[];
  stock: number;
  active: boolean;
  createdAt: string;
}

export type UserRole = "buyer" | "seller";

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  avatarUrl: string;
  bio: string;
  techStack: string[];
  githubConnected: boolean;
  linkedinConnected: boolean;
  trustBadges: ("Pro Tech" | "Verified" | "OG Builder" | "Top Seller")[];
  reputation: {
    fulfillmentRatePct: number;
    cancellationRatePct: number;
    technicalTrustScore: number;
    totalSales: number;
    totalPurchases: number;
  };
  memberSince: string;
}

export interface ForumThread {
  id: string;
  title: string;
  body: string;
  authorUsername: string;
  authorAvatar: string;
  category:
    | "Tuning"
    | "Optimization"
    | "Troubleshooting"
    | "Builds"
    | "General";
  tags: string[];
  upvotes: number;
  replies: number;
  createdAt: string;
}

export interface HardwareRequest {
  id: string;
  title: string;
  description: string;
  requestedSpecs: { label: string; value: string }[];
  authorUsername: string;
  authorAvatar: string;
  budgetMax: number;
  offers: number;
  createdAt: string;
  status: "Open" | "Matched" | "Closed";
}

export type TransactionStatus =
  | "Escrow Held"
  | "Shipped"
  | "Delivered"
  | "Verification Passed"
  | "Released"
  | "Disputed"
  | "Refunded";

export type TransactionStepStatus = TransactionStatus;

export interface TransactionStep {
  id: TransactionStepStatus;
  label: string;
  description: string;
  completedAt?: string;
}

export interface Transaction {
  id: string;
  productId: string;
  productTitle: string;
  productThumbnailUrl: string;
  amount: number;
  buyerUsername: string;
  sellerUsername: string;
  currentStatus: TransactionStatus;
  steps: TransactionStep[];
  trackingCode?: string;
  disputeReason?: string;
  reviewSubmitted?: boolean;
  verificationDeadline?: string | null;
  verificationSecondsRemaining?: number;
  createdAt: string;
}

export interface DemandItem {
  id: string;
  label: string;
  category: ProductCategory | "Storage" | "Memory";
  demandScore: number;
  weeklyGrowthPct: number;
  monthlyGrowthPct: number;
  searches: number;
  scarcityScore: number;
  avgPriceUsd: number;
}

export type View =
  | "marketplace"
  | "product"
  | "auth"
  | "profile"
  | "create-listing"
  | "my-listings"
  | "forum"
  | "demand"
  | "transactions"
  | "seller-home"
  | "sales-panel";
