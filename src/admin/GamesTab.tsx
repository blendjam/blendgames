import {
  ArrowDownIcon,
  ArrowsClockwiseIcon,
  ArrowUpIcon,
  EyeIcon,
  EyeSlashIcon,
  MagicWandIcon,
  PencilSimpleIcon,
  PlusIcon,
  SpinnerGapIcon,
  StarIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PLATFORM_LABEL, platformsOf, safeUrl, STATUS_LABEL, type Game } from "@/lib/catalog";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { useAdmin } from "./admin-context";
import { api, blankGame } from "./api";
import { IconBtn } from "./fields";
import { GameEditor } from "./GameEditor";

export default function GamesTab() {
  const { catalog, run, toast } = useAdmin();
  const [editing, setEditing] = useState<{ game: Game; originalId: string | null } | null>(null);
  const [syncing, setSyncing] = useState<string | null>(null);
  const games = catalog.games;
  const syncable = games.filter((g) => g.sources?.length);

  const move = (i: number, d: number) => {
    const ids = games.map((g) => g.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => api.reorder("games", ids));
  };

  const patch = (g: Game, p: Partial<Game>, msg: string) => run(() => api.saveGame(g.id, { ...g, ...p }), msg);

  const remove = (g: Game) => {
    if (confirm(`Delete "${g.name}" from the site? A backup is kept on the server.`)) run(() => api.deleteGame(g.id), `${g.name} deleted`);
  };

  const sync = async (g: Game) => {
    setSyncing(g.id);
    const r = await run(() => api.syncGame(g.id));
    if (r) toast(r.errors.length ? `${g.name}: ${r.errors.join("; ")}` : `${g.name} synced from the store`, r.errors.length ? "info" : "ok");
    setSyncing(null);
  };

  const syncAll = async () => {
    for (const g of syncable) {
      setSyncing(g.id);
      await run(() => api.syncGame(g.id));
    }
    setSyncing(null);
    toast(`Synced ${syncable.length} games from their stores`, "ok");
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">Games</h1>
          <p className="mt-1 text-ink/60">The order here is the order on the site. Featured games lead the home page.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!!syncable.length && (
            <button className="btn btn-white btn-sm" disabled={!!syncing} onClick={syncAll}>
              {syncing ? <SpinnerGapIcon className="animate-spin" aria-hidden /> : <ArrowsClockwiseIcon weight="bold" aria-hidden />}
              Sync all from stores
            </button>
          )}
          <Link to="/admin/import" className="btn btn-royal btn-sm">
            <MagicWandIcon weight="fill" aria-hidden /> Import
          </Link>
          <button className="btn btn-sm" onClick={() => setEditing({ game: blankGame(), originalId: null })}>
            <PlusIcon weight="bold" aria-hidden /> New game
          </button>
        </div>
      </div>

      <ul className="mt-6 space-y-3">
        {games.map((g, i) => (
          <li key={g.id} className={`flex flex-wrap items-center gap-4 rounded-[22px] bg-white p-3 shadow-[0_5px_0_0_var(--color-royal-100)] ${g.hidden ? "opacity-60" : ""}`}>
            <div className="flex flex-col gap-1">
              <IconBtn label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
                <ArrowUpIcon weight="bold" />
              </IconBtn>
              <IconBtn label="Move down" onClick={() => move(i, 1)} disabled={i === games.length - 1}>
                <ArrowDownIcon weight="bold" />
              </IconBtn>
            </div>
            <div className="h-20 w-32 shrink-0 overflow-hidden rounded-xl" style={{ background: g.accent }}>
              {safeUrl(g.cover || g.icon) && <img src={safeUrl(g.cover || g.icon)} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display truncate text-xl font-bold">{g.name}</p>
              <p className="truncate text-sm text-ink/50">/games/{g.id}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {platformsOf(g).map((p) => (
                  <span key={p} title={PLATFORM_LABEL[p]} className="grid h-7 w-7 place-items-center rounded-lg bg-royal-50 text-royal-600">
                    <BrandIcon name={p} size={14} />
                  </span>
                ))}
                {g.status !== "released" && <span className="rounded-full bg-sun/40 px-2 py-0.5 text-xs font-bold text-sun-ink">{STATUS_LABEL[g.status]}</span>}
                {g.featured && <span className="rounded-full bg-grape/15 px-2 py-0.5 text-xs font-bold text-grape-deep">Featured</span>}
                {g.hidden && <span className="rounded-full bg-ink/10 px-2 py-0.5 text-xs font-bold">Hidden</span>}
                {!!g.sources?.length && (
                  <span className="rounded-full bg-leaf/20 px-2 py-0.5 text-xs font-bold text-leaf-deep" title={g.sources.map((s) => s.ref).join("\n")}>
                    Synced from {g.sources.map((s) => (s.kind === "playstore" ? "Google Play" : s.kind === "itch" ? "itch.io" : "link")).join(" + ")}
                  </span>
                )}
              </div>
            </div>
            <div className="flex gap-1.5">
              <IconBtn label={g.featured ? "Unfeature" : "Feature"} active={g.featured} onClick={() => patch(g, { featured: !g.featured }, g.featured ? "Removed from featured" : "Featured!")}>
                <StarIcon weight={g.featured ? "fill" : "bold"} />
              </IconBtn>
              <IconBtn label={g.hidden ? "Show on site" : "Hide from site"} onClick={() => patch(g, { hidden: !g.hidden }, g.hidden ? "Visible on the site" : "Hidden from the site")}>
                {g.hidden ? <EyeSlashIcon weight="bold" /> : <EyeIcon weight="bold" />}
              </IconBtn>
              {!!g.sources?.length && (
                <IconBtn label="Sync from store" onClick={() => sync(g)} disabled={!!syncing}>
                  {syncing === g.id ? <SpinnerGapIcon className="animate-spin" /> : <ArrowsClockwiseIcon weight="bold" />}
                </IconBtn>
              )}
              <IconBtn label="Edit" onClick={() => setEditing({ game: g, originalId: g.id })}>
                <PencilSimpleIcon weight="bold" />
              </IconBtn>
              <IconBtn label="Delete" danger onClick={() => remove(g)}>
                <TrashIcon weight="bold" />
              </IconBtn>
            </div>
          </li>
        ))}
        {!games.length && (
          <li className="rounded-[22px] bg-white p-10 text-center text-ink/60">
            No games yet. <Link className="font-semibold text-royal-600 underline" to="/admin/import">Import them from Google Play or itch.io</Link>.
          </li>
        )}
      </ul>

      {editing && <GameEditor initial={editing.game} originalId={editing.originalId} onClose={() => setEditing(null)} />}
    </div>
  );
}
