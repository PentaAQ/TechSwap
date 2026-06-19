import type { DiagnosticScreenshot } from "../types";

const TOOL_HINTS: [DiagnosticScreenshot["tool"], string[]][] = [
  ["CPU-Z", ["cpu-z", "cpuz"]],
  ["GPU-Z", ["gpu-z", "gpuz"]],
  ["CrystalDiskInfo", ["crystaldisk", "cdi"]],
  ["HWiNFO", ["hwinfo"]],
  ["AIDA64", ["aida64", "aida"]],
  ["Cinebench", ["cinebench"]],
  ["3DMark", ["3dmark"]],
  ["BatteryReport", ["battery", "bateria", "informebateria"]],
];

export function inferDiagnosticTool(filename: string): DiagnosticScreenshot["tool"] {
  const lower = filename.toLowerCase();
  for (const [tool, hints] of TOOL_HINTS) {
    if (hints.some((h) => lower.includes(h))) return tool;
  }
  return "CPU-Z";
}
