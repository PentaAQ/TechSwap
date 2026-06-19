import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, List, User, Home, LayoutDashboard } from "lucide-react";
import type { User as AppUser, View } from "../../types";
import { roleLabel } from "../../utils/auth";

interface Props {
  user: AppUser;
  currentView: View;
  onNavigate: (view: View) => void;
  onLogout: () => void;
}

export function UserMenu({ user, onNavigate, onLogout }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-9 items-center gap-2 rounded-lg border border-zinc-800 px-2"
      >
        <img src={user.avatarUrl} alt="" className="h-7 w-7 rounded-md" />
        <span className="hidden text-sm md:inline">{user.username}</span>
        <ChevronDown size={14} className={open ? "rotate-180" : ""} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-zinc-800 bg-zinc-950 py-1 shadow-xl">
          <div className="border-b border-zinc-800 px-3 py-2">
            <p className="font-mono text-sm">@{user.username}</p>
            <p className="text-[10px] uppercase text-emerald-500">{roleLabel(user.role)}</p>
          </div>
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-900"
            onClick={() => {
              setOpen(false);
              onNavigate("profile");
            }}
          >
            <User size={14} /> Mi perfil
          </button>
          {user.role === "seller" && (
            <>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-900"
                onClick={() => {
                  setOpen(false);
                  onNavigate("seller-home");
                }}
              >
                <Home size={14} /> Inicio vendedor
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-900"
                onClick={() => {
                  setOpen(false);
                  onNavigate("my-listings");
                }}
              >
                <List size={14} /> Mis publicaciones
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-900"
                onClick={() => {
                  setOpen(false);
                  onNavigate("sales-panel");
                }}
              >
                <LayoutDashboard size={14} /> Panel de ventas
              </button>
            </>
          )}
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
          >
            <LogOut size={14} /> Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
