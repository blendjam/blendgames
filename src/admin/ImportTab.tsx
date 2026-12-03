import { CheckCircleIcon, InfoIcon, MagicWandIcon, PencilSimpleIcon, PlusIcon, SpinnerGapIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { useState, type FormEvent } from "react";
import { cn, platformsOf, safeUrl, youtubeThumb, type Artwork, type Game } from "@/lib/catalog";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { useAdmin } from "./admin-context";
import { api, uniqueId, type ImportItem, type ImportSource } from "./api";
import { GameEditor } from "./GameEditor";

const SOURCES: { key: ImportSource; label: string; icon: string; desc: string; placeholder: string }[] = [
  {
    key: "playstore",
    label: "Google Play",
    icon: "android",
    desc: "An app link, a package name, or your developer page to grab every app at once.",
    placeholder: "https://play.google.com/store/apps/details?id=com.example.game",
  },
  { key: "itch", label: "itch.io", icon: "itch", desc: "A game page, or your profile to grab every game.", placeholder: "https://you.itch.io/your-game" },
  {
    key: "url",
    label: "Poki & any link",
    icon: "poki",
    desc: "Poki, CrazyGames, your own site… We read the page's title, image and description.",
    placeholder: "https://poki.com/en/g/your-game",
  },
  { key: "youtube", label: "YouTube → 3D Art", icon: "youtube", desc: "A video becomes a gallery item on the 3D Art page.", placeholder: "https://www.youtube.com/watch?v=…" },
];

type Done = Record<number, string>;

export default function ImportTab() {
  const { catalog, run, toast } = useAdmin();
  const [source, setSource] = useState<ImportSource>("playstore");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<ImportItem[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [done, setDone] = useState<Done>({});
  const [editing, setEditing] = useState<{ game: Game; index: number } | null>(null);

  const play = catalog.site.socials.find((s) => s.platform === "playstore")?.url;
  const itch = catalog.site.socials.find((s) => s.platform === "itch")?.url;
  const current = SOURCES.find((s) => s.key === source)!;

  const fetchDrafts = async (e?: FormEvent, override?: { source: ImportSource; input: string }) => {
    e?.preventDefault();
    const src = override?.source ?? source;
    const text = (override?.input ?? input).trim();
    if (!text) return;
    setBusy(true);
    setItems([]);
    setErrors([]);
    setDone({});
    const res = await run(() => api.import(src, text, src === "youtube" ? "artwork" : "game"));
    setBusy(false);
    if (res) {
      setItems(res.items);
      setErrors(res.errors);
      if (!res.items.length) toast("Nothing found to import.", "info");
    }
  };

  const markDone = (i: number, label: string) => setDone((d) => ({ ...d, [i]: label }));

  const addGame = async (i: number, draft: Game) => {
    const id = uniqueId(draft.id, catalog.games.map((g) => g.id));
    const r = await run(() => api.saveGame(id, { ...draft, id }), `${draft.name} added!`);
    if (r) markDone(i, "Added");
  };

  const mergeGame = async (i: number, matchId: string, draft: Game) => {
    const r = await run(() => api.mergeGame(matchId, draft), `Merged into ${matchId}`);
    if (r) markDone(i, "Merged");
  };

  const addArtwork = async (i: number, draft: Artwork) => {
    const id = uniqueId(draft.id, catalog.artworks.map((a) => a.id));
    const r = await run(() => api.saveArtwork(id, { ...draft, id }), `${draft.title} added to 3D art!`);
    if (r) markDone(i, "Added");
  };

  const addAllNew = async () => {
    for (const [i, item] of items.entries()) {
      if (done[i] || item.matchId) continue;
      if (item.kind === "game") await addGame(i, item.draft);
      else await addArtwork(i, item.draft);
    }
  };

  const newCount = items.filter((it, i) => !it.matchId && !done[i]).length;

  return (
    <div>
      <h1 className="text-4xl font-bold">Import</h1>
      <p className="mt-1 text-ink/60">Paste a link, check the preview, then add it. Nothing is published until you click Add or Merge.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {SOURCES.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setSource(s.key)}
            aria-pressed={source === s.key}
            className={cn(
              "rounded-[22px] p-4 text-left transition",
              source === s.key ? "bg-royal-600 text-white shadow-[0_6px_0_0_var(--color-royal-800)]" : "bg-white shadow-[0_5px_0_0_var(--color-royal-100)] hover:-translate-y-0.5",
            )}
          >
            <span className={cn("grid h-10 w-10 place-items-center rounded-xl", source === s.key ? "bg-white text-royal-600" : "bg-royal-50 text-royal-600")}>
              <BrandIcon name={s.icon} size={20} />
            </span>
            <span className="font-display mt-3 block text-lg font-bold">{s.label}</span>
            <span className={cn("mt-1 block text-sm", source === s.key ? "text-white/75" : "text-ink/55")}>{s.desc}</span>
          </button>
        ))}
      </div>

      <form onSubmit={fetchDrafts} className="mt-6 rounded-[24px] bg-white p-5 shadow-[0_6px_0_0_var(--color-royal-100)]">
        <label htmlFor="import-input" className="label">
          {current.label} link
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input id="import-input" className="field" value={input} onChange={(e) => setInput(e.target.value)} placeholder={current.placeholder} />
          <button type="submit" className="btn shrink-0" disabled={busy || !input.trim()}>
            {busy ? <SpinnerGapIcon className="animate-spin" aria-hidden /> : <MagicWandIcon weight="fill" aria-hidden />}
            Fetch
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {play && (
            <button
              type="button"
              className="rounded-full bg-royal-50 px-3 py-1 font-semibold text-royal-700 hover:bg-royal-100"
              onClick={() => {
                setSource("playstore");
                setInput(play);
                fetchDrafts(undefined, { source: "playstore", input: play });
              }}
            >
              ⚡ All my Google Play apps
            </button>
          )}
          {itch && (
            <button
              type="button"
              className="rounded-full bg-royal-50 px-3 py-1 font-semibold text-royal-700 hover:bg-royal-100"
              onClick={() => {
                setSource("itch");
                setInput(itch);
                fetchDrafts(undefined, { source: "itch", input: itch });
              }}
            >
              ⚡ All my itch.io games
            </button>
          )}
        </div>
        {source === "url" && (
          <div className="mt-4 flex gap-3 rounded-2xl bg-sun/20 p-4 text-sm text-ink/80">
            <InfoIcon weight="fill" size={22} className="shrink-0 text-sun-ink" aria-hidden />
            <p>
              <strong>About Poki:</strong> Poki has no public API for listing a developer&apos;s games, so each one is added by pasting its poki.com link here
              once it&apos;s live. The title, image and description come from the page. Poki usually asks for web exclusivity, so the game opens on Poki instead of
              running a copy here. Afterwards, use the <strong>Merge</strong> button to attach the Poki link to a game that&apos;s already on the site.
            </p>
          </div>
        )}
      </form>

      {!!errors.length && (
        <div className="mt-6 space-y-2">
          {errors.map((e) => (
            <p key={e} className="flex gap-2 rounded-2xl bg-jam/10 p-3 text-sm font-semibold text-jam">
              <WarningCircleIcon weight="fill" size={20} className="shrink-0" aria-hidden /> {e}
            </p>
          ))}
        </div>
      )}

      {!!items.length && (
        <div className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">
              Found {items.length} {items.length === 1 ? "item" : "items"}
            </h2>
            {newCount > 1 && (
              <button className="btn btn-leaf btn-sm" onClick={addAllNew}>
                <PlusIcon weight="bold" aria-hidden /> Add all {newCount} new
              </button>
            )}
          </div>
          <ul className="mt-4 grid gap-4 xl:grid-cols-2">
            {items.map((item, i) => (
              <ResultCard
                key={i}
                item={item}
                done={done[i]}
                matchName={
                  item.matchId
                    ? item.kind === "game"
                      ? catalog.games.find((g) => g.id === item.matchId)?.name
                      : catalog.artworks.find((a) => a.id === item.matchId)?.title
                    : undefined
                }
                onAdd={() => (item.kind === "game" ? addGame(i, item.draft) : addArtwork(i, item.draft))}
                onMerge={item.kind === "game" && item.matchId ? () => mergeGame(i, item.matchId!, item.draft) : undefined}
                onEdit={item.kind === "game" ? () => setEditing({ game: { ...item.draft, id: uniqueId(item.draft.id, catalog.games.map((g) => g.id)) }, index: i }) : undefined}
              />
            ))}
          </ul>
        </div>
      )}

      {editing && (
        <GameEditor
          initial={editing.game}
          originalId={null}
          onClose={(saved) => {
            if (saved) markDone(editing.index, "Added");
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function ResultCard({
  item,
  done,
  matchName,
  onAdd,
  onMerge,
  onEdit,
}: {
  item: ImportItem;
  done?: string;
  matchName?: string;
  onAdd: () => void;
  onMerge?: () => void;
  onEdit?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const wrap = (fn: () => void | Promise<void>) => async () => {
    setBusy(true);
    await fn();
    setBusy(false);
  };
  const isGame = item.kind === "game";
  const title = isGame ? item.draft.name : item.draft.title;
  const img = isGame ? safeUrl(item.draft.cover) || safeUrl(item.draft.icon) : item.draft.kind === "youtube" ? youtubeThumb(item.draft.youtubeId) : safeUrl(item.draft.image);
  const sub = isGame ? item.draft.tagline : item.draft.description;

  return (
    <li className={cn("flex flex-col gap-4 rounded-[24px] bg-white p-4 shadow-[0_5px_0_0_var(--color-royal-100)] sm:flex-row", done && "opacity-70")}>
      <div className="h-28 w-full shrink-0 overflow-hidden rounded-2xl bg-royal-50 sm:w-44" style={isGame ? { background: item.draft.accent } : undefined}>
        {img && <img src={img} alt="" className="h-full w-full object-cover" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-display text-xl font-bold">{title}</p>
          {isGame &&
            platformsOf(item.draft).map((p) => (
              <span key={p} className="grid h-6 w-6 place-items-center rounded-md bg-royal-50 text-royal-600">
                <BrandIcon name={p} size={12} />
              </span>
            ))}
        </div>
        {sub && <p className="mt-1 line-clamp-2 text-sm text-ink/60">{sub}</p>}
        {isGame && (
          <p className="mt-1 text-xs text-ink/50">
            {[item.draft.genre, item.draft.downloads && `${item.draft.downloads} downloads`, item.draft.screenshots.length && `${item.draft.screenshots.length} screenshots`, item.draft.trailer && "trailer"]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
        {matchName && !done && (
          <p className="mt-2 inline-block rounded-full bg-sun/30 px-2.5 py-0.5 text-xs font-bold text-sun-ink">Already on the site as “{matchName}”</p>
        )}
        {item.notes && <p className="mt-2 rounded-xl bg-royal-50 p-2 text-xs text-royal-800">{item.notes}</p>}

        <div className="mt-3 flex flex-wrap gap-2">
          {done ? (
            <span className="inline-flex items-center gap-1.5 font-bold text-leaf-deep">
              <CheckCircleIcon weight="fill" size={20} aria-hidden /> {done}
            </span>
          ) : (
            <>
              {onMerge && (
                <button className="btn btn-sm" disabled={busy} onClick={wrap(onMerge)}>
                  Merge into “{matchName}”
                </button>
              )}
              <button className={cn("btn btn-sm", onMerge ? "btn-white" : "")} disabled={busy} onClick={wrap(onAdd)}>
                <PlusIcon weight="bold" aria-hidden /> {item.matchId ? "Add as new" : isGame ? "Add to site" : "Add to 3D art"}
              </button>
              {onEdit && (
                <button className="btn btn-white btn-sm" disabled={busy} onClick={onEdit}>
                  <PencilSimpleIcon weight="bold" aria-hidden /> Edit first
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </li>
  );
}
