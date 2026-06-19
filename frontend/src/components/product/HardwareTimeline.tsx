import { Calendar, Users, Wrench, History } from "lucide-react";
import type { HardwareLifecycle } from "../../types";

interface Props {
  lifecycle: HardwareLifecycle;
}

export function HardwareTimeline({ lifecycle }: Props) {
  const events: {
    title: string;
    description: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      title: `Fabricado · ${lifecycle.manufacturedYear}`,
      description: "Unidad prístina, sellada de fábrica",
      icon: <Calendar size={12} />,
      accent: "text-emerald-400 bg-emerald-500/10 ring-emerald-500/30",
    },
    {
      title: `${lifecycle.previousOwners} ${lifecycle.previousOwners === 1 ? "propietario anterior" : "propietarios anteriores"}`,
      description:
        lifecycle.previousOwners === 1
          ? "Procedencia de un solo propietario registrada."
          : `Propiedad transferida ${lifecycle.previousOwners - 1} ${lifecycle.previousOwners - 1 === 1 ? "vez" : "veces"}.`,
      icon: <Users size={12} />,
      accent: "text-violet-400 bg-violet-500/10 ring-violet-500/30",
    },
    ...lifecycle.repairs.map((r) => {
      const whoES: Record<string, string> = {
        "Self": "uno mismo",
        "Authorized Service": "servicio autorizado",
        "Third Party": "tercero",
      };
      return {
        title: r.description,
        description: `${r.date} · realizado por ${whoES[r.performedBy] ?? r.performedBy}`,
        icon: <Wrench size={12} />,
        accent: "text-amber-400 bg-amber-500/10 ring-amber-500/30",
      };
    }),
    {
      title: `Ahora · ${lifecycle.yearsOfUse.toFixed(1)} años de uso`,
      description: "Publicado para reventa en TechSwap.",
      icon: <History size={12} />,
      accent: "text-cyan-400 bg-cyan-500/10 ring-cyan-500/30",
    },
  ];

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40">
      <header className="flex items-center justify-between border-b border-zinc-800 px-5 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-500/10 text-amber-400 ring-1 ring-amber-500/30">
            <History size={14} />
          </div>
          <h3 className="text-sm font-semibold text-zinc-100">
            Línea de Vida del Hardware
          </h3>
        </div>
        <span className="font-mono text-[11px] text-zinc-500">
          {lifecycle.yearsOfUse.toFixed(1)}a de uso · {lifecycle.previousOwners} {lifecycle.previousOwners === 1 ? "propietario" : "propietarios"}
        </span>
      </header>
      <div className="px-5 py-5">
        <ol className="relative ml-2 space-y-5 border-l border-zinc-800 pl-5">
          {events.map((e, i) => (
            <li key={i} className="relative">
              <span
                className={`absolute -left-[28px] flex h-5 w-5 items-center justify-center rounded-full ring-1 ${e.accent}`}
              >
                {e.icon}
              </span>
              <p className="text-sm font-medium text-zinc-200">{e.title}</p>
              <p className="text-xs text-zinc-500">{e.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
