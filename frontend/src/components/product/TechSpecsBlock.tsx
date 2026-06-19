import { Cpu, Gauge, HardDrive, MemoryStick, Monitor, Activity } from "lucide-react";
import type { PerformanceSpecs, PhysicalCondition } from "../../types";
import { Card } from "../ui/Card";

interface PerfProps {
  specs: PerformanceSpecs;
}

export function PerformanceSpecsBlock({ specs }: PerfProps) {
  return (
    <Card>
      <header className="flex items-center gap-2 border-b border-zinc-800 px-5 py-3">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/30">
          <Gauge size={14} />
        </div>
        <h3 className="text-sm font-semibold text-zinc-100">Especificaciones de Rendimiento</h3>
      </header>
      <div className="grid grid-cols-1 gap-x-4 gap-y-3 px-5 py-4 text-sm sm:grid-cols-2">
        {specs.cpu && (
          <SpecRow icon={<Cpu size={12} />} label="CPU" value={specs.cpu} />
        )}
        {specs.cpuCores && (
          <SpecRow
            icon={<Cpu size={12} />}
            label="Núcleos / Hilos"
            value={`${specs.cpuCores} / ${specs.cpuThreads ?? specs.cpuCores}`}
          />
        )}
        {specs.cpuBoostGhz && (
          <SpecRow
            icon={<Activity size={12} />}
            label="Velocidad boost"
            value={`${specs.cpuBoostGhz} GHz`}
          />
        )}
        {specs.gpu && (
          <SpecRow icon={<Activity size={12} />} label="GPU" value={specs.gpu} />
        )}
        {specs.vramGb !== undefined && (
          <SpecRow
            icon={<MemoryStick size={12} />}
            label="VRAM"
            value={`${specs.vramGb} GB`}
          />
        )}
        {specs.ramGb !== undefined && (
          <SpecRow
            icon={<MemoryStick size={12} />}
            label="RAM"
            value={`${specs.ramGb} GB ${specs.ramType ?? ""} ${specs.ramSpeedMhz ?? ""}${specs.ramSpeedMhz ? " MT/s" : ""}`}
          />
        )}
        {specs.storageGb !== undefined && (
          <SpecRow
            icon={<HardDrive size={12} />}
            label="Almacenamiento"
            value={`${specs.storageGb} GB ${specs.storageType ?? ""}`}
          />
        )}
        {specs.readSpeedMbs !== undefined && (
          <SpecRow
            icon={<HardDrive size={12} />}
            label="Lectura / Escritura"
            value={`${specs.readSpeedMbs} / ${specs.writeSpeedMbs ?? "—"} MB/s`}
          />
        )}
        {specs.tbwWritten !== undefined && specs.tbwRated !== undefined && (
          <SpecRow
            icon={<Activity size={12} />}
            label="TBW escrito"
            value={`${specs.tbwWritten} / ${specs.tbwRated} TB (${Math.round((specs.tbwWritten / specs.tbwRated) * 100)}%)`}
          />
        )}
        {specs.displayInches && (
          <SpecRow
            icon={<Monitor size={12} />}
            label="Pantalla"
            value={`${specs.displayInches}" ${specs.displayResolution ?? ""} @ ${specs.displayHz ?? 60}Hz`}
          />
        )}
        {specs.benchmarkScore && (
          <SpecRow
            icon={<Activity size={12} />}
            label={specs.benchmarkName ?? "Benchmark"}
            value={specs.benchmarkScore.toLocaleString()}
            highlight
          />
        )}
      </div>
    </Card>
  );
}

interface PhysProps {
  physical: PhysicalCondition;
}

export function PhysicalConditionBlock({ physical }: PhysProps) {
  return (
    <Card>
      <header className="flex items-center gap-2 border-b border-zinc-800 px-5 py-3">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-violet-500/10 text-violet-400 ring-1 ring-violet-500/30">
          <Monitor size={14} />
        </div>
        <h3 className="text-sm font-semibold text-zinc-100">Condición Física</h3>
      </header>
      <div className="grid grid-cols-1 gap-x-4 gap-y-3 px-5 py-4 text-sm sm:grid-cols-2">
        <SpecRow label="Grado cosmético" value={`Grado ${physical.cosmeticGrade}`} highlight />
        {physical.batteryHealthPct !== undefined && (
          <SpecRow
            label="Salud de batería"
            value={`${physical.batteryHealthPct}%`}
          />
        )}
        {physical.cycleCount !== undefined && (
          <SpecRow label="Ciclos de batería" value={`${physical.cycleCount}`} />
        )}
        {physical.hoursOfUse !== undefined && (
          <SpecRow label="Horas de uso" value={`${physical.hoursOfUse} h`} />
        )}
        <SpecRow
          label="Caja original"
          value={physical.hasOriginalBox ? "Sí" : "No"}
        />
        <SpecRow
          label="Accesorios originales"
          value={physical.hasOriginalAccessories ? "Sí" : "No"}
        />
        {physical.notes && (
          <div className="col-span-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-400">
            <span className="font-mono uppercase tracking-wider text-zinc-500">
              Notas ·{" "}
            </span>
            {physical.notes}
          </div>
        )}
      </div>
    </Card>
  );
}

function SpecRow({
  icon,
  label,
  value,
  highlight,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between border-b border-zinc-900 pb-2 last:border-b-0 last:pb-0">
      <span className="flex items-center gap-1.5 text-xs text-zinc-500">
        {icon}
        {label}
      </span>
      <span
        className={`text-right font-mono text-xs ${highlight ? "text-emerald-400" : "text-zinc-200"}`}
      >
        {value}
      </span>
    </div>
  );
}
