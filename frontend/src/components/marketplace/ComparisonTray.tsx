import { GitCompare, X } from "lucide-react";
import type { Product } from "../../types";
import { Button } from "../ui/Button";
import { ProductImage } from "../ui/ProductImage";

interface Props {
  items: Product[];
  onRemove: (p: Product) => void;
  onClear: () => void;
  onOpenModal: () => void;
}

export function ComparisonTray({ items, onRemove, onClear, onOpenModal }: Props) {
  if (items.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-30 -translate-x-1/2 transform animate-in">
      <div className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/90 px-3 py-2 shadow-2xl shadow-cyan-500/10 backdrop-blur">
        <div className="flex items-center gap-2 px-1 text-xs text-zinc-300">
          <GitCompare size={14} className="text-cyan-400" />
          <span className="font-mono font-semibold text-cyan-300">
            {items.length}
          </span>
          de 2 para comparar
        </div>
        <div className="hidden gap-2 sm:flex">
          {items.map((p) => (
            <button
              key={p.id}
              onClick={() => onRemove(p)}
              className="group relative h-9 w-9 overflow-hidden rounded-md border border-zinc-800"
            >
              <ProductImage
                src={p.thumbnailUrl}
                alt={p.title}
                category={p.category}
                className="h-full w-full object-cover"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-slate-950/80 opacity-0 transition-opacity group-hover:opacity-100">
                <X size={12} className="text-rose-400" />
              </span>
            </button>
          ))}
        </div>
        <Button variant="ghost" size="sm" onClick={onClear}>
          Limpiar
        </Button>
        <Button size="sm" onClick={onOpenModal}>
          Comparar {items.length}
        </Button>
      </div>
    </div>
  );
}
