import {
  Cpu,
  HardDrive,
  Layers,
  Monitor,
  MemoryStick,
  SquareStack,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { ProductCategory } from "../../types";

export interface MarketplaceFilters {
  category: ProductCategory | "All";
  priceMin: number;
  priceMax: number;
  condition: string;
  minRamGb?: number;
  minVramGb?: number;
  cpuFamily?: string;
  ramType?: string;
  minBatteryHealth?: number;
  minReadSpeed?: number;
  maxTbwUsedPct?: number;
  minRamSpeedMhz?: number;
  socket?: string;
  chipset?: string;
}

interface FilterSidebarProps {
  filters: MarketplaceFilters;
  onChange: (next: MarketplaceFilters) => void;
  resultCount: number;
}

const CATEGORIES: {
  value: ProductCategory | "All";
  label: string;
  icon: typeof Cpu;
}[] = [
  { value: "All", label: "Todo", icon: Sparkles },
  { value: "Laptop", label: "Portátiles", icon: Monitor },
  { value: "GPU", label: "GPUs", icon: Layers },
  { value: "CPU", label: "CPUs", icon: Cpu },
  { value: "SSD", label: "SSDs", icon: HardDrive },
  { value: "RAM", label: "RAM", icon: MemoryStick },
  { value: "Motherboard", label: "Placas", icon: SquareStack },
];

const CONDITIONS = [
  { value: "Any", label: "Cualquiera" },
  { value: "Like New", label: "Como nuevo" },
  { value: "Excellent", label: "Excelente" },
  { value: "Good", label: "Bueno" },
  { value: "Fair", label: "Regular" },
  { value: "For Parts", label: "Para piezas" },
];

export function FilterSidebar({ filters, onChange, resultCount }: FilterSidebarProps) {
  const update = <K extends keyof MarketplaceFilters>(
    key: K,
    value: MarketplaceFilters[K],
  ) => onChange({ ...filters, [key]: value });

  const reset = () =>
    onChange({
      category: "All",
      priceMin: 0,
      priceMax: 3000,
      condition: "Any",
    });

  return (
    <aside className="space-y-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-2">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Paso 1 · Categoría
          </h3>
          <button
            onClick={reset}
            className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300"
          >
            <RotateCcw size={10} /> Reiniciar
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {CATEGORIES.map(({ value, label, icon: Icon }) => {
            const active = filters.category === value;
            return (
              <button
                key={value}
                onClick={() => update("category", value)}
                className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-[11px] font-medium transition-all ${
                  active
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                <Icon size={14} />
                {label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-zinc-500">
          <span className="font-mono text-emerald-400">{resultCount}</span> resultados
        </p>
      </div>

      <div className="space-y-1.5">
        <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          Rango de precio
        </h3>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
          <div className="mb-2 flex items-center justify-between text-xs text-zinc-300">
            <span className="font-mono text-emerald-400">${filters.priceMin}</span>
            <span className="font-mono text-emerald-400">${filters.priceMax}</span>
          </div>
          <input
            type="range"
            min={0}
            max={3000}
            step={50}
            value={filters.priceMax}
            onChange={(e) => update("priceMax", Number(e.target.value))}
            className="accent-emerald-500 w-full"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          Condición
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {CONDITIONS.map((c) => {
            const active = filters.condition === c.value;
            return (
              <button
                key={c.value}
                onClick={() => update("condition", c.value)}
                className={`rounded-md border px-2 py-1 text-xs transition-colors ${
                  active
                    ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
                    : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      {filters.category !== "All" && (
        <div className="space-y-3 rounded-xl border border-zinc-800/80 bg-zinc-900/30 p-3 animate-in">
          <div className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-emerald-400" />
            <h3 className="text-xs font-medium uppercase tracking-wider text-emerald-300">
              Paso 2 · Specs técnicas
            </h3>
          </div>

          {(filters.category === "Laptop" || filters.category === "CPU") && (
            <>
              <RangeField
                label="RAM mínima"
                suffix="GB"
                value={filters.minRamGb ?? 0}
                min={0}
                max={128}
                step={4}
                onChange={(v) => update("minRamGb", v)}
              />
              <SelectChips
                label="Familia de CPU"
                options={[
                  { value: "Any", label: "Cualquiera" },
                  { value: "Intel", label: "Intel" },
                  { value: "AMD", label: "AMD" },
                  { value: "Apple", label: "Apple" },
                ]}
                value={filters.cpuFamily ?? "Any"}
                onChange={(v) => update("cpuFamily", v === "Any" ? undefined : v)}
              />
              {filters.category === "Laptop" && (
                <RangeField
                  label="Salud mínima de batería"
                  suffix="%"
                  value={filters.minBatteryHealth ?? 0}
                  min={0}
                  max={100}
                  step={5}
                  onChange={(v) => update("minBatteryHealth", v)}
                />
              )}
            </>
          )}

          {filters.category === "GPU" && (
            <RangeField
              label="VRAM mínima"
              suffix="GB"
              value={filters.minVramGb ?? 0}
              min={0}
              max={48}
              step={2}
              onChange={(v) => update("minVramGb", v)}
            />
          )}

          {filters.category === "SSD" && (
            <>
              <RangeField
                label="Velocidad de lectura mínima"
                suffix="MB/s"
                value={filters.minReadSpeed ?? 0}
                min={0}
                max={14000}
                step={500}
                onChange={(v) => update("minReadSpeed", v)}
              />
              <RangeField
                label="TBW máximo usado"
                suffix="%"
                value={filters.maxTbwUsedPct ?? 100}
                min={0}
                max={100}
                step={5}
                onChange={(v) => update("maxTbwUsedPct", v)}
              />
            </>
          )}

          {filters.category === "RAM" && (
            <>
              <RangeField
                label="Capacidad mínima"
                suffix="GB"
                value={filters.minRamGb ?? 0}
                min={0}
                max={128}
                step={8}
                onChange={(v) => update("minRamGb", v)}
              />
              <RangeField
                label="Velocidad mínima"
                suffix="MT/s"
                value={filters.minRamSpeedMhz ?? 0}
                min={0}
                max={8000}
                step={200}
                onChange={(v) => update("minRamSpeedMhz", v)}
              />
              <SelectChips
                label="Tipo de memoria"
                options={[
                  { value: "Any", label: "Cualquiera" },
                  { value: "DDR4", label: "DDR4" },
                  { value: "DDR5", label: "DDR5" },
                  { value: "LPDDR5", label: "LPDDR5" },
                ]}
                value={filters.ramType ?? "Any"}
                onChange={(v) => update("ramType", v === "Any" ? undefined : v)}
              />
            </>
          )}

          {filters.category === "Motherboard" && (
            <>
              <SelectChips
                label="Socket"
                options={[
                  { value: "Any", label: "Cualquiera" },
                  { value: "AM5", label: "AM5" },
                  { value: "AM4", label: "AM4" },
                  { value: "LGA1700", label: "LGA1700" },
                  { value: "LGA1200", label: "LGA1200" },
                ]}
                value={filters.socket ?? "Any"}
                onChange={(v) => update("socket", v === "Any" ? undefined : v)}
              />
              <SelectChips
                label="Chipset"
                options={[
                  { value: "Any", label: "Cualquiera" },
                  { value: "X670", label: "X670" },
                  { value: "B650", label: "B650" },
                  { value: "Z790", label: "Z790" },
                  { value: "B760", label: "B760" },
                ]}
                value={filters.chipset ?? "Any"}
                onChange={(v) => update("chipset", v === "Any" ? undefined : v)}
              />
            </>
          )}
        </div>
      )}
    </aside>
  );
}

function RangeField({
  label,
  value,
  min,
  max,
  step,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-zinc-400">{label}</span>
        <span className="font-mono text-emerald-400">
          {value} {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="accent-emerald-500 w-full"
      />
    </label>
  );
}

function SelectChips({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <span className="mb-1 block text-xs text-zinc-400">{label}</span>
      <div className="flex flex-wrap gap-1">
        {options.map((o) => {
          const active = value === o.value;
          return (
            <button
              key={o.value}
              onClick={() => onChange(o.value)}
              className={`rounded-md border px-2 py-0.5 text-xs transition-colors ${
                active
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-zinc-800 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
