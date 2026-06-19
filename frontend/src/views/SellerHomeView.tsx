import { Package, List, LayoutDashboard, UserCircle, TrendingUp } from "lucide-react";
import type { User, View } from "../types";
import { Button } from "../components/ui/Button";

interface Props {
  user: User;
  activeListings: number;
  pendingSales: number;
  onNavigate: (view: View) => void;
}

export function SellerHomeView({ user, activeListings, pendingSales, onNavigate }: Props) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <header className="mb-8">
        <p className="text-xs font-mono uppercase tracking-widest text-emerald-500">Panel vendedor</p>
        <h1 className="mt-1 text-2xl font-bold text-zinc-100">Hola, @{user.username}</h1>
        <p className="mt-1 text-sm text-zinc-400">Gestiona perfil, publicaciones y ventas.</p>
      </header>
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3">
          <p className="text-xs text-zinc-500">Publicaciones activas</p>
          <p className="font-mono text-2xl font-bold text-emerald-400">{activeListings}</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3">
          <p className="text-xs text-zinc-500">Ventas pendientes</p>
          <p className="font-mono text-2xl font-bold text-amber-400">{pendingSales}</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { icon: UserCircle, title: "Editar perfil", desc: "CRUD de usuario", view: "profile" as View },
          { icon: Package, title: "Publicar producto", desc: "Formulario y evidencias", view: "create-listing" as View },
          { icon: TrendingUp, title: "Demanda del mercado", desc: "Lo más buscado ahora", view: "demand" as View },
          { icon: List, title: "Mis publicaciones", desc: "Inventario de anuncios", view: "my-listings" as View },
          { icon: LayoutDashboard, title: "Panel de ventas", desc: "Envíos y pedidos", view: "sales-panel" as View },
        ].map(({ icon: Icon, title, desc, view }) => (
          <button
            key={view}
            type="button"
            onClick={() => onNavigate(view)}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 text-left hover:border-emerald-500/30"
          >
            <Icon size={18} className="text-emerald-400" />
            <h2 className="mt-3 text-sm font-semibold text-zinc-100">{title}</h2>
            <p className="mt-1 text-xs text-zinc-500">{desc}</p>
          </button>
        ))}
      </div>
      <Button className="mt-8" onClick={() => onNavigate("sales-panel")}>
        Ir al panel de ventas
      </Button>
    </div>
  );
}
