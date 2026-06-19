import type { Product, ProductCategory, PerformanceSpecs } from "../types";

export function deriveTechTags(
  category: ProductCategory,
  specs: PerformanceSpecs,
): string[] {
  const tags: string[] = [];

  if (category === "Laptop" || category === "CPU") {
    if ((specs.cpuCores ?? 0) >= 12) tags.push("Compilación Rápida");
    if ((specs.cpuCores ?? 0) >= 8) tags.push("Ideal para Docker");
    if ((specs.ramGb ?? 0) >= 32) tags.push("Apto para Machine Learning");
    if ((specs.ramGb ?? 0) >= 16) tags.push("Compatible con IDEs pesados");
    if (specs.pboEnabled) tags.push("PBO activo");
    if (specs.undervolted) tags.push("Subvoltaje estable");
  }

  if (category === "GPU") {
    if ((specs.vramGb ?? 0) >= 16) tags.push("Listo para inferencia LLM");
    if ((specs.vramGb ?? 0) >= 12) tags.push("Apto para Machine Learning");
    if ((specs.vramGb ?? 0) >= 8) tags.push("Compatible con Stable Diffusion");
    if (specs.undervolted) tags.push("Subvoltaje estable");
  }

  if (category === "Motherboard" && specs.socket) {
    tags.push(`Socket ${specs.socket}`);
    if (specs.chipset) tags.push(specs.chipset);
  }

  if (category === "SSD") {
    if ((specs.readSpeedMbs ?? 0) >= 6000) tags.push("I/O ultrarrápida");
    const wearRatio =
      specs.tbwWritten && specs.tbwRated
        ? specs.tbwWritten / specs.tbwRated
        : 0;
    if (wearRatio < 0.2) tags.push("Desgaste mínimo");
    if (wearRatio < 0.5) tags.push("Durabilidad saludable");
  }

  if (category === "RAM") {
    if ((specs.ramGb ?? 0) >= 64) tags.push("Cargas de trabajo masivas");
    if ((specs.ramSpeedMhz ?? 0) >= 6000) tags.push("Alta frecuencia");
  }

  if (category === "Laptop" && (specs.displayHz ?? 0) >= 120) {
    tags.push("Editor fluido");
  }

  return tags;
}

export function pickSuperior(
  values: (number | undefined)[],
  higherIsBetter = true,
): number {
  const defined = values
    .map((v, i) => ({ v, i }))
    .filter((x) => typeof x.v === "number");
  if (defined.length === 0) return -1;
  const sorted = [...defined].sort((a, b) =>
    higherIsBetter ? (b.v as number) - (a.v as number) : (a.v as number) - (b.v as number),
  );
  return sorted[0].i;
}

export function filterProducts(
  products: Product[],
  options: {
    query?: string;
    category?: ProductCategory | "All";
    priceMin?: number;
    priceMax?: number;
    condition?: string;
    minRamGb?: number;
    minVramGb?: number;
    cpuFamily?: string;
    ramType?: string;
    minBatteryHealth?: number;
    maxTbwUsedPct?: number;
    minReadSpeed?: number;
    minRamSpeedMhz?: number;
    socket?: string;
    chipset?: string;
  },
): Product[] {
  return products.filter((p) => {
    if (!p.active) return false;
    if (
      options.query &&
      !`${p.title} ${p.description} ${p.techTags.join(" ")}`
        .toLowerCase()
        .includes(options.query.toLowerCase())
    )
      return false;
    if (options.category && options.category !== "All" && p.category !== options.category)
      return false;
    if (typeof options.priceMin === "number" && p.price < options.priceMin)
      return false;
    if (typeof options.priceMax === "number" && p.price > options.priceMax)
      return false;
    if (options.condition && options.condition !== "Any" && p.condition !== options.condition)
      return false;

    if (
      typeof options.minRamGb === "number" &&
      (p.specs.performance.ramGb ?? 0) < options.minRamGb
    )
      return false;
    if (
      typeof options.minVramGb === "number" &&
      (p.specs.performance.vramGb ?? 0) < options.minVramGb
    )
      return false;
    if (
      options.cpuFamily &&
      !(p.specs.performance.cpu ?? "").toLowerCase().includes(options.cpuFamily.toLowerCase())
    )
      return false;
    if (
      options.ramType &&
      options.ramType !== "Any" &&
      p.specs.performance.ramType !== options.ramType
    )
      return false;
    if (
      typeof options.minBatteryHealth === "number" &&
      (p.specs.physical.batteryHealthPct ?? 0) < options.minBatteryHealth
    )
      return false;
    if (
      typeof options.minReadSpeed === "number" &&
      (p.specs.performance.readSpeedMbs ?? 0) < options.minReadSpeed
    )
      return false;
    if (
      typeof options.minRamSpeedMhz === "number" &&
      (p.specs.performance.ramSpeedMhz ?? 0) < options.minRamSpeedMhz
    )
      return false;
    if (
      options.socket &&
      !(p.specs.performance.socket ?? p.specs.performance.cpu ?? "")
        .toLowerCase()
        .includes(options.socket.toLowerCase())
    )
      return false;
    if (
      options.chipset &&
      !(p.specs.performance.chipset ?? p.specs.performance.gpu ?? "")
        .toLowerCase()
        .includes(options.chipset.toLowerCase())
    )
      return false;
    if (typeof options.maxTbwUsedPct === "number") {
      const used =
        p.specs.performance.tbwWritten && p.specs.performance.tbwRated
          ? (p.specs.performance.tbwWritten / p.specs.performance.tbwRated) * 100
          : 0;
      if (used > options.maxTbwUsedPct) return false;
    }

    return true;
  });
}
