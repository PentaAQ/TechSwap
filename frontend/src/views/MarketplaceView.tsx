import { useMemo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { FilterSidebar, type MarketplaceFilters } from "../components/marketplace/FilterSidebar";
import { ProductCard } from "../components/marketplace/ProductCard";
import type { Product } from "../types";
import { filterProducts } from "../utils/techTags";

interface MarketplaceViewProps {
  products: Product[];
  searchQuery: string;
  onOpenProduct: (p: Product) => void;
  onToggleCompare: (p: Product) => void;
  compareList: Product[];
}

const SORTS = [
  { label: "Más reciente", value: "newest" },
  { label: "Precio ↑", value: "price_asc" },
  { label: "Precio ↓", value: "price_desc" },
  { label: "Confianza", value: "trust" },
] as const;

export function MarketplaceView({
  products,
  searchQuery,
  onOpenProduct,
  onToggleCompare,
  compareList,
}: MarketplaceViewProps) {
  const [filters, setFilters] = useState<MarketplaceFilters>({
    category: "All",
    priceMin: 0,
    priceMax: 3000,
    condition: "Any",
  });
  const [sort, setSort] = useState<(typeof SORTS)[number]["value"]>("newest");
  const [mobileOpen, setMobileOpen] = useState(false);

  const filtered = useMemo(() => {
    const out = filterProducts(products, {
      query: searchQuery,
      category: filters.category,
      priceMin: filters.priceMin,
      priceMax: filters.priceMax,
      condition: filters.condition,
      minRamGb: filters.minRamGb,
      minVramGb: filters.minVramGb,
      cpuFamily: filters.cpuFamily,
      ramType: filters.ramType,
      minBatteryHealth: filters.minBatteryHealth,
      minReadSpeed: filters.minReadSpeed,
      maxTbwUsedPct: filters.maxTbwUsedPct,
      minRamSpeedMhz: filters.minRamSpeedMhz,
      socket: filters.socket,
      chipset: filters.chipset,
    });
    return [...out].sort((a, b) => {
      switch (sort) {
        case "price_asc":
          return a.price - b.price;
        case "price_desc":
          return b.price - a.price;
        case "trust":
          return b.seller.technicalTrustScore - a.seller.technicalTrustScore;
        case "newest":
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
  }, [products, searchQuery, filters, sort]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
            Mercado
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Hardware de segunda mano validado para desarrolladores. Evidencia diagnóstica requerida.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-1.5 text-sm text-zinc-300 lg:hidden"
          >
            <SlidersHorizontal size={14} />
            Filtros
          </button>
          <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900/60 p-1 text-xs">
            {SORTS.map((s) => (
              <button
                key={s.value}
                onClick={() => setSort(s.value)}
                className={`rounded-md px-2 py-1 transition-colors ${
                  sort === s.value
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
        <div className="hidden lg:block">
          <FilterSidebar
            filters={filters}
            onChange={setFilters}
            resultCount={filtered.length}
          />
        </div>

        <section>
          {filtered.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 text-center">
              <p className="text-sm text-zinc-400">Sin publicaciones coincidentes.</p>
              <p className="mt-1 text-xs text-zinc-600">
                Intenta ampliar los filtros o limpia la búsqueda.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onOpen={onOpenProduct}
                  onToggleCompare={onToggleCompare}
                  inCompare={compareList.some((c) => c.id === p.id)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-slate-950/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="ml-auto h-full w-80 overflow-y-auto border-l border-zinc-800 bg-zinc-950 p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-100">Filtros</h3>
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800"
              >
                <X size={16} />
              </button>
            </div>
            <FilterSidebar
              filters={filters}
              onChange={setFilters}
              resultCount={filtered.length}
            />
          </div>
        </div>
      )}
    </div>
  );
}
