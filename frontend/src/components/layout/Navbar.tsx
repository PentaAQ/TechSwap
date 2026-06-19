import {
  Search,
  Cpu,
  TrendingUp,
  MessageSquareCode,
  PackageCheck,
  Plus,
  User as UserIcon,
  GitCompare,
  LogIn,
  List,
  LayoutDashboard,
  Home,
} from "lucide-react";
import type { User, View } from "../../types";
import { UserMenu } from "./UserMenu";

interface NavbarProps {
  currentView: View;
  onNavigate: (view: View) => void;
  searchQuery: string;
  onSearch: (q: string) => void;
  compareCount: number;
  onOpenCompare: () => void;
  currentUser: User | null;
  onLogout: () => void;
  homeView: View;
  pendingSalesCount: number;
}

const BUYER_NAV = [
  { view: "marketplace" as View, label: "Mercado", short: "Mercado", icon: Cpu },
  { view: "demand" as View, label: "Demanda", short: "Demanda", icon: TrendingUp },
  { view: "forum" as View, label: "Comunidad", short: "Foro", icon: MessageSquareCode },
  { view: "transactions" as View, label: "Seguimiento", short: "Pedidos", icon: PackageCheck },
];

const SELLER_NAV = [
  { view: "seller-home" as View, label: "Inicio", short: "Inicio", icon: Home },
  { view: "create-listing" as View, label: "Publicar", short: "Publicar", icon: Plus },
  { view: "my-listings" as View, label: "Mis publicaciones", short: "Publicaciones", icon: List },
  { view: "demand" as View, label: "Demanda", short: "Demanda", icon: TrendingUp },
  { view: "forum" as View, label: "Comunidad", short: "Foro", icon: MessageSquareCode },
  { view: "sales-panel" as View, label: "Panel de ventas", short: "Ventas", icon: LayoutDashboard },
  { view: "transactions" as View, label: "Seguimiento", short: "Pedidos", icon: PackageCheck },
];

export function Navbar({
  currentView,
  onNavigate,
  searchQuery,
  onSearch,
  compareCount,
  onOpenCompare,
  currentUser,
  onLogout,
  homeView,
  pendingSalesCount,
}: NavbarProps) {
  const isBuyer = !currentUser || currentUser.role === "buyer";
  const navItems = isBuyer ? BUYER_NAV : SELLER_NAV;

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:px-4 lg:px-6">
        <button onClick={() => onNavigate(homeView)} className="flex shrink-0 items-center gap-2 font-bold">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 ring-1 ring-emerald-500/40">
            <Cpu size={16} className="text-emerald-400" />
          </div>
          <span className="hidden sm:inline">
            tech<span className="text-emerald-400">swap</span>
          </span>
        </button>

        {isBuyer && (
          <div className="relative hidden min-w-0 flex-1 md:block max-w-md">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              value={searchQuery}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Buscar RAM, GPUs, portátiles..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900/60 py-2 pl-9 text-sm"
            />
          </div>
        )}

        <nav className="hidden items-center gap-1 lg:flex ml-auto">
          {navItems.map(({ view, label, icon: Icon }) => (
            <button
              key={view}
              onClick={() => onNavigate(view)}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm ${
                currentView === view ? "text-emerald-300" : "text-zinc-400"
              }`}
            >
              <Icon size={14} />
              {label}
              {view === "sales-panel" && pendingSalesCount > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-slate-950">
                  {pendingSalesCount}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 ml-auto lg:ml-0">
          {isBuyer && (
            <button
              onClick={onOpenCompare}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 text-sm text-zinc-300"
            >
              <GitCompare size={15} />
              {compareCount > 0 && (
                <span className="rounded-full bg-cyan-500 px-1.5 text-[10px] font-bold text-slate-950">
                  {compareCount}
                </span>
              )}
            </button>
          )}
          {!currentUser ? (
            <button
              onClick={() => onNavigate("auth")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-800 px-3 text-sm"
            >
              <LogIn size={15} /> <span className="hidden sm:inline">Iniciar sesión</span>
            </button>
          ) : (
            <UserMenu user={currentUser} currentView={currentView} onNavigate={onNavigate} onLogout={onLogout} />
          )}
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto border-t border-zinc-900 px-3 py-2 lg:hidden">
        {navItems.map(({ view, short, icon: Icon }) => (
          <button
            key={view}
            onClick={() => onNavigate(view)}
            className={`flex items-center gap-1 whitespace-nowrap rounded-md px-3 py-1.5 text-xs ${
              currentView === view ? "bg-emerald-500/10 text-emerald-300" : "text-zinc-400"
            }`}
          >
            <Icon size={12} /> {short}
          </button>
        ))}
        {currentUser && (
          <button
            onClick={() => onNavigate("profile")}
            className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-xs ${
              currentView === "profile" ? "text-emerald-300" : "text-zinc-400"
            }`}
          >
            <UserIcon size={12} /> Perfil
          </button>
        )}
      </div>
    </header>
  );
}
