import { createContext, useContext } from "react";
import type { Catalog } from "@/lib/catalog";

export type ToastKind = "ok" | "error" | "info";

export type AdminCtx = {
  catalog: Catalog;
  setCatalog: (c: Catalog) => void;
  toast: (message: string, kind?: ToastKind) => void;
  /** Runs an API call, shows errors as toasts, and adopts any catalog it returns. */
  run: <T>(fn: () => Promise<T>, success?: string) => Promise<T | undefined>;
};

export const AdminContext = createContext<AdminCtx | null>(null);

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside the admin panel");
  return ctx;
}
