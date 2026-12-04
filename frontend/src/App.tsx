import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navbar } from "./components/layout/Navbar";
import { MarketplaceView } from "./views/MarketplaceView";
import { ProductDetailView } from "./views/ProductDetailView";
import { AuthView } from "./views/AuthView";
import { ProfileView } from "./views/ProfileView";
import { CreateListingView } from "./views/CreateListingView";
import { MyListingsView } from "./views/MyListingsView";
import { ForumView } from "./views/ForumView";
import { DemandView } from "./views/DemandView";
import { TransactionView } from "./views/TransactionView";
import { SellerHomeView } from "./views/SellerHomeView";
import { SalesPanelView } from "./views/SalesPanelView";
import { ComparisonTray } from "./components/marketplace/ComparisonTray";
import { ComparisonModal } from "./components/marketplace/ComparisonModal";
import type { ReviewFormData } from "./components/product/ReviewFormModal";
import { canPurchase, filterUserTransactions, mergeProducts } from "./utils/purchase";
import {
  defaultViewForRole,
  isViewAllowed,
  logout as clearSession,
  restoreSession,
} from "./utils/auth";
import { isActiveSale } from "./utils/transactions";
import * as djangoApi from "./services/djangoApi";
import * as railsApi from "./services/railsApi";
import { ApiError } from "./services/http";
import type {
  DemandItem,
  ForumThread,
  HardwareRequest,
  Product,
  ProductCategory,
  Transaction,
  User,
  View,
} from "./types";

const AUTH_VIEWS: View[] = [
  "profile",
  "my-listings",
  "create-listing",
  "sales-panel",
  "transactions",
];

function syncProductInList(list: Product[], updated: Product): Product[] {
  return list.map((item) => (item.id === updated.id ? updated : item));
}

// Clave para la cabecera Idempotency-Key. crypto.randomUUID solo existe en
// contextos seguros (HTTPS o localhost); en http://IP se usa getRandomValues.
function newIdempotencyKey(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function describeError(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Ocurrió un error inesperado.";
}

function settleLabel(
  label: string,
  result: PromiseSettledResult<unknown>,
): string | null {
  if (result.status === "fulfilled") return null;
  const reason = result.reason;
  const detail = describeError(reason);
  return `${label}: ${detail}`;
}

export default function App() {
  const [currentView, setCurrentView] = useState<View>("marketplace");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [threads, setThreads] = useState<ForumThread[]>([]);
  const [requests, setRequests] = useState<HardwareRequest[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [demand, setDemand] = useState<DemandItem[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [compareList, setCompareList] = useState<Product[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [purchaseNotice, setPurchaseNotice] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<"error" | "success">("error");
  const [pendingView, setPendingView] = useState<View | null>(null);
  const [listingPrefill, setListingPrefill] = useState<{
    title: string;
    description: string;
    category?: ProductCategory;
    price?: string;
  } | null>(null);

  // Listings created by the current seller in this session. Used so the seller
  // can see their own product in MyListings even before the marketplace list
  // is refetched. Server is the source of truth.
  const myListings = useMemo(() => {
    if (!currentUser || currentUser.role !== "seller") return [];
    return products.filter((p) => p.seller.username === currentUser.username);
  }, [products, currentUser]);

  const allProducts = useMemo(
    () => mergeProducts(products, myListings),
    [products, myListings],
  );
  const selectedProduct = useMemo(
    () =>
      selectedProductId ? allProducts.find((p) => p.id === selectedProductId) ?? null : null,
    [allProducts, selectedProductId],
  );
  const visibleTransactions = useMemo(
    () => filterUserTransactions(transactions, currentUser),
    [transactions, currentUser],
  );
  const pendingSalesCount = useMemo(
    () => (currentUser?.role === "seller" ? visibleTransactions.filter(isActiveSale).length : 0),
    [visibleTransactions, currentUser],
  );
  const activeListingsCount = useMemo(
    () => myListings.filter((l) => l.active).length,
    [myListings],
  );

  const showNotice = (message: string, tone: "error" | "success" = "error") => {
    setNoticeTone(tone);
    setPurchaseNotice(message);
  };

  // ---------------------------------------------------------------------------
  // Bootstrap: restore JWT session and fetch public catalog data.
  // ---------------------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [sessionRes, productsRes, threadsRes, requestsRes, demandRes] =
        await Promise.allSettled([
          restoreSession(),
          djangoApi.fetchProducts(),
          railsApi.fetchForumThreads(),
          railsApi.fetchHardwareRequests(),
          djangoApi.fetchDemandItems(),
        ]);

      if (cancelled) return;

      if (sessionRes.status === "fulfilled") {
        setCurrentUser(sessionRes.value);
      }
      if (productsRes.status === "fulfilled") {
        setProducts(productsRes.value);
      }
      if (threadsRes.status === "fulfilled") {
        setThreads(threadsRes.value);
      }
      if (requestsRes.status === "fulfilled") {
        setRequests(requestsRes.value);
      }
      if (demandRes.status === "fulfilled") {
        setDemand(demandRes.value);
      }

      const errors = [
        settleLabel("Sesión", sessionRes),
        settleLabel("Productos (Django)", productsRes),
        settleLabel("Foro (Rails)", threadsRes),
        settleLabel("Solicitudes (Rails)", requestsRes),
        settleLabel("Demanda (Django)", demandRes),
      ].filter((msg): msg is string => msg !== null);

      if (errors.length > 0) {
        setPurchaseNotice(errors.join(" · "));
      }

      setAuthChecked(true);
      setBootstrapped(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Once we know who's logged in, pull their transactions (private endpoint).
  // Logout-time clearing happens in the logout handler so we don't have to
  // call setTransactions inside this effect when there's no user.
  useEffect(() => {
    if (!authChecked || !currentUser) return;
    let cancelled = false;
    void djangoApi.fetchTransactions().then(
      (txs) => {
        if (!cancelled) setTransactions(txs);
      },
      (err) => {
        if (!cancelled) setPurchaseNotice(describeError(err));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [authChecked, currentUser]);

  // If the active view is no longer allowed for the current user (typically
  // right after login), the role's default view becomes the one we render.
  // We compute that derived value instead of calling setState in an effect.
  const effectiveView: View =
    currentUser && !isViewAllowed(currentView, currentUser)
      ? defaultViewForRole(currentUser.role)
      : currentView;

  useEffect(() => {
    if (!purchaseNotice) return;
    const t = window.setTimeout(() => setPurchaseNotice(null), 4000);
    return () => window.clearTimeout(t);
  }, [purchaseNotice]);

  const goToView = (v: View) => {
    if (AUTH_VIEWS.includes(v) && !currentUser) {
      setPendingView(v);
      setCurrentView("auth");
      return;
    }
    if (currentUser && !isViewAllowed(v, currentUser)) {
      setCurrentView(defaultViewForRole(currentUser.role));
      return;
    }
    setCurrentView(v);
  };

  const homeView = currentUser ? defaultViewForRole(currentUser.role) : "marketplace";
  const showBuyerChrome = !currentUser || currentUser.role === "buyer";

  const openProduct = (p: Product) => {
    setSelectedProductId(p.id);
    goToView("product");
  };

  const toggleCompare = (p: Product) => {
    if (currentUser?.role === "seller") return;
    setCompareList((prev) => {
      if (prev.some((c) => c.id === p.id)) return prev.filter((c) => c.id !== p.id);
      if (prev.length >= 2) {
        setPurchaseNotice("Solo puedes comparar 2 componentes a la vez.");
        return prev;
      }
      return [...prev, p];
    });
  };

  const updateProductEverywhere = useCallback((updated: Product) => {
    setProducts((prev) => syncProductInList(prev, updated));
    setCompareList((prev) => syncProductInList(prev, updated));
  }, []);

  // ---------------------------------------------------------------------------
  // Action handlers — all delegate to the backend services.
  // ---------------------------------------------------------------------------

  // Una clave de idempotencia por intento de compra de cada producto: un doble
  // clic o un reintento tras un error de red reutiliza la misma clave, así que
  // el backend no crea dos compras.
  const purchaseKeys = useRef(new Map<string, string>());

  const handlePurchase = async (p: Product) => {
    if (!canPurchase(p, currentUser)) {
      setPurchaseNotice("No puedes completar esta compra.");
      return;
    }
    let idempotencyKey = purchaseKeys.current.get(p.id);
    if (!idempotencyKey) {
      idempotencyKey = newIdempotencyKey();
      purchaseKeys.current.set(p.id, idempotencyKey);
    }
    try {
      const tx = await djangoApi.createTransaction(p.id, idempotencyKey);
      purchaseKeys.current.delete(p.id); // compra hecha: la próxima es otra compra
      setTransactions((prev) => [tx, ...prev]);
      // Refresh the catalog so the stock decrement is reflected for everyone.
      const fresh = await djangoApi.fetchProduct(p.id);
      updateProductEverywhere(fresh);
      goToView("transactions");
    } catch (err) {
      // Error definitivo (4xx): descartar la clave. Error de red/5xx: conservarla
      // para que el reintento sea idempotente.
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
        purchaseKeys.current.delete(p.id);
      }
      setPurchaseNotice(describeError(err));
    }
  };

  const handleSubmitReview = async (txId: string, data: ReviewFormData) => {
    const tx = transactions.find((t) => t.id === txId);
    if (!tx || !currentUser) return;
    try {
      await djangoApi.postReview(tx.productId, data);
      const updatedTx = await djangoApi.markReviewSubmitted(txId);
      setTransactions((prev) => prev.map((t) => (t.id === txId ? updatedTx : t)));
      const fresh = await djangoApi.fetchProduct(tx.productId);
      updateProductEverywhere(fresh);
      showNotice("Reseña publicada. La reputación del vendedor se actualizó.", "success");
    } catch (err) {
      setPurchaseNotice(describeError(err));
    }
  };

  const handleMarkShipped = async (id: string, code: string) => {
    try {
      const updated = await djangoApi.shipTransaction(id, code);
      setTransactions((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err) {
      setPurchaseNotice(describeError(err));
    }
  };

  const handleConfirmReceipt = async (id: string) => {
    try {
      const updated = await djangoApi.confirmTransaction(id);
      setTransactions((prev) => prev.map((t) => (t.id === id ? updated : t)));
      showNotice("Recepción confirmada. Tienes 30 segundos para verificar el hardware.", "success");
    } catch (err) {
      setPurchaseNotice(describeError(err));
    }
  };

  const handleVerifyTechnical = async (id: string) => {
    try {
      const updated = await djangoApi.verifyTransaction(id);
      setTransactions((prev) => prev.map((t) => (t.id === id ? updated : t)));
      showNotice("Verificación completada. Fondos liberados al vendedor.", "success");
    } catch (err) {
      setPurchaseNotice(describeError(err));
    }
  };

  const handleOpenDispute = async (id: string, reason: string) => {
    try {
      const updated = await djangoApi.disputeTransaction(id, reason);
      setTransactions((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err) {
      setPurchaseNotice(describeError(err));
    }
  };

  const handleAddThread = async (t: ForumThread) => {
    // The view already builds a fully shaped object; we just relay the
    // user-controlled fields and use the server's response (with real ID and
    // timestamp) to update local state.
    try {
      const created = await railsApi.createForumThread({
        title: t.title,
        body: t.body,
        category: t.category,
        tags: t.tags,
      });
      setThreads((prev) => [created, ...prev]);
    } catch (err) {
      setPurchaseNotice(describeError(err));
    }
  };

  const handleAddRequest = async (r: HardwareRequest) => {
    try {
      const created = await railsApi.createHardwareRequest({
        title: r.title,
        description: r.description,
        requestedSpecs: r.requestedSpecs,
        budgetMax: r.budgetMax,
      });
      setRequests((prev) => [created, ...prev]);
    } catch (err) {
      setPurchaseNotice(describeError(err));
    }
  };

  const handleUpvote = async (id: string) => {
    try {
      const updated = await railsApi.upvoteThread(id);
      setThreads((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err) {
      setPurchaseNotice(describeError(err));
    }
  };

  const handleCreateListing = async (p: Product) => {
    try {
      const created = await djangoApi.createProduct(p);
      setProducts((prev) => [created, ...prev]);
      setListingPrefill(null);
      showNotice("Publicación creada con evidencia diagnóstica verificada.", "success");
    } catch (err) {
      setPurchaseNotice(describeError(err));
    }
  };

  const handleUpdateListing = async (updated: Product) => {
    try {
      const fresh = await djangoApi.updateProduct(updated.id, {
        title: updated.title,
        price: updated.price,
        description: updated.description,
        stock: updated.stock,
        active: updated.active,
      });
      updateProductEverywhere(fresh);
    } catch (err) {
      setPurchaseNotice(describeError(err));
    }
  };

  const handleDeactivateListing = async (id: string) => {
    try {
      await djangoApi.deactivateProduct(id);
      const fresh = await djangoApi.fetchProduct(id);
      updateProductEverywhere(fresh);
    } catch (err) {
      setPurchaseNotice(describeError(err));
    }
  };

  const handleProfileUpdate = async (u: User) => {
    setCurrentUser(u);
    try {
      const fresh = await railsApi.updateUser(u.username, {
        bio: u.bio,
        techStack: u.techStack,
        avatarUrl: u.avatarUrl,
        githubConnected: u.githubConnected,
        linkedinConnected: u.linkedinConnected,
      });
      setCurrentUser(fresh);
    } catch (err) {
      setPurchaseNotice(describeError(err));
    }
  };

  if (!bootstrapped) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-zinc-400">
        <div className="font-mono text-sm">Cargando TechSwap…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-zinc-100">
      <Navbar
        currentView={effectiveView}
        onNavigate={goToView}
        searchQuery={searchQuery}
        onSearch={(q) => {
          setSearchQuery(q);
          if (currentUser?.role !== "seller") goToView("marketplace");
        }}
        compareCount={compareList.length}
        onOpenCompare={() => setShowCompareModal(true)}
        currentUser={currentUser}
        onLogout={() => {
          clearSession();
          setCurrentUser(null);
          setCompareList([]);
          setTransactions([]);
          setCurrentView("marketplace");
        }}
        homeView={homeView}
        pendingSalesCount={pendingSalesCount}
      />

      {purchaseNotice && (
        <div
          className={`border-b px-4 py-2 text-center text-sm ${
            noticeTone === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/30 bg-rose-500/10 text-rose-200"
          }`}
        >
          {purchaseNotice}
        </div>
      )}

      <main className="grid-fade min-h-[calc(100vh-4rem)]">
        {effectiveView === "marketplace" && showBuyerChrome && (
          <MarketplaceView
            products={allProducts}
            searchQuery={searchQuery}
            onOpenProduct={openProduct}
            onToggleCompare={toggleCompare}
            compareList={compareList}
          />
        )}
        {effectiveView === "product" && selectedProduct && (
          <ProductDetailView
            product={selectedProduct}
            currentUser={currentUser}
            onBack={() => goToView(homeView)}
            onToggleCompare={toggleCompare}
            inCompare={compareList.some((c) => c.id === selectedProduct.id)}
            onPurchase={handlePurchase}
            onRequireAuth={() => {
              setPendingView("product");
              setCurrentView("auth");
            }}
          />
        )}
        {effectiveView === "auth" && (
          <AuthView
            onAuthenticated={(u) => {
              setCurrentUser(u);
              const target = pendingView ?? defaultViewForRole(u.role);
              setPendingView(null);
              setCurrentView(isViewAllowed(target, u) ? target : defaultViewForRole(u.role));
            }}
          />
        )}
        {effectiveView === "seller-home" && currentUser?.role === "seller" && (
          <SellerHomeView
            user={currentUser}
            activeListings={activeListingsCount}
            pendingSales={pendingSalesCount}
            onNavigate={goToView}
          />
        )}
        {effectiveView === "profile" && currentUser && (
          <ProfileView user={currentUser} onUpdateUser={handleProfileUpdate} />
        )}
        {effectiveView === "create-listing" && currentUser?.role === "seller" && (
          <CreateListingView
            currentUser={currentUser}
            prefill={listingPrefill}
            onCreate={handleCreateListing}
            onGoToMyListings={() => goToView("my-listings")}
            onViewInMarketplace={openProduct}
            onGoToMarketplace={() => goToView("seller-home")}
          />
        )}
        {effectiveView === "my-listings" && currentUser?.role === "seller" && (
          <MyListingsView
            listings={myListings}
            onUpdate={handleUpdateListing}
            onDeactivate={handleDeactivateListing}
            onGoCreate={() => goToView("create-listing")}
            onOpenProduct={openProduct}
          />
        )}
        {effectiveView === "sales-panel" && currentUser?.role === "seller" && (
          <SalesPanelView
            transactions={visibleTransactions}
            products={allProducts}
            currentUser={currentUser}
            onMarkShipped={handleMarkShipped}
            onOpenProduct={openProduct}
          />
        )}
        {effectiveView === "forum" && (
          <ForumView
            threads={threads}
            requests={requests}
            currentUser={currentUser}
            onAddThread={handleAddThread}
            onAddRequest={handleAddRequest}
            onUpvote={handleUpvote}
            onOfferHardware={(request) => {
              if (currentUser?.role !== "seller") {
                setPurchaseNotice("Solo vendedores pueden publicar ofertas.");
                return;
              }
              setListingPrefill({
                title: `Oferta: ${request.title}`,
                description: request.description,
                category: reqCategory(request),
                price: request.budgetMax > 0 ? String(request.budgetMax) : "",
              });
              goToView("create-listing");
            }}
          />
        )}
        {effectiveView === "demand" && (
          <DemandView
            items={demand}
            currentUser={currentUser}
            onPublishCategory={(category, label) => {
              if (currentUser?.role !== "seller") {
                setPurchaseNotice("Inicia sesión como vendedor para publicar.");
                goToView("auth");
                return;
              }
              setListingPrefill({
                title: `Oferta: ${label}`,
                description: `Publicación orientada a la demanda actual de ${label}.`,
                category,
              });
              goToView("create-listing");
            }}
          />
        )}
        {effectiveView === "transactions" && currentUser && (
          <TransactionView
            transactions={visibleTransactions}
            products={allProducts}
            currentUser={currentUser}
            onMarkShipped={handleMarkShipped}
            onConfirmReceipt={handleConfirmReceipt}
            onVerifyTechnical={handleVerifyTechnical}
            onOpenDispute={handleOpenDispute}
            onSubmitReview={handleSubmitReview}
          />
        )}
      </main>

      {showBuyerChrome && (
        <>
          <ComparisonTray
            items={compareList}
            onRemove={toggleCompare}
            onClear={() => setCompareList([])}
            onOpenModal={() => setShowCompareModal(true)}
          />
          <ComparisonModal
            open={showCompareModal}
            onClose={() => setShowCompareModal(false)}
            items={compareList}
            onRemove={toggleCompare}
          />
        </>
      )}
    </div>
  );
}

function reqCategory(request: HardwareRequest): ProductCategory | undefined {
  const t = request.title.toLowerCase();
  if (t.includes("gpu")) return "GPU";
  if (t.includes("cpu") || t.includes("ryzen")) return "CPU";
  if (t.includes("ssd") || t.includes("nvme")) return "SSD";
  if (t.includes("ram") || t.includes("ddr")) return "RAM";
  if (t.includes("laptop")) return "Laptop";
  if (t.includes("motherboard") || t.includes("placa")) return "Motherboard";
  return undefined;
}
