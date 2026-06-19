import { useCallback, useState } from "react";

export type DetailMode = "simple" | "advanced";

const STORAGE_KEY = "techswap-detail-mode";

export function useDetailMode() {
  const [mode, setModeState] = useState<DetailMode>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored === "simple" ? "simple" : "advanced";
    } catch {
      return "advanced";
    }
  });

  const setMode = useCallback((next: DetailMode) => {
    setModeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const toggle = useCallback(() => {
    setMode(mode === "simple" ? "advanced" : "simple");
  }, [mode, setMode]);

  return { mode, setMode, toggle, isSimple: mode === "simple" };
}
