import { FloppyDiskIcon, SpinnerGapIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { safeUrl, type Game, type GameStatus, type PlayMode } from "@/lib/catalog";
import { GameCard } from "@/components/games/GameCard";
import { useAdmin } from "./admin-context";
import { api, slugify } from "./api";
import { Drawer, ImageField, LinksField, ListInput, ScreenshotsField, SelectField, TextArea, TextField, Toggle } from "./fields";

const STATUS_OPTIONS: { value: GameStatus; label: string }[] = [
  { value: "released", label: "Out now" },
  { value: "beta", label: "Beta" },
  { value: "in-development", label: "In development (cooking)" },
  { value: "coming-soon", label: "Coming soon" },
];

const PLAY_OPTIONS: { value: PlayMode; label: string }[] = [
  { value: "none", label: "No browser play (store links only)" },
  { value: "redirect", label: "Open a link (itch.io, Poki, your web build…)" },
  { value: "iframe", label: "Embed inside this site (/play/…)" },
];

const ytId = (v: string) =>
  /^[A-Za-z0-9_-]{11}$/.test(v) ? v : v.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/)?.[1] ?? "";

export function GameEditor({ initial, originalId, onClose }: { initial: Game; originalId: string | null; onClose: (saved?: boolean) => void }) {
  const { catalog, run, toast } = useAdmin();
  const [g, setG] = useState<Game>(initial);
  const [idTouched, setIdTouched] = useState(!!originalId || !!initial.id);
  const [trailerText, setTrailerText] = useState(initial.trailer);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof Game>(k: K, v: Game[K]) => setG((prev) => ({ ...prev, [k]: v }));

  const id = slugify(g.id || g.name);
  const clash = !!id && catalog.games.some((x) => x.id === id && x.id !== originalId);

  const save = async () => {
    if (!g.name.trim()) return toast("Give the game a name first.", "error");
    if (clash) return toast(`Another game already uses the id "${id}".`, "error");
    if (g.play.mode !== "none" && !safeUrl(g.play.url)) return toast("The play URL must start with https://", "error");
    setSaving(true);
    const result = await run(() => api.saveGame(originalId ?? id, { ...g, id, trailer: ytId(trailerText) }), originalId ? "Saved!" : "Game added to the shelf!");
    setSaving(false);
    if (result) onClose(true);
  };

  return (
    <Drawer
      title={originalId ? `Edit ${initial.name}` : "New game"}
      onClose={() => onClose()}
      wide
      footer={
        <>
          <button type="button" className="btn btn-white" onClick={() => onClose()}>
            Cancel
          </button>
          <button type="button" className="btn" onClick={save} disabled={saving}>
            {saving ? <SpinnerGapIcon className="animate-spin" aria-hidden /> : <FloppyDiskIcon weight="fill" aria-hidden />}
            Save game
          </button>
        </>
      }
    >
      <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="space-y-8">
          <Section title="Basics">
            <TextField
              label="Name"
              required
              value={g.name}
              onChange={(v) => setG((p) => ({ ...p, name: v, id: idTouched ? p.id : slugify(v) }))}
            />
            <TextField
              label="URL id"
              value={g.id}
              placeholder={slugify(g.name)}
              onChange={(v) => {
                setIdTouched(true);
                set("id", v);
              }}
              hint={clash ? <span className="font-semibold text-jam">Already used by another game.</span> : <>Page address: /games/{id || "…"}</>}
            />
            <TextField label="Tagline" value={g.tagline} onChange={(v) => set("tagline", v)} hint="One line, shown on cards." />
            <TextArea label="Description" rows={8} value={g.description} onChange={(v) => set("description", v)} hint="Blank line = new paragraph. Lines starting with • become bullets." />
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField label="Genre" value={g.genre} onChange={(v) => set("genre", v)} placeholder="Puzzle" />
              <TextField label="Players" value={g.players} onChange={(v) => set("players", v)} placeholder="2–8 players" />
              <TextField label="Made with" value={g.engine} onChange={(v) => set("engine", v)} placeholder="Godot" />
            </div>
            <ListInput label="Tags" value={g.tags} onChange={(v) => set("tags", v.map((t) => t.toLowerCase()))} hint='Use "party" for party games and "web" for browser games: they power the filters.' />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField label="Status" value={g.status} onChange={(v) => set("status", v)} options={STATUS_OPTIONS} />
              <div>
                <span className="label">Card colour</span>
                <div className="flex gap-2">
                  <input type="color" value={g.accent} onChange={(e) => set("accent", e.target.value)} className="h-11 w-14 cursor-pointer rounded-xl border-2 border-royal-100" aria-label="Card colour" />
                  <input className="field" value={g.accent} onChange={(e) => set("accent", e.target.value)} />
                </div>
              </div>
            </div>
          </Section>

          <Section title="Art">
            <ImageField label="Cover (landscape)" value={g.cover} onChange={(v) => set("cover", v)} hint="1024×500 or 16:9 works best." />
            <ImageField label="Icon (square)" value={g.icon} onChange={(v) => set("icon", v)} aspect="aspect-square" />
            <ScreenshotsField value={g.screenshots} onChange={(v) => set("screenshots", v)} />
            <TextField label="Trailer (YouTube link)" value={trailerText} onChange={setTrailerText} placeholder="https://youtu.be/…" hint={trailerText && !ytId(trailerText) ? "That doesn't look like a YouTube link." : undefined} />
          </Section>

          <Section title="Play & links">
            <SelectField label="Play button" value={g.play.mode} onChange={(v) => set("play", { ...g.play, mode: v })} options={PLAY_OPTIONS} />
            {g.play.mode !== "none" && (
              <TextField
                label={g.play.mode === "iframe" ? "Game URL to embed" : "Play URL"}
                value={g.play.url}
                onChange={(v) => set("play", { ...g.play, url: v })}
                placeholder="https://"
                hint={
                  g.play.mode === "iframe"
                    ? "The game runs full-screen at /play/" + (id || "…") + ". The host must allow embedding."
                    : "Poki games: link to the poki.com page rather than hosting your own copy (Poki usually asks for web exclusivity)."
                }
              />
            )}
            <LinksField value={g.links} onChange={(v) => set("links", v)} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Downloads" value={g.downloads} onChange={(v) => set("downloads", v)} placeholder="1K+" />
              <TextField
                label="Rating (0–5)"
                type="number"
                value={g.rating?.toString() ?? ""}
                onChange={(v) => set("rating", v === "" ? null : Math.max(0, Math.min(5, Number(v))))}
              />
            </div>
          </Section>

          <Section title="Visibility">
            <div className="grid gap-3 sm:grid-cols-2">
              <Toggle label="Featured" hint="Shown in the home page carousel." checked={g.featured} onChange={(v) => set("featured", v)} />
              <Toggle label="Hidden" hint="Kept here, but not shown on the site." checked={g.hidden} onChange={(v) => set("hidden", v)} />
            </div>
          </Section>
        </div>

        <aside className="lg:sticky lg:top-0 lg:self-start">
          <p className="label">Live preview</p>
          <div className="pointer-events-none" aria-hidden>
            <GameCard game={{ ...g, id: id || "preview", name: g.name || "Untitled game" }} />
          </div>
        </aside>
      </div>
    </Drawer>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-[24px] bg-white p-5 shadow-[0_6px_0_0_var(--color-royal-100)]">
      <h3 className="font-display text-xl font-bold text-royal-700">{title}</h3>
      {children}
    </section>
  );
}
