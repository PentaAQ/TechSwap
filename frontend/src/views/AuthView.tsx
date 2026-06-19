import { useState } from "react";
import { Mail, Lock, Cpu, UserCircle } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { GithubIcon, LinkedinIcon } from "../components/ui/BrandIcons";
import { login, oauthMockLogin, signup } from "../utils/auth";
import type { User, UserRole } from "../types";

interface AuthViewProps {
  onAuthenticated: (user: User) => void;
}

export function AuthView({ onAuthenticated }: AuthViewProps) {
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<UserRole>("buyer");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const result =
        tab === "login"
          ? await login(email, password)
          : await signup(username, email, password, role);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onAuthenticated(result.user);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuth = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await oauthMockLogin(tab === "signup" ? role : "buyer");
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onAuthenticated(result.user);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center px-4 py-12">
      <div className="grid w-full grid-cols-1 gap-12 lg:grid-cols-2">
        <div className="hidden flex-col justify-center lg:flex">
          <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 ring-1 ring-emerald-500/40">
            <Cpu size={22} className="text-emerald-400" />
          </div>
          <h1 className="text-balance text-4xl font-bold leading-tight tracking-tight text-zinc-100">
            El mercado
            <br />
            <span className="text-emerald-400">construido para devs.</span>
          </h1>
          <p className="mt-4 max-w-md text-balance text-zinc-400">
            Compra y vende hardware de segunda mano con diagnósticos verificados y custodia protegida.
          </p>
          <p className="mt-6 text-xs text-zinc-500">
            Demo vendedor: hexcore@techswap.dev · Demo comprador: buyer@techswap.dev · Contraseña: demo1234
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 shadow-2xl shadow-emerald-500/5 sm:p-8">
          <div className="mb-6 flex gap-1 rounded-lg border border-zinc-800 bg-zinc-950 p-1">
            {(["login", "signup"] as const).map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTab(t);
                  setError(null);
                }}
                className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${
                  tab === t ? "bg-zinc-800 text-zinc-100" : "text-zinc-400"
                }`}
              >
                {t === "login" ? "Iniciar sesión" : "Crear cuenta"}
              </button>
            ))}
          </div>

          {tab === "signup" && (
            <div className="mb-4">
              <p className="mb-2 text-xs font-medium text-zinc-400">Tipo de cuenta</p>
              <div className="flex gap-2">
                {(["buyer", "seller"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`flex-1 rounded-lg border px-3 py-2 text-sm ${
                      role === r
                        ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                        : "border-zinc-800 text-zinc-400"
                    }`}
                  >
                    {r === "buyer" ? "Comprador" : "Vendedor"}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleOAuth}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm"
            >
              <GithubIcon size={16} /> Conectar con GitHub
            </button>
            <button
              type="button"
              onClick={handleOAuth}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm"
            >
              <LinkedinIcon size={16} className="text-cyan-400" /> Conectar con LinkedIn
            </button>
          </div>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-zinc-800" />
            <span className="font-mono text-[10px] uppercase text-zinc-500">O con correo</span>
            <div className="h-px flex-1 bg-zinc-800" />
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
              {error}
            </div>
          )}

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            {tab === "signup" && (
              <Input
                label="Nombre de usuario"
                leftIcon={<UserCircle size={14} />}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            )}
            <Input
              label="Correo electrónico"
              type="email"
              leftIcon={<Mail size={14} />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Contraseña"
              type="password"
              leftIcon={<Lock size={14} />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button type="submit" fullWidth size="lg" disabled={submitting}>
              {submitting
                ? "Procesando…"
                : tab === "login"
                  ? "Iniciar sesión"
                  : "Crear cuenta"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
