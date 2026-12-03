import { createContext, useContext } from "react";
import type { Catalog } from "./catalog";

export type CatalogState =
  | { status: "loading"; catalog: null; error: null }
  | { status: "ready"; catalog: Catalog; error: null }
  | { status: "error"; catalog: null; error: string };

export const CatalogContext = createContext<CatalogState>({ status: "loading", catalog: null, error: null });

export function useCatalog() {
  return useContext(CatalogContext);
}
