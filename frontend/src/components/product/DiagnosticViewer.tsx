import { useState } from "react";
import { ScanLine, X } from "lucide-react";
import type { DiagnosticScreenshot, ProductCategory } from "../../types";
import { ProductImage } from "../ui/ProductImage";

interface Props {
  screenshots: DiagnosticScreenshot[];
  category?: ProductCategory;
}

export function DiagnosticViewer({ screenshots, category = "Laptop" }: Props) {
  const [active, setActive] = useState<DiagnosticScreenshot | null>(null);

  if (screenshots.length === 0) return null;

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40">
      <header className="flex items-center justify-between border-b border-zinc-800 px-5 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/30">
            <ScanLine size={14} />
          </div>
          <h3 className="text-sm font-semibold text-zinc-100">Evidencia Técnica</h3>
        </div>
        <span className="font-mono text-[11px] text-zinc-500">
          {screenshots.length} {screenshots.length === 1 ? "informe" : "informes"}
        </span>
      </header>
      <div className="flex gap-3 overflow-x-auto px-5 py-4">
        {screenshots.map((s) => (
          <button
            key={s.id}
            onClick={() => setActive(s)}
            className="group w-56 flex-shrink-0 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 text-left transition-colors hover:border-cyan-500/40"
          >
            <div className="aspect-[16/10] w-full overflow-hidden bg-zinc-900">
              <ProductImage
                src={s.imageUrl}
                alt={s.caption}
                category={category}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.05]"
              />
            </div>
            <div className="px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">
                {s.tool}
              </p>
              <p className="mt-0.5 text-xs leading-snug text-zinc-300 line-clamp-2">
                {s.caption}
              </p>
            </div>
          </button>
        ))}
      </div>

      {active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm animate-in"
          onClick={() => setActive(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActive(null)}
              className="absolute right-3 top-3 z-10 rounded-md bg-zinc-900/80 p-1.5 text-zinc-300 backdrop-blur hover:bg-zinc-800"
              aria-label="Cerrar"
            >
              <X size={16} />
            </button>
            <ProductImage
              src={active.imageUrl}
              alt={active.caption}
              category={category}
              className="w-full"
            />
            <div className="border-t border-zinc-800 px-5 py-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">
                {active.tool}
              </p>
              <p className="mt-1 text-sm text-zinc-200">{active.caption}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
