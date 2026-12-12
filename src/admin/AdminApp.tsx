import {
  ArrowSquareOutIcon,
  CheckCircleIcon,
  CubeIcon,
  DownloadSimpleIcon,
  GameControllerIcon,
  GearSixIcon,
  InfoIcon,
  LinkSimpleIcon,
  BroadcastIcon,
  LockKeyIcon,
  MagicWandIcon,
  SignOutIcon,
  SpinnerGapIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { cn, type Catalog } from "@/lib/catalog";
import { usePageTitle } from "@/lib/hooks";
import { Mascot, Wordmark } from "@/components/ui/Brand";
import { Orb, Star3D } from "@/components/ui/Decor";
import { AdminContext, type AdminCtx, type ToastKind } from "./admin-context";
import { api, getToken, LOGOUT_EVENT, setToken } from "./api";
import ArtTab from "./ArtTab";
import BackupTab from "./BackupTab";
import GamesTab from "./GamesTab";
import ImportTab from "./ImportTab";
import LinksTab from "./LinksTab";
import ChannelsTab from "./ChannelsTab";
import SiteTab from "./SiteTab";

type Toast = { id: number; message: string; kind: ToastKind };

export default function AdminApp() {
  usePageTitle("Jam Kitchen");
  const [token, setTok] = useState(getToken());
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loadError, setLoadError] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, kind: ToastKind = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 7000 : 3500);
  }, []);

  useEffect(() => {
    const onLogout = () => {
      setTok(null);
      setCatalog(null);
    };
    window.addEventListener(LOGOUT_EVENT, onLogout);
    return () => window.removeEventListener(LOGOUT_EVENT, onLogout);
  }, []);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    api
      .catalog()
      .then((c) => !cancelled && setCatalog(c))
      .catch((err) => !cancelled && setLoadError(err.message));
    return () => {
      cancelled = true;
    };
  }, [token]);

  const run = useCallback<AdminCtx["run"]>(
    async (fn, success) => {
      try {
        const result = await fn();
        const maybe = result as unknown as { games?: unknown; catalog?: Catalog };
        if (maybe && Array.isArray(maybe.games)) setCatalog(result as unknown as Catalog);
        else if (maybe?.catalog && Array.isArray(maybe.catalog.games)) setCatalog(maybe.catalog);
        if (success) toast(success, "ok");
        return result;
      } catch (err) {
        toast((err as Error).message, "error");
        return undefined;
      }
    },
    [toast],
  );

  const ctx = useMemo<AdminCtx | null>(() => (catalog ? { catalog, setCatalog, toast, run } : null), [catalog, toast, run]);

  const logout = () => {
    setToken(null);
    setTok(null);
    setCatalog(null);
  };

  if (!token) return <Login onLogin={(t) => (setToken(t), setTok(t))} />;

  if (!ctx) {
    return (
      <div className="grid min-h-dvh place-items-center bg-royal-600 px-6 text-center">
        <div>
          <Mascot hop className="mx-auto h-28 w-auto" />
          {loadError ? (
            <>
              <p className="font-display mt-6 text-2xl font-bold">{loadError}</p>
              <button className="btn mt-6" onClick={logout}>
                Back to login
              </button>
            </>
          ) : (
            <p className="font-display mt-6 text-2xl font-bold">Opening the jar…</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <AdminContext.Provider value={ctx}>
      <div className="min-h-dvh bg-mist text-ink">
        <header className="sticky top-0 z-40 border-b border-royal-100 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <Mascot className="h-10 w-auto" />
              <div className="leading-tight">
                <Wordmark className="text-xl text-royal-700" studio={ctx.catalog.site.studioName} />
                <p className="text-xs font-bold tracking-widest text-royal-400 uppercase">Jam Kitchen</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a href="/" target="_blank" rel="noopener" className="btn btn-white btn-sm">
                <ArrowSquareOutIcon weight="bold" aria-hidden /> <span className="hidden sm:inline">View site</span>
              </a>
              <button className="btn btn-sm btn-jam" onClick={logout}>
                <SignOutIcon weight="bold" aria-hidden /> <span className="hidden sm:inline">Log out</span>
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[220px_1fr]">
          <nav aria-label="Admin" className="no-scrollbar -mb-2 flex gap-2 overflow-x-auto pt-1 pb-2 lg:sticky lg:top-24 lg:flex-col lg:self-start">
            {[
              { to: "/admin", label: "Games", Icon: GameControllerIcon, end: true, count: ctx.catalog.games.length },
              { to: "/admin/import", label: "Import", Icon: MagicWandIcon },
              { to: "/admin/art", label: "3D Art", Icon: CubeIcon, count: ctx.catalog.artworks.length },
              { to: "/admin/links", label: "Link page", Icon: LinkSimpleIcon, count: ctx.catalog.linkPage?.links.length },
              { to: "/admin/channels", label: "Channel pages", Icon: BroadcastIcon, count: ctx.catalog.channelPages?.length },
              { to: "/admin/site", label: "Site & socials", Icon: GearSixIcon },
              { to: "/admin/backup", label: "Backup", Icon: DownloadSimpleIcon },
            ].map(({ to, label, Icon, end, count }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    "font-display flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 font-semibold transition",
                    isActive ? "bg-royal-600 text-white shadow-[0_5px_0_0_var(--color-royal-800)]" : "bg-white text-royal-700 hover:bg-royal-50",
                  )
                }
              >
                <Icon weight="duotone" size={22} aria-hidden />
                {label}
                {count !== undefined && <span className="ml-auto rounded-full bg-black/10 px-2 text-xs">{count}</span>}
              </NavLink>
            ))}
          </nav>

          <main className="min-w-0">
            <Routes>
              <Route index element={<GamesTab />} />
              <Route path="import" element={<ImportTab />} />
              <Route path="art" element={<ArtTab />} />
              <Route path="links" element={<LinksTab />} />
              <Route path="channels" element={<ChannelsTab />} />
              <Route path="channels/:slug" element={<ChannelsTab />} />
              <Route path="site" element={<SiteTab />} />
              <Route path="backup" element={<BackupTab />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </main>
        </div>

        <div className="pointer-events-none fixed right-4 bottom-4 z-[120] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={cn(
                "animate-pop-in pointer-events-auto flex items-start gap-3 rounded-2xl px-4 py-3 font-semibold shadow-xl",
                t.kind === "ok" && "bg-leaf text-[#1f3d0a]",
                t.kind === "error" && "bg-jam text-white",
                t.kind === "info" && "bg-royal-700 text-white",
              )}
            >
              {t.kind === "ok" ? <CheckCircleIcon weight="fill" size={22} className="shrink-0" /> : t.kind === "error" ? <WarningCircleIcon weight="fill" size={22} className="shrink-0" /> : <InfoIcon weight="fill" size={22} className="shrink-0" />}
              <span>{t.message}</span>
            </div>
          ))}
        </div>
      </div>
    </AdminContext.Provider>
  );
}

function Login({ onLogin }: { onLogin: (token: string) => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { token } = await api.login(password);
      onLogin(token);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-royal-600 px-4">
      <div className="bg-sunburst animate-spin-slow absolute top-1/2 left-1/2 h-[1800px] w-[1800px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ maskImage: "radial-gradient(circle, black 10%, transparent 45%)" }} />
      <Orb className="animate-float top-24 left-[15%] h-16 w-16" />
      <Star3D className="animate-float right-[18%] bottom-24 h-12 w-12" rotate={12} />
      <form onSubmit={submit} className="animate-pop-in relative w-full max-w-sm rounded-[32px] bg-white p-8 text-ink shadow-[0_10px_0_0_var(--color-royal-800),0_40px_60px_-20px_rgb(10_27_85/0.7)]">
        <Mascot hop className="mx-auto -mt-24 h-32 w-auto drop-shadow-xl" />
        <h1 className="mt-4 text-center text-3xl font-bold">Jam Kitchen</h1>
        <p className="mt-1 text-center text-ink/60">Staff only. Snacks are not provided.</p>
        <label htmlFor="pw" className="label mt-6">
          Password
        </label>
        <div className="relative">
          <LockKeyIcon className="absolute top-1/2 left-3 -translate-y-1/2 text-royal-300" size={20} aria-hidden />
          <input id="pw" type="password" autoComplete="current-password" autoFocus required className="field pl-10" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-jam/10 px-3 py-2 text-sm font-semibold text-jam">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy || !password} className="btn mt-6 w-full">
          {busy && <SpinnerGapIcon className="animate-spin" aria-hidden />} Open the jar
        </button>
      </form>
    </div>
  );
}
