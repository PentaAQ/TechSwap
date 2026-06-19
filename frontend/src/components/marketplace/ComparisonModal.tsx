import { X, Sparkles, Eye, EyeOff } from "lucide-react";
import type { Product } from "../../types";
import { Modal } from "../ui/Modal";
import { Badge } from "../ui/Badge";
import { ProductImage } from "../ui/ProductImage";
import { Button } from "../ui/Button";
import { useDetailMode } from "../../hooks/useDetailMode";

interface Row {
  label: string;
  getter: (p: Product) => number | string | undefined;
  higherIsBetter?: boolean;
  format?: (v: number | string) => string;
  numeric?: boolean;
}

const ROWS: Row[] = [
  { label: "Precio", getter: (p) => p.price, higherIsBetter: false, format: (v) => `$${v}`, numeric: true },
  { label: "Condición", getter: (p) => p.condition },
  { label: "CPU", getter: (p) => p.specs.performance.cpu },
  { label: "Núcleos", getter: (p) => p.specs.performance.cpuCores, higherIsBetter: true, numeric: true },
  { label: "Hilos", getter: (p) => p.specs.performance.cpuThreads, higherIsBetter: true, numeric: true },
  { label: "Velocidad boost", getter: (p) => p.specs.performance.cpuBoostGhz, higherIsBetter: true, format: (v) => `${v} GHz`, numeric: true },
  { label: "GPU", getter: (p) => p.specs.performance.gpu },
  { label: "VRAM", getter: (p) => p.specs.performance.vramGb, higherIsBetter: true, format: (v) => `${v} GB`, numeric: true },
  { label: "RAM", getter: (p) => p.specs.performance.ramGb, higherIsBetter: true, format: (v) => `${v} GB`, numeric: true },
  { label: "Velocidad RAM", getter: (p) => p.specs.performance.ramSpeedMhz, higherIsBetter: true, format: (v) => `${v} MT/s`, numeric: true },
  { label: "Socket", getter: (p) => p.specs.performance.socket ?? p.specs.performance.cpu },
  { label: "Chipset", getter: (p) => p.specs.performance.chipset ?? p.specs.performance.gpu },
  { label: "PBO", getter: (p) => (p.specs.performance.pboEnabled ? "Sí" : undefined) },
  { label: "Subvoltaje", getter: (p) => (p.specs.performance.undervolted ? "Estable" : undefined) },
  { label: "Almacenamiento", getter: (p) => p.specs.performance.storageGb, higherIsBetter: true, format: (v) => `${v} GB`, numeric: true },
  { label: "Velocidad lectura", getter: (p) => p.specs.performance.readSpeedMbs, higherIsBetter: true, format: (v) => `${v} MB/s`, numeric: true },
  { label: "Velocidad escritura", getter: (p) => p.specs.performance.writeSpeedMbs, higherIsBetter: true, format: (v) => `${v} MB/s`, numeric: true },
  { label: "Salud batería", getter: (p) => p.specs.physical.batteryHealthPct, higherIsBetter: true, format: (v) => `${v}%`, numeric: true },
  { label: "Ciclos de batería", getter: (p) => p.specs.physical.cycleCount, higherIsBetter: false, numeric: true },
  { label: "Horas de uso", getter: (p) => p.specs.physical.hoursOfUse, higherIsBetter: false, format: (v) => `${v} h`, numeric: true },
  { label: "Años de uso", getter: (p) => p.lifecycle.yearsOfUse, higherIsBetter: false, format: (v) => `${v} a`, numeric: true },
  { label: "Propietarios anteriores", getter: (p) => p.lifecycle.previousOwners, higherIsBetter: false, numeric: true },
  { label: "Confianza vendedor", getter: (p) => p.seller.technicalTrustScore, higherIsBetter: true, format: (v) => `${v}/100`, numeric: true },
];

interface Props {
  open: boolean;
  onClose: () => void;
  items: Product[];
  onRemove: (p: Product) => void;
}

const SIMPLE_ROW_LABELS = new Set([
  "Precio",
  "Condición",
  "GPU",
  "RAM",
  "Almacenamiento",
  "Confianza vendedor",
  "Etiquetas",
]);

export function ComparisonModal({ open, onClose, items, onRemove }: Props) {
  const { isSimple, toggle } = useDetailMode();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Comparador Técnico"
      maxWidth="6xl"
    >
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
      {items.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-zinc-300">Aún no hay productos en la comparación.</p>
          <p className="mt-2 text-xs text-zinc-500">
            Añade artículos desde el mercado usando el botón Comparar en cada tarjeta.
          </p>
        </div>
      ) : (
        <ComparisonTable items={items} onRemove={onRemove} simple={isSimple} />
      )}
    </Modal>
  );
}

function ComparisonTable({
  items,
  onRemove,
  simple,
}: {
  items: Product[];
  onRemove: (p: Product) => void;
  simple: boolean;
}) {
  const findSuperiorIndex = (row: Row): number => {
    if (!row.numeric || row.higherIsBetter === undefined) return -1;
    const numeric = items.map((it) => {
      const v = row.getter(it);
      return typeof v === "number" ? v : Number(v);
    });
    const defined = numeric
      .map((v, i) => ({ v, i }))
      .filter((x) => !Number.isNaN(x.v) && Number.isFinite(x.v));
    if (defined.length === 0) return -1;
    const winner = defined.reduce((best, cur) =>
      row.higherIsBetter
        ? cur.v > best.v
          ? cur
          : best
        : cur.v < best.v
        ? cur
        : best,
    );
    return winner.i;
  };

  return (
    <>
      <p className="mb-4 text-xs text-zinc-400">
        Los valores superiores están resaltados en{" "}
        <span className="text-emerald-400">verde</span>. Las celdas vacías indican que la especificación no aplica a ese producto.
      </p>

      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 min-w-[140px] border-b border-zinc-800 bg-zinc-950 px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-zinc-500">
                Especificación
              </th>
              {items.map((p) => (
                <th
                  key={p.id}
                  className="min-w-[200px] border-b border-zinc-800 bg-zinc-950 px-3 py-3 text-left"
                >
                  <div className="flex items-start gap-2">
                    <ProductImage
                      src={p.thumbnailUrl}
                      alt={p.title}
                      category={p.category}
                      className="h-12 w-16 flex-shrink-0 rounded object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold leading-tight text-zinc-100 line-clamp-2">
                        {p.title}
                      </p>
                      <div className="mt-1 flex items-center gap-1">
                        <Badge variant="emerald" className="text-[10px]">
                          ${p.price}
                        </Badge>
                        <button
                          onClick={() => onRemove(p)}
                          className="rounded p-0.5 text-zinc-500 hover:bg-zinc-800 hover:text-rose-400"
                          aria-label="Eliminar"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="sticky left-0 z-10 border-b border-zinc-900 bg-zinc-950 px-3 py-2 text-xs text-zinc-500">
                Etiquetas
              </td>
              {items.map((p) => (
                <td
                  key={p.id}
                  className="border-b border-zinc-900 px-3 py-2"
                >
                  <div className="flex flex-wrap gap-1">
                    {p.techTags.slice(0, 3).map((t) => (
                      <Badge key={t} variant="cyan" icon={<Sparkles size={9} />}>
                        {t}
                      </Badge>
                    ))}
                  </div>
                </td>
              ))}
            </tr>
            {ROWS.filter((row) => !simple || SIMPLE_ROW_LABELS.has(row.label)).map((row) => {
              const winnerIdx = findSuperiorIndex(row);
              const anyDefined = items.some(
                (p) => row.getter(p) !== undefined && row.getter(p) !== null,
              );
              if (!anyDefined) return null;
              return (
                <tr key={row.label}>
                  <td className="sticky left-0 z-10 border-b border-zinc-900 bg-zinc-950 px-3 py-2 text-xs text-zinc-500">
                    {row.label}
                  </td>
                  {items.map((p, idx) => {
                    const raw = row.getter(p);
                    const display =
                      raw === undefined || raw === null
                        ? "—"
                        : row.format
                        ? row.format(raw)
                        : String(raw);
                    const isWinner = idx === winnerIdx && winnerIdx !== -1;
                    return (
                      <td
                        key={p.id}
                        className={`border-b border-zinc-900 px-3 py-2 font-mono text-xs ${
                          isWinner
                            ? "bg-emerald-500/5 text-emerald-300"
                            : "text-zinc-200"
                        }`}
                      >
                        {display}
                        {isWinner && (
                          <span className="ml-2 text-[9px] font-sans uppercase tracking-wider text-emerald-500">
                            mejor
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
