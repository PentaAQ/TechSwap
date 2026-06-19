import { useState } from "react";
import { Truck, PackageCheck } from "lucide-react";
import type { Product, ProductCategory, Transaction, User } from "../types";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { ProductImage } from "../components/ui/ProductImage";
import { TX_STATUS_ES, isActiveSale } from "../utils/transactions";

interface Props {
  transactions: Transaction[];
  products: Product[];
  currentUser: User;
  onMarkShipped: (txId: string, trackingCode: string) => void;
  onOpenProduct: (product: Product) => void;
}

export function SalesPanelView({
  transactions,
  products,
  currentUser,
  onMarkShipped,
  onOpenProduct,
}: Props) {
  const [trackingByTx, setTrackingByTx] = useState<Record<string, string>>({});
  const sales = transactions.filter((tx) => tx.sellerUsername === currentUser.username);
  const activeSales = sales.filter(isActiveSale);

  const categoryFor = (productId: string): ProductCategory =>
    products.find((p) => p.id === productId)?.category ?? "Laptop";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-zinc-100">Panel de ventas</h1>
      <p className="mt-1 text-sm text-zinc-400">Gestiona envíos cuando se genera una venta.</p>

      {activeSales.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-zinc-800 py-16 text-center">
          <PackageCheck size={32} className="text-zinc-600" />
          <p className="mt-4 text-sm text-zinc-300">Aún no hay ventas activas</p>
          <p className="mt-1 text-xs text-zinc-500">
            Permanece en este panel; cuando un comprador pague, la venta aparecerá aquí.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {activeSales.map((tx) => {
            const product = products.find((p) => p.id === tx.productId);
            return (
              <article key={tx.id} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
                <div className="flex gap-3">
                  <ProductImage
                    src={tx.productThumbnailUrl}
                    alt={tx.productTitle}
                    category={categoryFor(tx.productId)}
                    className="h-14 w-20 rounded object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-zinc-100">{tx.productTitle}</p>
                    <div className="mt-1 flex gap-2 text-xs">
                      <span className="font-mono text-emerald-400">${tx.amount}</span>
                      <Badge variant="amber">{TX_STATUS_ES[tx.currentStatus]}</Badge>
                    </div>
                  </div>
                </div>
                {tx.currentStatus === "Escrow Held" && (
                  <div className="mt-4 space-y-2 border-t border-zinc-800 pt-4">
                    <Input
                      label="Código de seguimiento"
                      value={trackingByTx[tx.id] ?? ""}
                      onChange={(e) =>
                        setTrackingByTx((p) => ({ ...p, [tx.id]: e.target.value }))
                      }
                    />
                    <Button
                      size="sm"
                      leftIcon={<Truck size={14} />}
                      disabled={!(trackingByTx[tx.id] ?? "").trim()}
                      onClick={() => onMarkShipped(tx.id, trackingByTx[tx.id]!.trim())}
                    >
                      Marcar como enviado
                    </Button>
                  </div>
                )}
                {tx.currentStatus === "Shipped" && (
                  <p className="mt-3 text-xs text-zinc-500">
                    Seguimiento: <span className="font-mono">{tx.trackingCode}</span>
                  </p>
                )}
                {product && (
                  <button
                    type="button"
                    onClick={() => onOpenProduct(product)}
                    className="mt-2 text-xs text-emerald-400"
                  >
                    Ver publicación →
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
