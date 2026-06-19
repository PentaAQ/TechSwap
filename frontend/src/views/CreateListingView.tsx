import { useMemo, useRef, useState } from "react";
import {
  Cpu,
  HardDrive,
  Layers,
  MemoryStick,
  Monitor,
  SquareStack,
  Check,
  ChevronLeft,
  ChevronRight,
  UploadCloud,
  ScanLine,
  ImagePlus,
  PartyPopper,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { Input, Select, Textarea } from "../components/ui/Input";
import { Badge } from "../components/ui/Badge";
import type { DiagnosticScreenshot, Product, ProductCategory, User } from "../types";
import { deriveTechTags } from "../utils/techTags";
import { resolveListingImageUrls } from "../utils/listingImages";
import { inferDiagnosticTool } from "../utils/diagnosticTool";
import { uploadListingFile } from "../services/djangoApi";

interface CreateListingViewProps {
  currentUser: User | null;
  prefill?: {
    title: string;
    description: string;
    category?: ProductCategory;
    price?: string;
  } | null;
  onCreate: (p: Product) => void;
  onGoToMyListings: () => void;
  onViewInMarketplace: (product: Product) => void;
  onGoToMarketplace: () => void;
}

const STEPS = [
  { id: 1, label: "Categoría" },
  { id: 2, label: "Básicos" },
  { id: 3, label: "Specs técnicas" },
  { id: 4, label: "Evidencia" },
] as const;

const CATS: {
  value: ProductCategory;
  label: string;
  icon: typeof Cpu;
  hint: string;
}[] = [
  { value: "Laptop", label: "Portátil", icon: Monitor, hint: "Notebooks, ultrabooks, máquinas de desarrollo." },
  { value: "GPU", label: "GPU", icon: Layers, hint: "Tarjetas gráficas discretas." },
  { value: "CPU", label: "CPU", icon: Cpu, hint: "Procesadores, todos los sockets." },
  { value: "SSD", label: "SSD", icon: HardDrive, hint: "NVMe, SATA, internos." },
  { value: "RAM", label: "RAM", icon: MemoryStick, hint: "Kits de escritorio y SODIMM." },
  { value: "Motherboard", label: "Placa base", icon: SquareStack, hint: "Placas y chipsets." },
];

const CONDITIONS = [
  { value: "Like New", label: "Como nuevo" },
  { value: "Excellent", label: "Excelente" },
  { value: "Good", label: "Bueno" },
  { value: "Fair", label: "Regular" },
  { value: "For Parts", label: "Para piezas" },
];

interface UploadedFile {
  name: string;
  url: string;
  tool?: DiagnosticScreenshot["tool"];
}

interface DraftState {
  category?: ProductCategory;
  title: string;
  description: string;
  price: string;
  condition: string;
  cpu: string;
  cpuCores: string;
  ramGb: string;
  ramSpeedMhz: string;
  ramType: string;
  gpu: string;
  vramGb: string;
  storageGb: string;
  storageType: string;
  readSpeedMbs: string;
  writeSpeedMbs: string;
  tbwWritten: string;
  tbwRated: string;
  batteryHealthPct: string;
  cycleCount: string;
  socket: string;
  chipset: string;
  pboEnabled: boolean;
  undervolted: boolean;
  diagnosticFiles: UploadedFile[];
  photos: UploadedFile[];
}

const emptyDraft: DraftState = {
  category: undefined,
  title: "",
  description: "",
  price: "",
  condition: "Excellent",
  cpu: "",
  cpuCores: "",
  ramGb: "",
  ramSpeedMhz: "",
  ramType: "DDR5",
  gpu: "",
  vramGb: "",
  storageGb: "",
  storageType: "NVMe",
  readSpeedMbs: "",
  writeSpeedMbs: "",
  tbwWritten: "",
  tbwRated: "",
  batteryHealthPct: "",
  cycleCount: "",
  socket: "",
  chipset: "",
  pboEnabled: false,
  undervolted: false,
  diagnosticFiles: [],
  photos: [],
};

export function CreateListingView({
  currentUser,
  prefill,
  onCreate,
  onGoToMyListings,
  onViewInMarketplace,
  onGoToMarketplace,
}: CreateListingViewProps) {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<DraftState>(() => ({
    ...emptyDraft,
    category: prefill?.category,
    title: prefill?.title ?? "",
    description: prefill?.description ?? "",
    price: prefill?.price ?? "",
  }));
  const [submitted, setSubmitted] = useState(false);
  const [createdProduct, setCreatedProduct] = useState<Product | null>(null);

  const [uploading, setUploading] = useState(false);

  const update = <K extends keyof DraftState>(k: K, v: DraftState[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));

  const stepHint = useMemo(() => {
    if (step === 1 && !draft.category) return "Selecciona una categoría.";
    if (step === 2) {
      if (draft.title.trim().length <= 3) return "El título debe tener más de 3 caracteres.";
      if (draft.description.trim().length <= 10) return "La descripción es muy corta.";
      if (Number(draft.price) <= 0) return "Indica un precio válido.";
    }
    if (step === 3 && !listingSpecsValid(draft)) {
      return "Completa las especificaciones obligatorias.";
    }
    if (step === 4) {
      if (draft.photos.length < 1) return "Añade al menos una foto.";
      if (draft.diagnosticFiles.length < 1) return "Añade al menos una captura diagnóstica.";
    }
    return null;
  }, [step, draft]);

  const canNext = useMemo(() => {
    if (step === 1) return !!draft.category;
    if (step === 2)
      return (
        draft.title.trim().length > 3 &&
        draft.description.trim().length > 10 &&
        Number(draft.price) > 0
      );
    if (step === 3) return listingSpecsValid(draft);
    if (step === 4) return draft.photos.length >= 1 && draft.diagnosticFiles.length >= 1;
    return true;
  }, [step, draft]);

  const submit = () => {
    if (!draft.category) return;
    const perf = {
      cpu: draft.category === "Motherboard" ? undefined : draft.cpu || undefined,
      cpuCores: Number(draft.cpuCores) || undefined,
      ramGb: Number(draft.ramGb) || undefined,
      ramSpeedMhz: Number(draft.ramSpeedMhz) || undefined,
      ramType: (draft.ramType as "DDR4" | "DDR5" | "LPDDR5") || undefined,
      gpu: draft.category === "Motherboard" ? undefined : draft.gpu || undefined,
      vramGb: Number(draft.vramGb) || undefined,
      storageGb: Number(draft.storageGb) || undefined,
      storageType: (draft.storageType as "NVMe" | "SATA SSD" | "HDD") || undefined,
      readSpeedMbs: Number(draft.readSpeedMbs) || undefined,
      writeSpeedMbs: Number(draft.writeSpeedMbs) || undefined,
      tbwWritten: Number(draft.tbwWritten) || undefined,
      tbwRated: Number(draft.tbwRated) || undefined,
      socket: draft.socket || undefined,
      chipset: draft.chipset || undefined,
      pboEnabled: draft.pboEnabled || undefined,
      undervolted: draft.undervolted || undefined,
    };
    const { thumbnailUrl, galleryUrls } = resolveListingImageUrls(
      draft.photos.map((p) => p.url),
      draft.category,
    );
    const newProduct: Product = {
      id: `p-${Date.now()}`,
      title: draft.title,
      category: draft.category,
      price: Number(draft.price),
      description: draft.description,
      thumbnailUrl,
      galleryUrls,
      condition: draft.condition as Product["condition"],
      specs: {
        performance: perf,
        physical: {
          cosmeticGrade: "A",
          batteryHealthPct: Number(draft.batteryHealthPct) || undefined,
          cycleCount: Number(draft.cycleCount) || undefined,
          hasOriginalBox: true,
          hasOriginalAccessories: true,
        },
      },
      diagnosticScreenshots: draft.diagnosticFiles.map((f, i) => ({
        id: `${Date.now()}-d-${i}`,
        tool: f.tool ?? inferDiagnosticTool(f.name),
        caption: f.name,
        imageUrl: f.url,
      })),
      lifecycle: {
        manufacturedYear: new Date().getFullYear() - 1,
        yearsOfUse: 1,
        previousOwners: 1,
        repairs: [],
      },
      techTags: deriveTechTags(draft.category, perf),
      seller: {
        id: currentUser?.id ?? "u-self",
        username: currentUser?.username ?? "tú",
        avatarUrl:
          currentUser?.avatarUrl ??
          "https://api.dicebear.com/9.x/identicon/svg?seed=you&backgroundColor=10b981",
        trustBadges: currentUser?.trustBadges ?? ["Verified"],
        fulfillmentRatePct: currentUser?.reputation.fulfillmentRatePct ?? 100,
        cancellationRatePct: currentUser?.reputation.cancellationRatePct ?? 0,
        technicalTrustScore: currentUser?.reputation.technicalTrustScore ?? 90,
        totalSales: currentUser?.reputation.totalSales ?? 0,
        memberSince: currentUser?.memberSince ?? new Date().toISOString(),
      },
      reviews: [],
      stock: 1,
      active: true,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onCreate(newProduct);
    setCreatedProduct(newProduct);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
        <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/30">
          <PartyPopper size={22} />
        </div>
        <h1 className="text-2xl font-bold text-zinc-100">Publicación creada.</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Tu hardware ya está activo en TechSwap. Los compradores pueden solicitar
          verificación técnica o iniciar una custodia.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={() => {
            setSubmitted(false);
            setCreatedProduct(null);
            setDraft(emptyDraft);
            setStep(1);
          }}>
            Crear otra
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (createdProduct) onViewInMarketplace(createdProduct);
              else onGoToMarketplace();
            }}
          >
            Ver en mercado
          </Button>
          <Button onClick={onGoToMyListings}>
            {currentUser ? "Ver mis publicaciones" : "Iniciar sesión para gestionar"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-100">Publica tu hardware</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Asistente guiado — la evidencia diagnóstica aumenta la confianza del comprador y la tasa de venta.
        </p>
      </header>

      <ol className="mb-8 flex items-center gap-2">
        {STEPS.map((s, i) => {
          const active = s.id === step;
          const done = s.id < step;
          return (
            <li key={s.id} className="flex flex-1 items-center gap-2">
              <div
                className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-mono font-semibold ring-1 ${
                  done
                    ? "bg-emerald-500 text-slate-950 ring-emerald-400"
                    : active
                    ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/60"
                    : "bg-zinc-900 text-zinc-500 ring-zinc-800"
                }`}
              >
                {done ? <Check size={12} /> : s.id}
              </div>
              <span
                className={`hidden text-xs font-medium sm:inline ${
                  active
                    ? "text-emerald-300"
                    : done
                    ? "text-zinc-300"
                    : "text-zinc-500"
                }`}
              >
                {s.label}
              </span>
              {i < STEPS.length - 1 && (
                <div
                  className={`h-px flex-1 ${
                    done ? "bg-emerald-500/60" : "bg-zinc-800"
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6">
        {step === 1 && (
          <StepCategory
            value={draft.category}
            onChange={(c) => update("category", c)}
          />
        )}
        {step === 2 && (
          <StepBasics draft={draft} onChange={update} />
        )}
        {step === 3 && (
          <StepSpecs draft={draft} onChange={update} />
        )}
        {step === 4 && (
          <StepEvidence
            diagnostics={draft.diagnosticFiles}
            photos={draft.photos}
            uploading={uploading}
            onUpload={async (files, kind) => {
              setUploading(true);
              try {
                const uploaded: UploadedFile[] = [];
                for (const file of files) {
                  const res = await uploadListingFile(file, kind);
                  uploaded.push({
                    name: res.caption,
                    url: res.url,
                    tool:
                      kind === "diagnostic"
                        ? (res.tool as DiagnosticScreenshot["tool"])
                        : undefined,
                  });
                }
                if (kind === "diagnostic") {
                  update("diagnosticFiles", [...draft.diagnosticFiles, ...uploaded]);
                } else {
                  update("photos", [...draft.photos, ...uploaded]);
                }
              } finally {
                setUploading(false);
              }
            }}
            onRemoveDiagnostic={(i) =>
              update(
                "diagnosticFiles",
                draft.diagnosticFiles.filter((_, idx) => idx !== i),
              )
            }
            onRemovePhoto={(i) =>
              update(
                "photos",
                draft.photos.filter((_, idx) => idx !== i),
              )
            }
          />
        )}
      </div>

      {stepHint && !canNext && (
        <p className="mt-4 text-center text-xs text-amber-300">{stepHint}</p>
      )}

      <div className="mt-6 flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          disabled={step === 1}
          leftIcon={<ChevronLeft size={14} />}
        >
          Atrás
        </Button>

        {step < STEPS.length ? (
          <Button
            onClick={() => setStep((s) => s + 1)}
            disabled={!canNext}
            rightIcon={<ChevronRight size={14} />}
          >
            Continuar
          </Button>
        ) : (
          <Button onClick={submit} disabled={!canNext} leftIcon={<Check size={14} />}>
            Publicar artículo
          </Button>
        )}
      </div>
    </div>
  );
}

function StepCategory({
  value,
  onChange,
}: {
  value?: ProductCategory;
  onChange: (c: ProductCategory) => void;
}) {
  return (
    <div>
      <h2 className="mb-1 text-sm font-semibold text-zinc-100">
        ¿Qué estás vendiendo?
      </h2>
      <p className="mb-4 text-xs text-zinc-500">
        Elige una categoría — adaptaremos los campos técnicos requeridos en el siguiente paso.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {CATS.map(({ value: v, label, icon: Icon, hint }) => {
          const active = value === v;
          return (
            <button
              key={v}
              onClick={() => onChange(v)}
              className={`group flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all ${
                active
                  ? "border-emerald-500/50 bg-emerald-500/5 ring-1 ring-emerald-500/30"
                  : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
              }`}
            >
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  active ? "bg-emerald-500/10 text-emerald-400" : "bg-zinc-900 text-zinc-400"
                }`}
              >
                <Icon size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-100">{label}</p>
                <p className="mt-0.5 text-[11px] text-zinc-500">{hint}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StepBasics({
  draft,
  onChange,
}: {
  draft: DraftState;
  onChange: <K extends keyof DraftState>(k: K, v: DraftState[K]) => void;
}) {
  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-zinc-100">Detalles básicos</h2>
      <Input
        label="Título"
        placeholder="ej. ThinkPad X1 Carbon Gen 11 — Dev Edition"
        value={draft.title}
        onChange={(e) => onChange("title", e.target.value)}
      />
      <Textarea
        label="Descripción"
        placeholder="¿Para qué usabas esto? ¿Algún detalle? ¿Por qué lo vendes?"
        rows={4}
        value={draft.description}
        onChange={(e) => onChange("description", e.target.value)}
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Precio pedido (USD)"
          type="number"
          placeholder="1149"
          value={draft.price}
          onChange={(e) => onChange("price", e.target.value)}
        />
        <Select
          label="Condición"
          value={draft.condition}
          onChange={(e) => onChange("condition", e.target.value)}
          options={CONDITIONS.map((c) => ({ label: c.label, value: c.value }))}
        />
      </div>
    </div>
  );
}

function StepSpecs({
  draft,
  onChange,
}: {
  draft: DraftState;
  onChange: <K extends keyof DraftState>(k: K, v: DraftState[K]) => void;
}) {
  const cat = draft.category;
  const catLabel = CATS.find((c) => c.value === cat)?.label ?? cat;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-100">
          Specs técnicas · {catLabel}
        </h2>
        <Badge variant="emerald">{catLabel}</Badge>
      </div>
      <p className="text-xs text-zinc-500">
        Estos campos se adaptan a la categoría elegida. Completa los que apliquen a tu artículo.
      </p>

      {(cat === "Laptop" || cat === "CPU") && (
        <div className="grid grid-cols-2 gap-3 animate-in">
          <Input
            label="Modelo de CPU"
            placeholder="Intel Core i7-1365U"
            value={draft.cpu}
            onChange={(e) => onChange("cpu", e.target.value)}
          />
          <Input
            label="Núcleos"
            type="number"
            placeholder="10"
            value={draft.cpuCores}
            onChange={(e) => onChange("cpuCores", e.target.value)}
          />
          {cat === "CPU" && (
            <div className="col-span-2 flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={draft.pboEnabled}
                  onChange={(e) => onChange("pboEnabled", e.target.checked)}
                />
                PBO activo
              </label>
              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={draft.undervolted}
                  onChange={(e) => onChange("undervolted", e.target.checked)}
                />
                Subvoltaje estable
              </label>
            </div>
          )}
          {cat === "Laptop" && (
            <>
              <Input
                label="RAM (GB)"
                type="number"
                placeholder="32"
                value={draft.ramGb}
                onChange={(e) => onChange("ramGb", e.target.value)}
              />
              <Input
                label="Velocidad RAM (MT/s)"
                type="number"
                placeholder="5600"
                value={draft.ramSpeedMhz}
                onChange={(e) => onChange("ramSpeedMhz", e.target.value)}
              />
              <Input
                label="Salud de batería (%)"
                type="number"
                placeholder="94"
                value={draft.batteryHealthPct}
                onChange={(e) => onChange("batteryHealthPct", e.target.value)}
              />
              <Input
                label="Ciclos de batería"
                type="number"
                placeholder="142"
                value={draft.cycleCount}
                onChange={(e) => onChange("cycleCount", e.target.value)}
              />
            </>
          )}
        </div>
      )}

      {cat === "GPU" && (
        <div className="grid grid-cols-2 gap-3 animate-in">
          <Input
            label="Modelo de GPU"
            placeholder="NVIDIA GeForce RTX 4090"
            value={draft.gpu}
            onChange={(e) => onChange("gpu", e.target.value)}
          />
          <Input
            label="VRAM (GB)"
            type="number"
            placeholder="24"
            value={draft.vramGb}
            onChange={(e) => onChange("vramGb", e.target.value)}
          />
          <div className="col-span-2 flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={draft.undervolted}
                onChange={(e) => onChange("undervolted", e.target.checked)}
              />
              Subvoltaje estable
            </label>
          </div>
        </div>
      )}

      {cat === "SSD" && (
        <div className="grid grid-cols-2 gap-3 animate-in">
          <Input
            label="Capacidad (GB)"
            type="number"
            placeholder="2048"
            value={draft.storageGb}
            onChange={(e) => onChange("storageGb", e.target.value)}
          />
          <Select
            label="Interfaz"
            value={draft.storageType}
            onChange={(e) => onChange("storageType", e.target.value)}
            options={["NVMe", "SATA SSD", "HDD"].map((v) => ({ label: v, value: v }))}
          />
          <Input
            label="Velocidad lectura (MB/s)"
            type="number"
            placeholder="7450"
            value={draft.readSpeedMbs}
            onChange={(e) => onChange("readSpeedMbs", e.target.value)}
          />
          <Input
            label="Velocidad escritura (MB/s)"
            type="number"
            placeholder="6900"
            value={draft.writeSpeedMbs}
            onChange={(e) => onChange("writeSpeedMbs", e.target.value)}
          />
          <Input
            label="TBW escrito"
            type="number"
            placeholder="84"
            value={draft.tbwWritten}
            onChange={(e) => onChange("tbwWritten", e.target.value)}
          />
          <Input
            label="TBW valorado"
            type="number"
            placeholder="1200"
            value={draft.tbwRated}
            onChange={(e) => onChange("tbwRated", e.target.value)}
          />
        </div>
      )}

      {cat === "RAM" && (
        <div className="grid grid-cols-2 gap-3 animate-in">
          <Input
            label="Capacidad (GB)"
            type="number"
            placeholder="64"
            value={draft.ramGb}
            onChange={(e) => onChange("ramGb", e.target.value)}
          />
          <Select
            label="Tipo"
            value={draft.ramType}
            onChange={(e) => onChange("ramType", e.target.value)}
            options={["DDR4", "DDR5", "LPDDR5"].map((v) => ({ label: v, value: v }))}
          />
          <Input
            label="Velocidad (MT/s)"
            type="number"
            placeholder="6000"
            value={draft.ramSpeedMhz}
            onChange={(e) => onChange("ramSpeedMhz", e.target.value)}
          />
        </div>
      )}

      {cat === "Motherboard" && (
        <div className="grid grid-cols-2 gap-3 animate-in">
          <Input
            label="Socket"
            placeholder="AM5"
            value={draft.socket}
            onChange={(e) => onChange("socket", e.target.value)}
          />
          <Input
            label="Chipset"
            placeholder="X670E"
            value={draft.chipset}
            onChange={(e) => onChange("chipset", e.target.value)}
          />
        </div>
      )}
    </div>
  );
}

function StepEvidence({
  diagnostics,
  photos,
  uploading,
  onUpload,
  onRemoveDiagnostic,
  onRemovePhoto,
}: {
  diagnostics: UploadedFile[];
  photos: UploadedFile[];
  uploading: boolean;
  onUpload: (files: FileList | File[], kind: "photo" | "diagnostic") => Promise<void>;
  onRemoveDiagnostic: (i: number) => void;
  onRemovePhoto: (i: number) => void;
}) {
  const [dragOverDiag, setDragOverDiag] = useState(false);
  const [dragOverPhoto, setDragOverPhoto] = useState(false);
  const inputDiagRef = useRef<HTMLInputElement>(null);
  const inputPhotoRef = useRef<HTMLInputElement>(null);

  const pickFiles = async (
    fileList: FileList | null,
    kind: "photo" | "diagnostic",
  ) => {
    if (!fileList || fileList.length === 0) return;
    await onUpload(Array.from(fileList), kind);
  };

  return (
    <div className="space-y-5">
      <h2 className="text-sm font-semibold text-zinc-100">Sube la evidencia técnica</h2>
      <p className="text-xs text-zinc-500">
        Las capturas diagnósticas (CPU-Z, CrystalDiskInfo, Informe de batería, etc.) aumentan
        drásticamente la confianza del comprador y reducen el tiempo de venta.
      </p>
      {uploading && (
        <p className="text-xs text-cyan-300">Subiendo archivos al servidor…</p>
      )}

      <input
        ref={inputDiagRef}
        type="file"
        accept="image/*,.html"
        multiple
        className="hidden"
        onChange={(e) => void pickFiles(e.target.files, "diagnostic")}
      />
      <input
        ref={inputPhotoRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => void pickFiles(e.target.files, "photo")}
      />

      <Dropzone
        title="Capturas diagnósticas"
        hint="Arrastra informes de CPU-Z / GPU-Z / CrystalDiskInfo / Cinebench aquí, o haz clic para añadir."
        icon={<ScanLine size={18} className="text-cyan-400" />}
        files={diagnostics.map((f) => f.name)}
        onRemove={onRemoveDiagnostic}
        onAdd={() => inputDiagRef.current?.click()}
        onDropFiles={(files) => void onUpload(files, "diagnostic")}
        dragOver={dragOverDiag}
        onDragChange={setDragOverDiag}
        accentClass="border-cyan-500/40 bg-cyan-500/5"
        disabled={uploading}
      />

      <Dropzone
        title="Fotos del producto"
        hint="Sube fotos limpias y bien iluminadas. Recomendamos al menos 3 ángulos."
        icon={<ImagePlus size={18} className="text-violet-400" />}
        files={photos.map((f) => f.name)}
        onRemove={onRemovePhoto}
        onAdd={() => inputPhotoRef.current?.click()}
        onDropFiles={(files) => void onUpload(files, "photo")}
        dragOver={dragOverPhoto}
        onDragChange={setDragOverPhoto}
        accentClass="border-violet-500/40 bg-violet-500/5"
        disabled={uploading}
      />
    </div>
  );
}

function Dropzone({
  title,
  hint,
  icon,
  files,
  onRemove,
  onAdd,
  onDropFiles,
  dragOver,
  onDragChange,
  accentClass,
  disabled,
}: {
  title: string;
  hint: string;
  icon: React.ReactNode;
  files: string[];
  onRemove: (i: number) => void;
  onAdd: () => void;
  onDropFiles: (files: File[]) => void;
  dragOver: boolean;
  onDragChange: (v: boolean) => void;
  accentClass: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-medium text-zinc-100">{title}</h3>
        <span className="ml-auto font-mono text-[11px] text-zinc-500">
          {files.length} {files.length === 1 ? "archivo" : "archivos"}
        </span>
      </div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          onDragChange(true);
        }}
        onDragLeave={() => onDragChange(false)}
        onDrop={(e) => {
          e.preventDefault();
          onDragChange(false);
          if (disabled) return;
          onDropFiles(Array.from(e.dataTransfer.files));
        }}
        onClick={() => {
          if (!disabled) onAdd();
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed py-8 text-center transition-colors ${
          dragOver ? accentClass : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
        } ${disabled ? "pointer-events-none opacity-60" : ""}`}
      >
        <UploadCloud size={22} className="text-zinc-400" />
        <p className="text-sm text-zinc-300">Suelta archivos o haz clic para subir</p>
        <p className="text-xs text-zinc-500">{hint}</p>
      </div>
      {files.length > 0 && (
        <ul className="mt-3 grid gap-1.5">
          {files.map((f, i) => (
            <li
              key={i}
              className="flex items-center justify-between rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
            >
              <span className="font-mono text-zinc-300">{f}</span>
              <button
                type="button"
                onClick={() => onRemove(i)}
                className="text-zinc-500 hover:text-rose-400"
              >
                Eliminar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function listingSpecsValid(draft: DraftState): boolean {
  if (!draft.category) return false;
  switch (draft.category) {
    case "GPU":
      return !!draft.gpu.trim() && Number(draft.vramGb) > 0;
    case "CPU":
      return !!draft.cpu.trim();
    case "SSD":
      return Number(draft.readSpeedMbs) > 0;
    case "RAM":
      return Number(draft.ramGb) > 0;
    case "Laptop":
      return !!draft.cpu.trim() && Number(draft.ramGb) > 0;
    case "Motherboard":
      return !!draft.socket.trim() && !!draft.chipset.trim();
    default:
      return true;
  }
}
