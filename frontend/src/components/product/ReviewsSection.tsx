import { Star, MessageSquare } from "lucide-react";
import type { Review } from "../../types";

interface Props {
  reviews: Review[];
}

export function ReviewsSection({ reviews }: Props) {
  const avg =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;
  const avgPerf =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.performanceScore, 0) / reviews.length
      : 0;
  const avgAcc =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.accuracyScore, 0) / reviews.length
      : 0;

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40">
      <header className="flex items-center justify-between border-b border-zinc-800 px-5 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/30">
            <MessageSquare size={14} />
          </div>
          <h3 className="text-sm font-semibold text-zinc-100">Reseñas Técnicas</h3>
        </div>
        {reviews.length > 0 && (
          <div className="flex items-center gap-3 text-xs">
            <Stat label="Calificación" value={avg.toFixed(1)} accent="emerald" />
            <Stat label="Rendimiento" value={avgPerf.toFixed(1)} accent="cyan" />
            <Stat label="Precisión" value={avgAcc.toFixed(1)} accent="violet" />
          </div>
        )}
      </header>
      <div className="divide-y divide-zinc-900">
        {reviews.length === 0 ? (
          <p className="px-5 py-6 text-center text-sm text-zinc-500">
            Aún no hay reseñas. Sé el primero en evaluar técnicamente.
          </p>
        ) : (
          reviews.map((r) => (
            <article key={r.id} className="px-5 py-4">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono text-sm font-medium text-zinc-100">
                  @{r.reviewerUsername}
                </span>
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      size={11}
                      className={
                        i < r.rating
                          ? "fill-emerald-400 text-emerald-400"
                          : "text-zinc-700"
                      }
                    />
                  ))}
                </div>
              </div>
              <p className="mb-2 text-xs text-zinc-500">{r.date}</p>
              <p className="text-sm leading-relaxed text-zinc-300">{r.comment}</p>
              <div className="mt-3 flex gap-3 text-[11px] font-mono text-zinc-500">
                <span>
                  Rendimiento:{" "}
                  <span className="text-cyan-400">{r.performanceScore}/5</span>
                </span>
                <span>
                  Precisión:{" "}
                  <span className="text-violet-400">{r.accuracyScore}/5</span>
                </span>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: "emerald" | "cyan" | "violet";
}) {
  const cls =
    accent === "emerald"
      ? "text-emerald-400"
      : accent === "cyan"
      ? "text-cyan-400"
      : "text-violet-400";
  return (
    <div className="text-right">
      <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <p className={`font-mono text-sm font-bold ${cls}`}>{value}</p>
    </div>
  );
}
