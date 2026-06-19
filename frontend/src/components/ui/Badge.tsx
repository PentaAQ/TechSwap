import type { ReactNode } from "react";

type BadgeVariant =
  | "emerald"
  | "cyan"
  | "violet"
  | "amber"
  | "rose"
  | "zinc"
  | "outline";

const VARIANTS: Record<BadgeVariant, string> = {
  emerald: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
  cyan: "bg-cyan-500/10 text-cyan-300 border-cyan-500/30",
  violet: "bg-violet-500/10 text-violet-300 border-violet-500/30",
  amber: "bg-amber-500/10 text-amber-300 border-amber-500/30",
  rose: "bg-rose-500/10 text-rose-300 border-rose-500/30",
  zinc: "bg-zinc-500/10 text-zinc-300 border-zinc-500/30",
  outline: "bg-transparent text-zinc-300 border-zinc-700",
};

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
  icon?: ReactNode;
}

export function Badge({
  children,
  variant = "zinc",
  className = "",
  icon,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${VARIANTS[variant]} ${className}`}
    >
      {icon}
      {children}
    </span>
  );
}
