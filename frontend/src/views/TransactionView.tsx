import { useEffect, useState } from "react";
import {
  PackageCheck,
  ShieldCheck,
  ChevronRight,
  CheckCircle,
  Clock,
  Truck,
  ScanLine,
  Unlock,
  AlertTriangle,
  MessageSquare,
} from "lucide-react";
import type { Product, ProductCategory, Transaction, TransactionStatus, User } from "../types";
import { Badge } from "../components/ui/Badge";
import { ProductImage } from "../components/ui/ProductImage";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import {
  TX_PIPELINE,
  TX_STATUS_ES,
  canBuyerAct,
  canSellerAct,
  verificationSecondsRemaining,
} from "../utils/transactions";
import { ReviewFormModal, type ReviewFormData } from "../components/product/ReviewFormModal";

interface Props {
  transactions: Transaction[];
  products: Product[];
  currentUser: User | null;
  onMarkShipped: (txId: string, trackingCode: string) => void;
  onConfirmReceipt: (txId: string) => void;
  onVerifyTechnical: (txId: string) => void;
  onOpenDispute: (txId: string, reason: string) => void;
  onSubmitReview: (txId: string, data: ReviewFormData) => void;
}

const STATUS_ICON: Record<TransactionStatus, React.ReactNode> = {
  "Escrow Held": <ShieldCheck size={13} />,
  Shipped: <Truck size={13} />,
  Delivered: <PackageCheck size={13} />,
  "Verification Passed": <ScanLine size={13} />,
  Released: <Unlock size={13} />,
  Disputed: <AlertTriangle size={13} />,
  Refunded: <ShieldCheck size={13} />,
};

export function TransactionView({
  transactions,
  products,
  currentUser,
  onMarkShipped,
  onConfirmReceipt,
  onVerifyTechnical,
  onOpenDispute,
  onSubmitReview,
}: Props) {
  const [expanded, setExpanded] = useState<string | null>(transactions[0]?.id ?? null);
  const [trackingCode, setTrackingCode] = useState("");
  const [disputeReason, setDisputeReason] = useState("");
  const [disputeTxId, setDisputeTxId] = useState<string | null>(null);
  const [reviewTxId, setReviewTxId] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const hasPending = transactions.some(
      (tx) => tx.currentStatus === "Delivered" && verificationSecondsRemaining(tx) > 0,
    );
    if (!hasPending) return;
    const id = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, [transactions, tick]);

  const categoryFor = (productId: string): ProductCategory =>
    products.find((p) => p.id === productId)?.category ?? "Laptop";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-zinc-100">
        {currentUser?.role === "seller" ? "Seguimiento de ventas" : "Seguimiento de compras"}
      </h1>

      {transactions.length === 0 ? (
        <p className="mt-8 text-center text-sm text-zinc-500">Aún no hay transacciones.</p>
      ) : (
        <div className="mt-6 space-y-4">
          {transactions.map((tx) => {
            const isExpanded = expanded === tx.id;
            const pipelineIdx = TX_PIPELINE.indexOf(
              TX_PIPELINE.includes(tx.currentStatus as (typeof TX_PIPELINE)[number])
                ? (tx.currentStatus as (typeof TX_PIPELINE)[number])
                : "Escrow Held",
            );
            const isDone = tx.currentStatus === "Released" || tx.currentStatus === "Refunded";
            const secondsLeft = verificationSecondsRemaining(tx);

            return (
              <article key={tx.id} className="rounded-xl border border-zinc-800 bg-zinc-900/40">
                <button
                  type="button"
                  className="flex w-full items-center justify-between px-5 py-4"
                  onClick={() => setExpanded(isExpanded ? null : tx.id)}
                >
                  <div className="flex items-center gap-3">
                    <ProductImage
                      src={tx.productThumbnailUrl}
                      alt={tx.productTitle}
                      category={categoryFor(tx.productId)}
                      className="h-12 w-16 rounded object-cover"
                    />
                    <div className="text-left">
                      <p className="text-sm font-semibold text-zinc-100">{tx.productTitle}</p>
                      <Badge variant={isDone ? "emerald" : "amber"}>
                        {TX_STATUS_ES[tx.currentStatus]}
                      </Badge>
                    </div>
                  </div>
                  <ChevronRight size={16} className={isExpanded ? "rotate-90" : ""} />
                </button>

                {isExpanded && (
                  <div className="border-t border-zinc-800 px-5 py-5">
                    {tx.disputeReason && (
                      <p className="mb-3 text-xs text-rose-300">Disputa: {tx.disputeReason}</p>
                    )}
                    <ol className="relative mb-5 ml-3 space-y-4 border-l border-zinc-800 pl-5">
                      {TX_PIPELINE.map((status, i) => {
                        const done = i < pipelineIdx || isDone;
                        const active = tx.currentStatus === status;
                        const step = tx.steps.find((s) => s.id === status);
                        return (
                          <li key={status} className="relative text-sm">
                            <span
                              className={`absolute -left-[28px] flex h-5 w-5 items-center justify-center rounded-full ${
                                done ? "bg-emerald-500 text-slate-950" : "bg-zinc-900 text-zinc-600"
                              }`}
                            >
                              {done ? <CheckCircle size={11} /> : active ? <Clock size={11} /> : STATUS_ICON[status]}
                            </span>
                            <p className={active ? "text-amber-300" : "text-zinc-400"}>
                              {TX_STATUS_ES[status]}
                            </p>
                            {step?.description && (
                              <p className="text-xs text-zinc-500">{step.description}</p>
                            )}
                          </li>
                        );
                      })}
                    </ol>

                    <div className="flex flex-wrap gap-2">
                      {canSellerAct(tx, currentUser) && tx.currentStatus === "Escrow Held" && (
                        <>
                          <input
                            type="text"
                            placeholder="Código de seguimiento"
                            value={trackingCode}
                            onChange={(e) => setTrackingCode(e.target.value)}
                            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-sm"
                          />
                          <Button
                            size="sm"
                            onClick={() => {
                              if (!trackingCode.trim()) return;
                              onMarkShipped(tx.id, trackingCode.trim());
                              setTrackingCode("");
                            }}
                          >
                            Marcar enviado
                          </Button>
                        </>
                      )}
                      {canBuyerAct(tx, currentUser) && tx.currentStatus === "Shipped" && (
                        <Button size="sm" onClick={() => onConfirmReceipt(tx.id)}>
                          Confirmar recepción
                        </Button>
                      )}
                      {canBuyerAct(tx, currentUser) && tx.currentStatus === "Delivered" && (
                        <>
                          <p className="w-full text-xs text-amber-200">
                            {secondsLeft > 0
                              ? `Verificación técnica disponible en ${secondsLeft}s…`
                              : "Ventana de verificación lista. Confirma que el hardware coincide con lo publicado."}
                          </p>
                          <Button
                            size="sm"
                            disabled={secondsLeft > 0}
                            onClick={() => onVerifyTechnical(tx.id)}
                          >
                            Confirmar verificación técnica
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setDisputeTxId(tx.id)}>
                            Abrir disputa
                          </Button>
                        </>
                      )}
                      {canBuyerAct(tx, currentUser) &&
                        tx.currentStatus === "Released" &&
                        !tx.reviewSubmitted && (
                          <Button
                            size="sm"
                            variant="outline"
                            leftIcon={<MessageSquare size={12} />}
                            onClick={() => setReviewTxId(tx.id)}
                          >
                            Dejar reseña
                          </Button>
                        )}
                      {tx.currentStatus === "Refunded" && (
                        <p className="text-xs text-emerald-400">Reembolso completado.</p>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Modal open={disputeTxId !== null} onClose={() => setDisputeTxId(null)} title="Disputa / Reembolso">
        <textarea
          value={disputeReason}
          onChange={(e) => setDisputeReason(e.target.value)}
          rows={3}
          className="mb-4 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
          placeholder="Motivo de la disputa..."
        />
        <Button
          fullWidth
          disabled={disputeReason.trim().length < 5}
          onClick={() => {
            if (disputeTxId) onOpenDispute(disputeTxId, disputeReason.trim());
            setDisputeTxId(null);
            setDisputeReason("");
          }}
        >
          Abrir disputa
        </Button>
      </Modal>

      <ReviewFormModal
        open={reviewTxId !== null}
        productTitle={transactions.find((t) => t.id === reviewTxId)?.productTitle ?? ""}
        onClose={() => setReviewTxId(null)}
        onSubmit={(data) => {
          if (reviewTxId) onSubmitReview(reviewTxId, data);
          setReviewTxId(null);
        }}
      />
    </div>
  );
}
