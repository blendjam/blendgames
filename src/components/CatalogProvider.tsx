import { useEffect, useState, type ReactNode } from "react";
import { loadCatalog } from "@/lib/catalog";
import { CatalogContext, type CatalogState } from "@/lib/catalog-context";

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CatalogState>({ status: "loading", catalog: null, error: null });

  useEffect(() => {
    let cancelled = false;
    loadCatalog()
      .then((catalog) => !cancelled && setState({ status: "ready", catalog, error: null }))
      .catch((err) => {
        console.error("Unable to load games", err);
        if (!cancelled) setState({ status: "error", catalog: null, error: "We couldn't load the games right now." });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return <CatalogContext.Provider value={state}>{children}</CatalogContext.Provider>;
}
