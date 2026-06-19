import { TrendingUp, Flame, Package } from "lucide-react";
import type { DemandItem, ProductCategory, User } from "../types";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";

interface DemandViewProps {
  items: DemandItem[];
  currentUser: User | null;
  onPublishCategory: (category: ProductCategory, label: string) => void;
}

function mapDemandCategory(item: DemandItem): ProductCategory {
  if (item.category === "Storage") return "SSD";
  if (item.category === "Memory") return "RAM";
  return item.category as ProductCategory;
}

export function DemandView({ items, currentUser, onPublishCategory }: DemandViewProps) {
  const isSeller = currentUser?.role === "seller";
  const sorted = [...items].sort((a, b) => b.demandScore - a.demandScore);
  const max = sorted[0]?.demandScore ?? 100;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <header className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Demanda del mercado</h1>
          <p className="mt-1 text-sm text-zinc-400">
            {isSeller
              ? "Publica lo que más buscan los desarrolladores ahora mismo"
              : "Lo que los desarrolladores buscan ahora mismo"}
          </p>
        </div>
        <Badge variant="amber" icon={<Flame size={11} />}>
          Tiempo real
        </Badge>
      </header>

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Artículos monitoreados"
          value={items.length}
          accent="emerald"
        />
        <StatCard
          label="Promedio de escasez"
          value={`${Math.round(items.reduce((s, i) => s + i.scarcityScore, 0) / items.length)}%`}
          accent="amber"
        />
        <StatCard
          label="Precio promedio de mercado"
          value={`$${Math.round(items.reduce((s, i) => s + i.avgPriceUsd, 0) / items.length).toLocaleString()}`}
          accent="cyan"
        />
      </div>

      <div className="mb-3 flex items-center justify-between text-xs text-zinc-500">
        <span className="flex items-center gap-1">
          <TrendingUp size={11} /> Ordenado por puntuación de demanda
        </span>
        <span className="font-mono">
          última actualización: hoy
        </span>
      </div>

      <div className="space-y-3">
        {sorted.map((item, rank) => {
          const barWidth = Math.round((item.demandScore / max) * 100);
          const hot = item.demandScore >= max * 0.8;
          const rising = item.demandScore >= max * 0.5;

          return (
            <article
              key={item.id}
              className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40"
            >
              <div className="relative px-5 py-4">
                <div
                  className="absolute inset-y-0 left-0 rounded-l-xl transition-all duration-700"
                  style={{
                    width: `${barWidth}%`,
                    background: hot
                      ? "linear-gradient(to right, rgba(251,146,60,0.08), transparent)"
                      : rising
                      ? "linear-gradient(to right, rgba(52,211,153,0.06), transparent)"
                      : "linear-gradient(to right, rgba(99,102,241,0.06), transparent)",
                  }}
                />
                <div className="relative flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex-shrink-0 font-mono text-xs text-zinc-600">
                      #{String(rank + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-zinc-100">
                          {item.label}
                        </h3>
                        {hot && (
                          <Badge variant="amber" icon={<Flame size={9} />}>
                            Demanda alta
                          </Badge>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-zinc-400">
                        <span className="font-mono text-emerald-400">
                          ${item.avgPriceUsd}
                        </span>
                        <span>·</span>
                        <span>
                          Escasez:{" "}
                          <span
                            className={
                              item.scarcityScore > 70 ? "text-amber-400" : "text-zinc-300"
                            }
                          >
                            {item.scarcityScore}%
                          </span>
                        </span>
                        <span>·</span>
                        <span>
                          Crecimiento semanal:{" "}
                          <span
                            className={
                              item.weeklyGrowthPct > 0
                                ? "text-emerald-400"
                                : "text-rose-400"
                            }
                          >
                            {item.weeklyGrowthPct > 0 ? "+" : ""}
                            {item.weeklyGrowthPct}%
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <p className="font-mono text-xl font-bold text-zinc-100">
                      {item.demandScore}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                      puntuación
                    </p>
                  </div>
                </div>

                <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      hot
                        ? "bg-amber-400"
                        : rising
                        ? "bg-emerald-400"
                        : "bg-indigo-400"
                    }`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
                {isSeller && (
                  <div className="relative mt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Package size={12} />}
                      onClick={() => onPublishCategory(mapDemandCategory(item), item.label)}
                    >
                      Publicar en esta categoría
                    </Button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-8 rounded-xl border border-zinc-800 bg-zinc-900/30 p-5">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-zinc-200">
          <TrendingUp size={14} className="text-emerald-400" /> Tendencias actuales
        </h3>
        <p className="text-xs leading-relaxed text-zinc-400">
          Las GPUs para inferencia LLM e IA siguen siendo los artículos más buscados esta
          semana. Los portátiles compatibles con Linux se han disparado un 34% en solicitudes.
          Se espera que la escasez de DDR5 de alta frecuencia aumente las primas de reventa en los próximos 30 días.
        </p>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent: "emerald" | "cyan" | "amber";
}) {
  const cls =
    accent === "emerald"
      ? "text-emerald-400"
      : accent === "cyan"
      ? "text-cyan-400"
      : "text-amber-400";
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 px-5 py-4">
      <p className="text-xs uppercase tracking-wider text-zinc-500">{label}</p>
      <p className={`mt-2 font-mono text-2xl font-bold ${cls}`}>{value}</p>
    </div>
  );
}
