import type { Transaction, TransactionStatus, User } from "../types";

export const TX_PIPELINE: TransactionStatus[] = [
  "Escrow Held",
  "Shipped",
  "Delivered",
  "Verification Passed",
  "Released",
];

export const TX_STATUS_ES: Record<TransactionStatus, string> = {
  "Escrow Held": "Custodia retenida",
  Shipped: "Enviado",
  Delivered: "Entregado",
  "Verification Passed": "Verificación aprobada",
  Released: "Fondos liberados",
  Disputed: "Disputa abierta",
  Refunded: "Reembolsado",
};

function nowStr(): string {
  return new Date().toISOString().slice(0, 16).replace("T", " ");
}

function withStatus(
  tx: Transaction,
  status: TransactionStatus,
  stepPatch?: Partial<Record<TransactionStatus, string>>,
): Transaction {
  let steps = tx.steps;
  for (const [st, desc] of Object.entries(stepPatch ?? {})) {
    steps = steps.map((s) =>
      s.id === st
        ? { ...s, completedAt: nowStr(), ...(desc ? { description: desc } : {}) }
        : s,
    );
  }
  return { ...tx, currentStatus: status, steps };
}

export function createTransactionSteps(): Transaction["steps"] {
  return [
    {
      id: "Escrow Held",
      label: "Custodia retenida",
      description: "Fondos asegurados por la custodia de TechSwap.",
    },
    { id: "Shipped", label: "Enviado", description: "Pendiente de despacho del vendedor." },
    { id: "Delivered", label: "Entregado", description: "Pendiente de confirmación del comprador." },
    {
      id: "Verification Passed",
      label: "Verificación técnica",
      description: "Ventana de verificación de 30s para el comprador.",
    },
    { id: "Released", label: "Fondos liberados", description: "Pendiente." },
  ];
}

export function markShipped(tx: Transaction, trackingCode: string): Transaction {
  if (tx.currentStatus !== "Escrow Held") return tx;
  return {
    ...withStatus(tx, "Shipped", {
      "Escrow Held": "Pago retenido en custodia.",
      Shipped: `Enviado · seguimiento ${trackingCode}`,
    }),
    trackingCode,
  };
}

export function confirmReceipt(tx: Transaction): Transaction {
  if (tx.currentStatus !== "Shipped") return tx;
  return withStatus(tx, "Delivered", {
    Shipped: "Producto en tránsito.",
    Delivered: "Comprador confirmó la recepción.",
  });
}

export function verificationSecondsRemaining(tx: Transaction): number {
  if (tx.currentStatus !== "Delivered") return 0;
  if (tx.verificationDeadline) {
    const deadlineMs = Date.parse(tx.verificationDeadline);
    if (!Number.isNaN(deadlineMs)) {
      return Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
    }
  }
  if (typeof tx.verificationSecondsRemaining === "number") {
    return tx.verificationSecondsRemaining;
  }
  return 0;
}

export function verifyTechnical(tx: Transaction): Transaction {
  if (tx.currentStatus !== "Delivered") return tx;
  return withStatus(tx, "Released", {
    "Verification Passed": "Verificación técnica completada.",
    Released: "Fondos liberados al vendedor.",
  });
}

export function openDispute(tx: Transaction, reason: string): Transaction {
  if (tx.currentStatus !== "Delivered") return tx;
  return {
    ...tx,
    currentStatus: "Disputed",
    disputeReason: reason,
    steps: [
      ...tx.steps,
      {
        id: "Disputed",
        label: "Disputa",
        description: reason,
        completedAt: nowStr(),
      },
    ],
  };
}

export function processRefund(tx: Transaction): Transaction {
  if (tx.currentStatus !== "Disputed") return tx;
  return {
    ...tx,
    currentStatus: "Refunded",
    steps: [
      ...tx.steps,
      {
        id: "Refunded",
        label: "Reembolso",
        description: "Reembolso completo al comprador.",
        completedAt: nowStr(),
      },
    ],
  };
}

export function markReviewSubmitted(tx: Transaction): Transaction {
  return { ...tx, reviewSubmitted: true };
}

export function isActiveSale(tx: Transaction): boolean {
  return tx.currentStatus !== "Released" && tx.currentStatus !== "Refunded";
}

export function canBuyerAct(tx: Transaction, user: User | null): boolean {
  return user?.role === "buyer" && tx.buyerUsername === user.username;
}

export function canSellerAct(tx: Transaction, user: User | null): boolean {
  return user?.role === "seller" && tx.sellerUsername === user.username;
}
