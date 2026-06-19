import { GitCompare, ShieldCheck, BadgeCheck, Sparkles } from "lucide-react";
import type { Product } from "../../types";
import { Badge } from "../ui/Badge";
import { ProductImage } from "../ui/ProductImage";

interface ProductCardProps {
  product: Product;
  onOpen: (p: Product) => void;
  onToggleCompare: (p: Product) => void;
  inCompare: boolean;
}

export function ProductCard({
  product,
  onOpen,
  onToggleCompare,
  inCompare,
}: ProductCardProps) {
  const seller = product.seller;
  const hasDiscount =
    product.originalPrice && product.originalPrice > product.price;
  const discountPct = hasDiscount
    ? Math.round(
        ((product.originalPrice! - product.price) / product.originalPrice!) * 100,
      )
    : 0;

  return (
    <article
      className="group relative flex flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40 transition-all duration-200 hover:border-zinc-700 hover:bg-zinc-900/70"
    >
      <button
        onClick={() => onOpen(product)}
        className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-950 text-left"
      >
        <ProductImage
          src={product.thumbnailUrl}
          alt={product.title}
          category={product.category}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          <Badge variant="outline" className="bg-slate-950/80 backdrop-blur">
            <span className="font-mono">{product.category}</span>
          </Badge>
          {hasDiscount && (
            <Badge variant="emerald">-{discountPct}%</Badge>
          )}
        </div>
        <div className="absolute right-2 top-2">
          <Badge variant="zinc" className="bg-slate-950/80 backdrop-blur">
            {product.condition}
          </Badge>
        </div>
      </button>

      <div className="flex flex-1 flex-col px-4 py-3">
        <button
          onClick={() => onOpen(product)}
          className="text-left text-sm font-semibold leading-snug text-zinc-100 line-clamp-2 hover:text-emerald-300"
        >
          {product.title}
        </button>

        <div className="mt-2 flex flex-wrap gap-1">
          {product.techTags.slice(0, 3).map((tag) => (
            <Badge key={tag} variant="cyan" icon={<Sparkles size={9} />}>
              {tag}
            </Badge>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-zinc-800/80 pt-3 text-[11px] text-zinc-400">
          {product.specs.performance.cpu && (
            <Spec label="CPU" value={product.specs.performance.cpu} />
          )}
          {product.specs.performance.gpu && (
            <Spec label="GPU" value={product.specs.performance.gpu} />
          )}
          {product.specs.performance.ramGb && (
            <Spec
              label="RAM"
              value={`${product.specs.performance.ramGb}GB ${product.specs.performance.ramType ?? ""}`}
            />
          )}
          {product.specs.performance.vramGb && (
            <Spec label="VRAM" value={`${product.specs.performance.vramGb}GB`} />
          )}
          {product.specs.performance.storageGb && (
            <Spec
              label="Almacenamiento"
              value={`${product.specs.performance.storageGb}GB ${product.specs.performance.storageType ?? ""}`}
            />
          )}
          {product.specs.performance.readSpeedMbs && (
            <Spec
              label="Lectura"
              value={`${product.specs.performance.readSpeedMbs} MB/s`}
            />
          )}
          {product.specs.physical.batteryHealthPct !== undefined && (
            <Spec
              label="Batería"
              value={`${product.specs.physical.batteryHealthPct}%`}
            />
          )}
        </div>

        <div className="mt-auto flex items-center justify-between pt-4">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-lg font-bold text-emerald-400">
                ${product.price}
              </span>
              {hasDiscount && (
                <span className="font-mono text-xs text-zinc-500 line-through">
                  ${product.originalPrice}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
              <img
                src={seller.avatarUrl}
                alt={seller.username}
                className="h-3.5 w-3.5 rounded"
              />
              <span className="text-zinc-400">@{seller.username}</span>
              {seller.trustBadges.includes("Verified") && (
                <BadgeCheck size={11} className="text-cyan-400" />
              )}
              {seller.trustBadges.includes("Pro Tech") && (
                <ShieldCheck size={11} className="text-emerald-400" />
              )}
            </div>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleCompare(product);
            }}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs transition-colors ${
              inCompare
                ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
                : "border-zinc-800 text-zinc-400 hover:border-cyan-500/30 hover:text-cyan-300"
            }`}
          >
            <GitCompare size={11} />
            {inCompare ? "Añadido" : "Comparar"}
          </button>
        </div>
      </div>
    </article>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <p className="truncate text-zinc-200">{value}</p>
    </div>
  );
}
