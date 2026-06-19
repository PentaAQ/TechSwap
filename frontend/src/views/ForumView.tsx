import { useState } from "react";
import {
  MessageSquareCode,
  Plus,
  ThumbsUp,
  Tag,
  MessagesSquare,
  Package,
  ChevronRight,
} from "lucide-react";
import type { ForumThread, HardwareRequest, User } from "../types";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import { Input, Textarea, Select } from "../components/ui/Input";

interface ForumViewProps {
  threads: ForumThread[];
  requests: HardwareRequest[];
  currentUser: User | null;
  onAddThread: (t: ForumThread) => void;
  onAddRequest: (r: HardwareRequest) => void;
  onUpvote: (id: string) => void;
  onOfferHardware: (request: HardwareRequest) => void;
}

const CATEGORY_ES: Record<string, string> = {
  "Tuning": "Tuning",
  "Optimization": "Optimización",
  "Troubleshooting": "Soporte técnico",
  "Builds": "Montajes",
  "General": "General",
};

const THREAD_CATEGORIES = [
  { value: "Tuning", label: "Tuning" },
  { value: "Optimization", label: "Optimización" },
  { value: "Troubleshooting", label: "Soporte técnico" },
  { value: "Builds", label: "Montajes" },
  { value: "General", label: "General" },
];

export function ForumView({
  threads,
  requests,
  currentUser,
  onAddThread,
  onAddRequest,
  onUpvote,
  onOfferHardware,
}: ForumViewProps) {
  const [tab, setTab] = useState<"threads" | "requests">("threads");
  const [showNewThread, setShowNewThread] = useState(false);
  const [showNewRequest, setShowNewRequest] = useState(false);
  const [selectedThread, setSelectedThread] = useState<ForumThread | null>(null);
  const [offerNotice, setOfferNotice] = useState<string | null>(null);

  const authorName = currentUser?.username ?? "tú";
  const authorAvatar =
    currentUser?.avatarUrl ??
    "https://api.dicebear.com/9.x/identicon/svg?seed=you&backgroundColor=10b981";

  const [threadTitle, setThreadTitle] = useState("");
  const [threadBody, setThreadBody] = useState("");
  const [threadCategory, setThreadCategory] = useState("General");
  const [threadTags, setThreadTags] = useState("");

  const [reqTitle, setReqTitle] = useState("");
  const [reqDesc, setReqDesc] = useState("");
  const [reqBudget, setReqBudget] = useState("");
  const [reqCategory, setReqCategory] = useState("GPU");

  const submitThread = () => {
    if (!threadTitle.trim()) return;
    onAddThread({
      id: `th-${Date.now()}`,
      title: threadTitle,
      body: threadBody,
      authorUsername: authorName,
      authorAvatar,
      createdAt: new Date().toISOString().slice(0, 10),
      upvotes: 0,
      replies: 0,
      tags: threadTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      category: threadCategory as "Tuning" | "Optimization" | "Troubleshooting" | "Builds" | "General",
    });
    setThreadTitle("");
    setThreadBody("");
    setThreadTags("");
    setShowNewThread(false);
  };

  const submitRequest = () => {
    if (!reqTitle.trim()) return;
    onAddRequest({
      id: `req-${Date.now()}`,
      title: reqTitle,
      description: reqDesc,
      budgetMax: Number(reqBudget) || 0,
      authorUsername: authorName,
      authorAvatar,
      createdAt: new Date().toISOString().slice(0, 10),
      offers: 0,
      requestedSpecs: [],
      status: "Open",
    });
    setReqTitle("");
    setReqDesc("");
    setReqBudget("");
    setShowNewRequest(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
            <MessageSquareCode size={20} className="text-emerald-400" /> Comunidad
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Debates técnicos y solicitudes de hardware de desarrolladores.
          </p>
        </div>
        <Button
          onClick={() =>
            tab === "threads"
              ? setShowNewThread(true)
              : setShowNewRequest(true)
          }
          leftIcon={<Plus size={14} />}
        >
          {tab === "threads" ? "Nuevo debate" : "Nueva solicitud"}
        </Button>
      </header>

      {offerNotice && (
        <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {offerNotice}
        </div>
      )}

      <div className="mb-5 flex gap-1 rounded-lg border border-zinc-800 bg-zinc-950 p-1 w-fit">
        <TabBtn
          active={tab === "threads"}
          onClick={() => setTab("threads")}
          icon={<MessagesSquare size={13} />}
          label="Debates"
        />
        <TabBtn
          active={tab === "requests"}
          onClick={() => setTab("requests")}
          icon={<Package size={13} />}
          label="Solicitudes de Hardware"
        />
      </div>

      {tab === "threads" ? (
        <ul className="space-y-3">
          {threads.map((t) => (
            <li
              key={t.id}
              className="group cursor-pointer rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-zinc-700 hover:bg-zinc-900/70"
              onClick={() => setSelectedThread(t)}
            >
              <div className="flex items-start gap-3">
                <div className="flex flex-col items-center gap-1 text-center">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpvote(t.id);
                    }}
                    className="flex h-8 w-8 flex-col items-center justify-center rounded-md border border-zinc-800 text-zinc-400 transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-300"
                    aria-label="Votar"
                  >
                    <ThumbsUp size={12} />
                    <span className="font-mono text-[10px] font-bold">{t.upvotes}</span>
                  </button>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <Badge variant="outline">
                      {CATEGORY_ES[t.category] ?? t.category}
                    </Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-emerald-300 transition-colors">
                    {t.title}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{t.body}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                    <span>@{t.authorUsername}</span>
                    <span>·</span>
                    <span>{t.createdAt}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <MessagesSquare size={10} /> {t.replies} respuestas
                    </span>
                  </div>
                  {t.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {t.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-mono text-[10px] text-zinc-400"
                        >
                          <Tag size={8} /> {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <ChevronRight size={14} className="flex-shrink-0 text-zinc-700 group-hover:text-zinc-400" />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="space-y-3">
          {requests.map((r) => (
            <li
              key={r.id}
              className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    {r.budgetMax > 0 && (
                      <Badge variant="emerald">
                        Presupuesto: ${r.budgetMax}
                      </Badge>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-100">{r.title}</h3>
                  <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{r.description}</p>
                  {r.requestedSpecs.length > 0 && (
                    <div className="mt-2 rounded-md border border-zinc-800 bg-zinc-950 p-2">
                      <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        Especificaciones requeridas
                      </p>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
                        {r.requestedSpecs.map((spec) => (
                          <div key={spec.label} className="text-[11px]">
                            <span className="text-zinc-500">{spec.label}: </span>
                            <span className="text-zinc-200">{spec.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                    <span>@{r.authorUsername}</span>
                    <span>·</span>
                    <span>{r.createdAt}</span>
                    <span>·</span>
                    <span>
                      <span className="text-emerald-400">{r.offers}</span> ofertas
                    </span>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  rightIcon={<ChevronRight size={11} />}
                  onClick={() => {
                    onOfferHardware(r);
                    setOfferNotice(
                      `Redirigido a publicar artículo para: "${r.title}". Completa el asistente para enviar tu oferta.`,
                    );
                  }}
                >
                  Tengo esto
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={showNewThread}
        onClose={() => setShowNewThread(false)}
        title="Nuevo debate"
      >
        <div className="space-y-4">
          <Input
            label="Título"
            placeholder="ej. ¿Portátil AMD vs Intel para compilación Rust?"
            value={threadTitle}
            onChange={(e) => setThreadTitle(e.target.value)}
          />
          <Textarea
            label="Cuerpo"
            placeholder="Comparte contexto, specs o tu pregunta..."
            rows={4}
            value={threadBody}
            onChange={(e) => setThreadBody(e.target.value)}
          />
          <Select
            label="Categoría"
            value={threadCategory}
            onChange={(e) => setThreadCategory(e.target.value)}
            options={THREAD_CATEGORIES.map((c) => ({ label: c.label, value: c.value }))}
          />
          <Input
            label="Etiquetas (separadas por coma)"
            placeholder="portátil, rendimiento, rust"
            value={threadTags}
            onChange={(e) => setThreadTags(e.target.value)}
          />
          <div className="flex gap-2 pt-1">
            <Button variant="outline" fullWidth onClick={() => setShowNewThread(false)}>
              Cancelar
            </Button>
            <Button fullWidth onClick={submitThread}>
              Publicar debate
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={showNewRequest}
        onClose={() => setShowNewRequest(false)}
        title="Solicitud de Hardware"
      >
        <div className="space-y-4">
          <Input
            label="Título"
            placeholder="ej. Buscando GPU VRAM ≥ 24GB para inferencia LLM"
            value={reqTitle}
            onChange={(e) => setReqTitle(e.target.value)}
          />
          <Textarea
            label="Descripción"
            placeholder="Describe tu caso de uso, specs mínimas, etc."
            rows={3}
            value={reqDesc}
            onChange={(e) => setReqDesc(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Categoría"
              value={reqCategory}
              onChange={(e) => setReqCategory(e.target.value)}
              options={[
                "Laptop",
                "GPU",
                "CPU",
                "SSD",
                "RAM",
                "Motherboard",
              ].map((v) => ({ label: v, value: v }))}
            />
            <Input
              label="Presupuesto máximo (USD)"
              type="number"
              placeholder="1200"
              value={reqBudget}
              onChange={(e) => setReqBudget(e.target.value)}
            />
          </div>
          <div className="flex gap-2 pt-1">
            <Button
              variant="outline"
              fullWidth
              onClick={() => setShowNewRequest(false)}
            >
              Cancelar
            </Button>
            <Button fullWidth onClick={submitRequest} rightIcon={<ChevronRight size={13} />}>
              Enviar oferta
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!selectedThread}
        onClose={() => setSelectedThread(null)}
        title={selectedThread?.title ?? "Debate"}
      >
        {selectedThread && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">
                {CATEGORY_ES[selectedThread.category] ?? selectedThread.category}
              </Badge>
              <span className="text-xs text-zinc-500">@{selectedThread.authorUsername}</span>
              <span className="text-xs text-zinc-500">· {selectedThread.createdAt}</span>
            </div>
            <p className="leading-relaxed text-zinc-300">{selectedThread.body}</p>
            {selectedThread.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {selectedThread.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
            <p className="text-xs text-zinc-500">
              {selectedThread.upvotes} votos · {selectedThread.replies} respuestas
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
        active
          ? "bg-zinc-800 text-zinc-100"
          : "text-zinc-400 hover:text-zinc-200"
      }`}
    >
      {icon} {label}
    </button>
  );
}
