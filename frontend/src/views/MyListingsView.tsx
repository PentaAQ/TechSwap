import { useState } from "react";
import { Edit2, Trash2, CheckCircle, AlertCircle, Plus, Package } from "lucide-react";
import type { Product } from "../types";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import { Input, Textarea } from "../components/ui/Input";
import { ProductImage } from "../components/ui/ProductImage";

interface MyListingsViewProps {
  listings: Product[];
  onUpdate: (p: Product) => void;
  onDeactivate: (id: string) => void;
  onGoCreate: () => void;
  onOpenProduct?: (p: Product) => void;
}

export function MyListingsView({
  listings,
  onUpdate,
  onDeactivate,
  onGoCreate,
  onOpenProduct,
}: MyListingsViewProps) {
  const [editTarget, setEditTarget] = useState<Product | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const openEdit = (p: Product) => {
    setEditTarget(p);
    setEditTitle(p.title);
    setEditPrice(String(p.price));
    setEditDescription(p.description);
  };

  const saveEdit = () => {
    if (!editTarget) return;
    onUpdate({
      ...editTarget,
      title: editTitle,
      price: Number(editPrice),
      description: editDescription,
    });
    setEditTarget(null);
  };

  const totalValue = listings.reduce((s, p) => s + p.price, 0);
  const activeCount = listings.filter((p) => p.active).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Mis publicaciones</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Gestiona y actualiza tu catálogo de hardware.
          </p>
        </div>
        <Button onClick={onGoCreate} leftIcon={<Plus size={14} />}>
          Publicar artículo
        </Button>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard
          label="Publicaciones activas"
          value={activeCount}
          suffix={`/ ${listings.length}`}
          accent="emerald"
        />
        <StatCard
          label="Valor del catálogo"
          value={`$${totalValue.toLocaleString()}`}
          accent="cyan"
        />
        <StatCard
          label="Categorías"
          value={new Set(listings.map((p) => p.category)).size}
          accent="violet"
        />
      </div>

      {listings.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-800 text-center">
          <Package size={24} className="text-zinc-600" />
          <p className="text-sm text-zinc-400">Aún no tienes publicaciones.</p>
          <Button variant="outline" size="sm" onClick={onGoCreate}>
            Crea tu primera publicación
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/50">
                <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-zinc-500">
                  Artículo
                </th>
                <th className="hidden px-4 py-3 text-left text-xs uppercase tracking-wider text-zinc-500 sm:table-cell">
                  Categoría
                </th>
                <th className="px-4 py-3 text-right text-xs uppercase tracking-wider text-zinc-500">
                  Precio
                </th>
                <th className="hidden px-4 py-3 text-center text-xs uppercase tracking-wider text-zinc-500 md:table-cell">
                  Estado
                </th>
                <th className="px-4 py-3 text-right text-xs uppercase tracking-wider text-zinc-500">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {listings.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-zinc-900 transition-colors hover:bg-zinc-900/30"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ProductImage
                        src={p.thumbnailUrl}
                        alt={p.title}
                        category={p.category}
                        className="h-10 w-14 flex-shrink-0 rounded object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onOpenProduct?.(p)}
                        className="line-clamp-2 text-left font-medium text-zinc-100 hover:text-emerald-300"
                      >
                        {p.title}
                      </button>
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 sm:table-cell">
                    <Badge variant="outline">
                      <span className="font-mono">{p.category}</span>
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-400">
                    ${p.price}
                  </td>
                  <td className="hidden px-4 py-3 text-center md:table-cell">
                    {p.active ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle size={12} /> Activo
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-zinc-500">
                        <AlertCircle size={12} /> Inactivo
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(p)}
                        className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                        aria-label="Editar"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => onDeactivate(p.id)}
                        className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-rose-400"
                        aria-label="Desactivar"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={!!editTarget}
        onClose={() => setEditTarget(null)}
        title="Editar publicación"
      >
        <div className="space-y-4">
          <Input
            label="Título"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
          />
          <Input
            label="Precio (USD)"
            type="number"
            value={editPrice}
            onChange={(e) => setEditPrice(e.target.value)}
          />
          <Textarea
            label="Descripción"
            rows={3}
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
          />
          <div className="flex gap-2 pt-1">
            <Button
              variant="outline"
              fullWidth
              onClick={() => setEditTarget(null)}
            >
              Cancelar
            </Button>
            <Button fullWidth onClick={saveEdit}>
              Guardar cambios
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function StatCard({
  label,
  value,
  suffix,
  accent,
}: {
  label: string;
  value: string | number;
  suffix?: string;
  accent: "emerald" | "cyan" | "violet";
}) {
  const cls =
    accent === "emerald"
      ? "text-emerald-400"
      : accent === "cyan"
      ? "text-cyan-400"
      : "text-violet-400";
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 px-5 py-4">
      <p className="text-xs uppercase tracking-wider text-zinc-500">{label}</p>
      <p className={`mt-2 font-mono text-2xl font-bold ${cls}`}>
        {value}
        {suffix && (
          <span className="ml-1 text-sm font-normal text-zinc-500">{suffix}</span>
        )}
      </p>
    </div>
  );
}
