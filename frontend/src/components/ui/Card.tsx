import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  interactive?: boolean;
}

export function Card({
  children,
  className = "",
  onClick,
  interactive = false,
}: CardProps) {
  return (
    <div
      onClick={onClick}
      className={`rounded-xl border border-zinc-800 bg-zinc-900/40 backdrop-blur-sm ${interactive ? "transition-all duration-200 hover:border-zinc-700 hover:bg-zinc-900/70 cursor-pointer" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps {
  children: ReactNode;
  className?: string;
}

export function CardHeader({ children, className = "" }: CardHeaderProps) {
  return (
    <div className={`border-b border-zinc-800/80 px-5 py-3 ${className}`}>
      {children}
    </div>
  );
}

export function CardBody({ children, className = "" }: CardHeaderProps) {
  return <div className={`px-5 py-4 ${className}`}>{children}</div>;
}
