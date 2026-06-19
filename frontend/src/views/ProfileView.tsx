import { useState } from "react";
import {
  BadgeCheck,
  ShieldCheck,
  Sparkles,
  Star,
  Settings,
  Mail,
  CalendarDays,
} from "lucide-react";
import type { User } from "../types";
import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import { Input, Textarea } from "../components/ui/Input";
import { GithubIcon, LinkedinIcon } from "../components/ui/BrandIcons";

interface ProfileViewProps {
  user: User;
  onUpdateUser: (user: User) => void;
}

const TRUST_BADGE_ES: Record<string, string> = {
  "Pro Tech": "Pro Tech",
  "Verified": "Verificado",
  "OG Builder": "Constructor OG",
  "Top Seller": "Mejor Vendedor",
};

const TRUST_BADGE_META: Record<
  string,
  { color: "emerald" | "cyan" | "violet" | "amber"; icon: React.ReactNode }
> = {
  "Pro Tech": { color: "emerald", icon: <Sparkles size={10} /> },
  "Verified": { color: "cyan", icon: <BadgeCheck size={10} /> },
  "OG Builder": { color: "violet", icon: <Star size={10} /> },
  "Top Seller": { color: "amber", icon: <ShieldCheck size={10} /> },
};

export function ProfileView({ user, onUpdateUser }: ProfileViewProps) {
  const rep = user.reputation;
  const [showEdit, setShowEdit] = useState(false);
  const [editBio, setEditBio] = useState(user.bio);
  const [editStack, setEditStack] = useState(user.techStack.join(", "));

  const saveProfile = () => {
    onUpdateUser({
      ...user,
      bio: editBio.trim() || user.bio,
      techStack: editStack
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setShowEdit(false);
  };

  const toggleGithub = () => {
    onUpdateUser({ ...user, githubConnected: !user.githubConnected });
  };

  const toggleLinkedin = () => {
    onUpdateUser({ ...user, linkedinConnected: !user.linkedinConnected });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-4">
          <Card>
            <div className="flex flex-col items-center px-5 py-6 text-center">
              <img
                src={user.avatarUrl}
                alt={user.username}
                className="h-20 w-20 rounded-xl ring-1 ring-zinc-700"
              />
              <h2 className="mt-3 font-mono text-base font-semibold text-zinc-100">
                @{user.username}
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Miembro desde{" "}
                {new Date(user.memberSince).toLocaleDateString("es-ES", {
                  month: "short",
                  year: "numeric",
                })}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-1">
                {user.trustBadges.map((b) => {
                  const meta = TRUST_BADGE_META[b];
                  return (
                    <Badge key={b} variant={meta.color} icon={meta.icon}>
                      {TRUST_BADGE_ES[b] ?? b}
                    </Badge>
                  );
                })}
              </div>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 w-full"
                leftIcon={<Settings size={12} />}
                onClick={() => {
                  setEditBio(user.bio);
                  setEditStack(user.techStack.join(", "));
                  setShowEdit(true);
                }}
              >
                Editar perfil
              </Button>
            </div>
          </Card>

          <Card>
            <div className="space-y-3 px-5 py-4 text-sm">
              <div className="flex items-center gap-2 text-zinc-400">
                <Mail size={13} /> <span className="text-zinc-200">{user.email}</span>
              </div>
              <div className="flex items-center gap-2 text-zinc-400">
                <CalendarDays size={13} />
                <span className="text-zinc-200">
                  {rep.totalSales} ventas · {rep.totalPurchases} compras
                </span>
              </div>
            </div>
          </Card>

          <Card>
            <div className="px-5 py-4">
              <h3 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
                Cuentas conectadas
              </h3>
              <div className="space-y-2">
                <ConnectRow
                  icon={<GithubIcon size={14} />}
                  label="GitHub"
                  connected={user.githubConnected}
                  onToggle={toggleGithub}
                />
                <ConnectRow
                  icon={<LinkedinIcon size={14} className="text-cyan-400" />}
                  label="LinkedIn"
                  connected={user.linkedinConnected}
                  onToggle={toggleLinkedin}
                />
              </div>
            </div>
          </Card>
        </aside>

        <main className="space-y-6">
          <Card>
            <div className="px-5 py-5">
              <h3 className="mb-2 text-sm font-semibold text-zinc-200">Sobre mí</h3>
              <p className="text-sm leading-relaxed text-zinc-400">{user.bio}</p>
              <h4 className="mt-5 mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
                Stack tecnológico
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {user.techStack.map((t) => (
                  <Badge key={t} variant="outline">
                    <span className="font-mono">{t}</span>
                  </Badge>
                ))}
              </div>
            </div>
          </Card>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-200">
              <ShieldCheck size={14} className="text-emerald-400" />
              Reputación Avanzada
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <RepMetric
                label="Tasa de cumplimiento"
                value={rep.fulfillmentRatePct}
                suffix="%"
                accent="emerald"
                inverse={false}
              />
              <RepMetric
                label="Tasa de cancelación"
                value={rep.cancellationRatePct}
                suffix="%"
                accent="rose"
                inverse
              />
              <RepMetric
                label="Puntuación de confianza técnica"
                value={rep.technicalTrustScore}
                suffix="/100"
                accent="cyan"
                inverse={false}
              />
            </div>
          </div>

          <Card>
            <div className="px-5 py-5">
              <h3 className="mb-3 text-sm font-semibold text-zinc-200">
                Actividad reciente
              </h3>
              <ul className="space-y-3 text-sm">
                <ActivityRow
                  text="Publicó ThinkPad X1 Carbon Gen 11 — Dev Edition"
                  date="hace 2 días"
                  tag="Publicación"
                />
                <ActivityRow
                  text="Vendió Samsung 990 Pro 2TB NVMe a @diskbench"
                  date="hace 5 días"
                  tag="Venta"
                />
                <ActivityRow
                  text="Reseñó AMD Ryzen 9 7950X3D"
                  date="hace 1 semana"
                  tag="Reseña"
                />
              </ul>
            </div>
          </Card>
        </main>
      </div>

      <Modal open={showEdit} onClose={() => setShowEdit(false)} title="Editar perfil">
        <div className="space-y-4">
          <Textarea
            label="Bio"
            rows={4}
            value={editBio}
            onChange={(e) => setEditBio(e.target.value)}
          />
          <Input
            label="Stack tecnológico (separado por comas)"
            value={editStack}
            onChange={(e) => setEditStack(e.target.value)}
          />
          <div className="flex gap-2 pt-1">
            <Button variant="outline" fullWidth onClick={() => setShowEdit(false)}>
              Cancelar
            </Button>
            <Button fullWidth onClick={saveProfile}>
              Guardar cambios
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function ConnectRow({
  icon,
  label,
  connected,
  onToggle,
}: {
  icon: React.ReactNode;
  label: string;
  connected: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm">
      <span className="flex items-center gap-2 text-zinc-200">
        {icon} {label}
      </span>
      {connected ? (
        <button onClick={onToggle}>
          <Badge variant="emerald" icon={<BadgeCheck size={10} />}>
            Vinculado
          </Badge>
        </button>
      ) : (
        <button
          className="text-xs text-zinc-400 hover:text-emerald-400"
          onClick={onToggle}
        >
          Conectar
        </button>
      )}
    </div>
  );
}

function RepMetric({
  label,
  value,
  suffix,
  accent,
  inverse,
}: {
  label: string;
  value: number;
  suffix: string;
  accent: "emerald" | "cyan" | "rose";
  inverse: boolean;
}) {
  const max = 100;
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const bar =
    accent === "emerald"
      ? "bg-emerald-500"
      : accent === "cyan"
      ? "bg-cyan-500"
      : "bg-rose-500";
  return (
    <Card>
      <div className="px-5 py-4">
        <p className="text-xs uppercase tracking-wider text-zinc-500">{label}</p>
        <p className="mt-2 font-mono text-2xl font-bold text-zinc-100">
          {value}
          <span className="ml-1 text-sm text-zinc-500">{suffix}</span>
        </p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-800">
          <div
            className={`h-full ${bar}`}
            style={{ width: `${inverse ? 100 - pct : pct}%` }}
          />
        </div>
      </div>
    </Card>
  );
}

function ActivityRow({
  text,
  date,
  tag,
}: {
  text: string;
  date: string;
  tag: string;
}) {
  return (
    <li className="flex items-center justify-between border-b border-zinc-900 pb-3 last:border-b-0 last:pb-0">
      <div>
        <p className="text-zinc-200">{text}</p>
        <p className="text-xs text-zinc-500">{date}</p>
      </div>
      <Badge variant="outline">{tag}</Badge>
    </li>
  );
}
