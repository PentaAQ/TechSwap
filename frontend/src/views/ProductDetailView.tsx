import { useState } from "react";
import {
  ArrowLeft,
  ShieldCheck,
  GitCompare,
  ShoppingCart,
  Sparkles,
  Star,
  BadgeCheck,
  Lock,
  Eye,
  EyeOff,
} from "lucide-react";
import type { Product, User } from "../types";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { getPurchaseBlockReason } from "../utils/purchase";
import {
  PerformanceSpecsBlock,
  PhysicalConditionBlock,
} from "../components/product/TechSpecsBlock";
import { DiagnosticViewer } from "../components/product/DiagnosticViewer";
import { HardwareTimeline } from "../components/product/HardwareTimeline";
import { ReviewsSection } from "../components/product/ReviewsSection";
import { Modal } from "../components/ui/Modal";
import { ProductImage } from "../components/ui/ProductImage";
import { useDetailMode } from "../hooks/useDetailMode";

const TRUST_BADGE_ES: Record<string, string> = {
  "Pro Tech": "Pro Tech",
  "Verified": "Verificado",
  "OG Builder": "Constructor OG",
  "Top Seller": "Mejor Vendedor",
};

interface Props {
  product: Product;
  currentUser: User | null;
  onBack: () => void;
  onToggleCompare: (p: Product) => void;
  inCompare: boolean;
  onPurchase: (p: Product) => void;
  onRequireAuth: () => void;
}

export function ProductDetailView({
  product,
  currentUser,
  onBack,
  onToggleCompare,
  inCompare,
  onPurchase,
  onRequireAuth,
}: Props) {
  const [activeImage, setActiveImage] = useState(
    product.galleryUrls[0] ?? product.thumbnailUrl,
  );
  const [checkoutStep, setCheckoutStep] = useState<0 | 1 | 2>(0);
  const [paymentApproved, setPaymentApproved] = useState<boolean | null>(null);
  const [showFullSpecs, setShowFullSpecs] = useState(false);
  const { isSimple, toggle } = useDetailMode();
  const seller = product.seller;
  const hasDiscount =
    product.originalPrice && product.originalPrice > product.price;
  const purchaseBlock = getPurchaseBlockReason(product, currentUser);
  const canBuy = purchaseBlock === null;

  const handleBuy = () => {
    if (purchaseBlock === "not_logged_in" || purchaseBlock === "wrong_role") {
      onRequireAuth();
      return;
    }
    if (!canBuy) return;
    setCheckoutStep(1);
    setPaymentApproved(null);
  };
  const closeCheckout = () => {
    setCheckoutStep(0);
    setPaymentApproved(null);
  };
  const confirmPurchase = () => {
    if (paymentApproved !== true) return;
    closeCheckout();
    onPurchase(product);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <button
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-emerald-300"
      >
        <ArrowLeft size={12} /> Volver al mercado
      </button>

      <div className="mb-4 flex justify-end">
        <Button
          variant="outline"
          size="sm"
          leftIcon={isSimple ? <Eye size={12} /> : <EyeOff size={12} />}
          onClick={toggle}
        >
          {isSimple ? "Modo avanzado" : "Modo simplificado"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <section>
          <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
            <ProductImage
              src={activeImage}
              alt={product.title}
              category={product.category}
              className="w-full aspect-[16/10] object-cover"
            />
          </div>
          {product.galleryUrls.length > 1 && (
            <div className="mt-3 flex gap-2">
              {product.galleryUrls.map((g) => (
                <button
                  key={g}
                  onClick={() => setActiveImage(g)}
                  className={`h-16 w-24 overflow-hidden rounded-md border ${
                    activeImage === g
                      ? "border-emerald-500/50 ring-1 ring-emerald-500/30"
                      : "border-zinc-800"
                  }`}
                >
                  <ProductImage
                    src={g}
                    alt="miniatura"
                    category={product.category}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col">
          <div className="flex items-center gap-2">
            <Badge variant="outline">
              <span className="font-mono">{product.category}</span>
            </Badge>
            <Badge variant="emerald">{product.condition}</Badge>
            {product.lifecycle.yearsOfUse < 1 && (
              <Badge variant="cyan">Casi nuevo</Badge>
            )}
            {purchaseBlock === "own_listing" && (
              <Badge variant="violet">Tu publicación</Badge>
            )}
            {(purchaseBlock === "inactive" || purchaseBlock === "out_of_stock") && (
              <Badge variant="outline">Agotado</Badge>
            )}
          </div>
          <h1 className="mt-3 text-balance text-2xl font-bold leading-tight text-zinc-100">
            {product.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            {product.description}
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {product.techTags.map((t) => (
              <Badge key={t} variant="cyan" icon={<Sparkles size={9} />}>
                {t}
              </Badge>
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
            <div className="flex items-end justify-between">
              <div>
                <span className="font-mono text-3xl font-bold text-emerald-400">
                  ${product.price}
                </span>
                {hasDiscount && (
                  <span className="ml-2 font-mono text-sm text-zinc-500 line-through">
                    ${product.originalPrice}
                  </span>
                )}
              </div>
              <Badge variant="outline">
                <Lock size={9} />{" "}
                <span className="font-mono">Custodia protegida</span>
              </Badge>
            </div>

            <div className="mt-4 flex gap-2">
              <Button
                fullWidth
                size="lg"
                leftIcon={<ShoppingCart size={14} />}
                onClick={handleBuy}
                disabled={!canBuy}
              >
                {purchaseBlock === "own_listing"
                  ? "Es tu publicación"
                  : purchaseBlock === "not_logged_in"
                  ? "Inicia sesión para comprar"
                  : purchaseBlock === "wrong_role"
                  ? "Solo compradores"
                  : !canBuy
                  ? "No disponible"
                  : "Comprar ahora"}
              </Button>
              <Button
                variant={inCompare ? "secondary" : "outline"}
                size="lg"
                onClick={() => onToggleCompare(product)}
                leftIcon={<GitCompare size={14} />}
              >
                {inCompare ? "En comparación" : "Comparar"}
              </Button>
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-200">
              <ShieldCheck size={16} className="flex-shrink-0 text-amber-400" />
              <p className="leading-snug">
                Los fondos serán retenidos en custodia de TechSwap hasta que confirmes la
                verificación técnica al recibir el producto.
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
            <div className="flex items-center gap-3">
              <img
                src={seller.avatarUrl}
                alt={seller.username}
                className="h-11 w-11 rounded-lg ring-1 ring-zinc-700"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-mono text-sm font-semibold text-zinc-100">
                    @{seller.username}
                  </p>
                  {seller.trustBadges.includes("Verified") && (
                    <BadgeCheck size={12} className="text-cyan-400" />
                  )}
                </div>
                <div className="mt-1 flex gap-3 text-[11px] text-zinc-400">
                  <span>
                    <span className="text-emerald-400">{seller.fulfillmentRatePct}%</span>{" "}
                    cumplimiento
                  </span>
                  <span>·</span>
                  <span>
                    <span className="text-rose-400">{seller.cancellationRatePct}%</span>{" "}
                    cancelación
                  </span>
                  <span>·</span>
                  <span>
                    Confianza{" "}
                    <span className="text-cyan-400">{seller.technicalTrustScore}</span>/100
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="font-mono text-base font-bold text-zinc-100">
                  {seller.totalSales}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                  ventas
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {seller.trustBadges.map((b) => (
                <Badge
                  key={b}
                  variant={
                    b === "Pro Tech"
                      ? "emerald"
                      : b === "Verified"
                      ? "cyan"
                      : b === "Top Seller"
                      ? "amber"
                      : "violet"
                  }
                  icon={<Star size={9} />}
                >
                  {TRUST_BADGE_ES[b] ?? b}
                </Badge>
              ))}
            </div>
          </div>
        </section>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        {isSimple && !showFullSpecs ? (
          <div className="col-span-full rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
            <h3 className="text-sm font-semibold text-zinc-100">Resumen técnico</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {product.techTags.map((t) => (
                <Badge key={t} variant="cyan" icon={<Sparkles size={9} />}>
                  {t}
                </Badge>
              ))}
            </div>
            <ul className="mt-4 space-y-2 text-sm text-zinc-300">
              {product.specs.performance.ramGb && (
                <li>RAM: {product.specs.performance.ramGb} GB</li>
              )}
              {product.specs.performance.gpu && <li>GPU: {product.specs.performance.gpu}</li>}
              {product.specs.performance.cpu && <li>CPU: {product.specs.performance.cpu}</li>}
              {product.specs.performance.storageGb && (
                <li>
                  Almacenamiento: {product.specs.performance.storageGb} GB{" "}
                  {product.specs.performance.storageType ?? ""}
                </li>
              )}
            </ul>
            {product.diagnosticScreenshots.length > 0 && (
              <Badge variant="emerald" className="mt-4">
                Evidencia diagnóstica verificada
              </Badge>
            )}
            <button
              type="button"
              onClick={() => setShowFullSpecs(true)}
              className="mt-4 text-xs text-emerald-400 hover:underline"
            >
              Ver specs completas
            </button>
          </div>
        ) : (
          <>
            <PerformanceSpecsBlock specs={product.specs.performance} />
            <PhysicalConditionBlock physical={product.specs.physical} />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_1fr]">
        {!isSimple || showFullSpecs ? (
          <>
            <DiagnosticViewer
              screenshots={product.diagnosticScreenshots}
              category={product.category}
            />
            <HardwareTimeline lifecycle={product.lifecycle} />
          </>
        ) : (
          <div className="col-span-full">
            <DiagnosticViewer
              screenshots={product.diagnosticScreenshots}
              category={product.category}
            />
          </div>
        )}
      </div>

      <div className="mt-6">
        <ReviewsSection reviews={product.reviews} />
      </div>

      <Modal
        open={checkoutStep > 0}
        onClose={closeCheckout}
        title={checkoutStep === 1 ? "Método de pago" : "¿Pago aprobado?"}
      >
        {checkoutStep === 1 && (
          <div className="space-y-4 text-sm">
            <p>
              Total: <span className="font-mono text-emerald-400">${product.price}</span>
            </p>
            <p className="text-xs text-amber-200">Pago simulado — custodia real de TechSwap</p>
            <div className="rounded-lg border border-zinc-800 p-3">Tarjeta demo ·••• 4242</div>
            <div className="flex gap-2">
              <Button variant="outline" fullWidth onClick={closeCheckout}>
                Cancelar
              </Button>
              <Button fullWidth onClick={() => setCheckoutStep(2)}>
                Continuar
              </Button>
            </div>
          </div>
        )}
        {checkoutStep === 2 && (
          <div className="space-y-4 text-sm">
            <div className="flex gap-2">
              <Button
                variant={paymentApproved === false ? "secondary" : "outline"}
                fullWidth
                onClick={() => setPaymentApproved(false)}
              >
                No
              </Button>
              <Button
                variant={paymentApproved === true ? "secondary" : "outline"}
                fullWidth
                onClick={() => setPaymentApproved(true)}
              >
                Sí — Aprobado
              </Button>
            </div>
            {paymentApproved === false && (
              <p className="text-xs text-rose-300">Pago rechazado. Vuelve e inténtalo de nuevo.</p>
            )}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setCheckoutStep(1)}>
                Volver
              </Button>
              <Button fullWidth disabled={paymentApproved !== true} onClick={confirmPurchase}>
                Confirmar y bloquear custodia
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
