import {
  ArrowDownIcon,
  ArrowUpIcon,
  EyeIcon,
  EyeSlashIcon,
  FloppyDiskIcon,
  PencilSimpleIcon,
  PlusIcon,
  SpinnerGapIcon,
  StarIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { useEffect, useState, type FormEvent } from "react";
import { safeUrl, youtubeThumb, type Artwork } from "@/lib/catalog";
import { useAdmin } from "./admin-context";
import { api, blankArtwork, slugify, uniqueId, type YouTubeVideo } from "./api";
import { Drawer, IconBtn, ImageField, ListInput, SelectField, TextArea, TextField, Toggle } from "./fields";

const thumb = (a: Artwork) => (a.kind === "youtube" ? youtubeThumb(a.youtubeId) : safeUrl(a.image));

export default function ArtTab() {
  const { catalog, run, toast } = useAdmin();
  const [editing, setEditing] = useState<{ art: Artwork; originalId: string | null } | null>(null);
  const [quick, setQuick] = useState("");
  const [busy, setBusy] = useState(false);
  const [videos, setVideos] = useState<YouTubeVideo[] | null>(null);
  const art = catalog.artworks;
  const takenIds = art.map((a) => a.id);

  useEffect(() => {
    api.youtube().then((r) => setVideos(r.videos), () => setVideos([]));
  }, []);

  const fresh = (videos ?? []).filter((v) => !art.some((a) => a.youtubeId === v.id));

  const addVideo = (v: { id: string; title: string }) => {
    const id = uniqueId(slugify(v.title) || v.id.toLowerCase(), takenIds);
    return run(() => api.saveArtwork(id, { ...blankArtwork(), id, title: v.title.slice(0, 100), kind: "youtube", youtubeId: v.id }), `“${v.title}” added`);
  };

  const quickAdd = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await run(() => api.import("youtube", quick, "artwork"));
    const item = res?.items[0];
    if (item?.kind === "artwork") {
      if (item.matchId) toast("That video is already in the gallery.", "info");
      else {
        const id = uniqueId(item.draft.id, takenIds);
        const ok = await run(() => api.saveArtwork(id, { ...item.draft, id }), `“${item.draft.title}” added`);
        if (ok) setQuick("");
      }
    }
    setBusy(false);
  };

  const move = (i: number, d: number) => {
    const ids = [...takenIds];
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => api.reorder("artworks", ids));
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">3D Art</h1>
          <p className="mt-1 text-ink/60">Renders and videos for the 3D Art page. Featured ones lead the page and the home teaser.</p>
        </div>
        <button className="btn btn-sm" onClick={() => setEditing({ art: blankArtwork(), originalId: null })}>
          <PlusIcon weight="bold" aria-hidden /> New artwork
        </button>
      </div>

      <form onSubmit={quickAdd} className="mt-6 flex flex-col gap-3 rounded-[24px] bg-white p-5 shadow-[0_6px_0_0_var(--color-royal-100)] sm:flex-row sm:items-end">
        <TextField className="flex-1" label="Quick add a YouTube video" value={quick} onChange={setQuick} placeholder="https://www.youtube.com/watch?v=…" />
        <button className="btn shrink-0" disabled={busy || !quick.trim()}>
          {busy ? <SpinnerGapIcon className="animate-spin" aria-hidden /> : <PlusIcon weight="bold" aria-hidden />} Add
        </button>
      </form>

      {catalog.site.youtubeChannelId && (
        <section className="mt-6 rounded-[24px] bg-white p-5 shadow-[0_6px_0_0_var(--color-royal-100)]">
          <h2 className="font-display text-xl font-bold text-royal-700">Latest on your channel</h2>
          <p className="text-sm text-ink/55">Uploads that aren&apos;t in the gallery yet. Only the ones you add are shown on the site.</p>
          {videos === null ? (
            <p className="mt-4 text-ink/50">Checking YouTube…</p>
          ) : fresh.length ? (
            <ul className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-2">
              {fresh.map((v) => (
                <li key={v.id} className="w-48 shrink-0">
                  <img src={v.thumbnail} alt="" className="aspect-video w-full rounded-xl object-cover" />
                  <p className="mt-2 line-clamp-2 text-sm font-semibold">{v.title}</p>
                  <p className="text-xs text-ink/50">{v.published ? new Date(v.published).toLocaleDateString() : ""}</p>
                  <button className="btn btn-white btn-sm mt-2" onClick={() => addVideo(v)}>
                    <PlusIcon weight="bold" aria-hidden /> Add
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-ink/50">You&apos;re all caught up.</p>
          )}
        </section>
      )}

      <ul className="mt-6 space-y-3">
        {art.map((a, i) => (
          <li key={a.id} className={`flex flex-wrap items-center gap-4 rounded-[22px] bg-white p-3 shadow-[0_5px_0_0_var(--color-royal-100)] ${a.hidden ? "opacity-60" : ""}`}>
            <div className="flex flex-col gap-1">
              <IconBtn label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
                <ArrowUpIcon weight="bold" />
              </IconBtn>
              <IconBtn label="Move down" onClick={() => move(i, 1)} disabled={i === art.length - 1}>
                <ArrowDownIcon weight="bold" />
              </IconBtn>
            </div>
            <img src={thumb(a)} alt="" className="h-20 w-32 shrink-0 rounded-xl bg-ink object-cover" />
            <div className="min-w-0 flex-1">
              <p className="font-display truncate text-xl font-bold">{a.title}</p>
              <p className="text-sm text-ink/50">
                {a.kind === "youtube" ? "YouTube video" : "Image"}
                {a.tools.length ? ` · ${a.tools.join(", ")}` : ""}
              </p>
              <div className="mt-1 flex gap-1.5">
                {a.featured && <span className="rounded-full bg-grape/15 px-2 py-0.5 text-xs font-bold text-grape-deep">Featured</span>}
                {a.hidden && <span className="rounded-full bg-ink/10 px-2 py-0.5 text-xs font-bold">Hidden</span>}
              </div>
            </div>
            <div className="flex gap-1.5">
              <IconBtn label={a.featured ? "Unfeature" : "Feature"} active={a.featured} onClick={() => run(() => api.saveArtwork(a.id, { ...a, featured: !a.featured }))}>
                <StarIcon weight={a.featured ? "fill" : "bold"} />
              </IconBtn>
              <IconBtn label={a.hidden ? "Show on site" : "Hide from site"} onClick={() => run(() => api.saveArtwork(a.id, { ...a, hidden: !a.hidden }))}>
                {a.hidden ? <EyeSlashIcon weight="bold" /> : <EyeIcon weight="bold" />}
              </IconBtn>
              <IconBtn label="Edit" onClick={() => setEditing({ art: a, originalId: a.id })}>
                <PencilSimpleIcon weight="bold" />
              </IconBtn>
              <IconBtn label="Delete" danger onClick={() => confirm(`Delete "${a.title}"?`) && run(() => api.deleteArtwork(a.id), "Deleted")}>
                <TrashIcon weight="bold" />
              </IconBtn>
            </div>
          </li>
        ))}
      </ul>

      {editing && <ArtEditor initial={editing.art} originalId={editing.originalId} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ArtEditor({ initial, originalId, onClose }: { initial: Artwork; originalId: string | null; onClose: () => void }) {
  const { catalog, run, toast } = useAdmin();
  const [a, setA] = useState<Artwork>(initial);
  const [yt, setYt] = useState(initial.youtubeId);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof Artwork>(k: K, v: Artwork[K]) => setA((p) => ({ ...p, [k]: v }));
  const ytId = /^[A-Za-z0-9_-]{11}$/.test(yt) ? yt : yt.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/)?.[1] ?? "";

  const save = async () => {
    if (!a.title.trim()) return toast("Give it a title.", "error");
    if (a.kind === "youtube" && !ytId) return toast("Paste a YouTube link.", "error");
    if (a.kind === "image" && !safeUrl(a.image)) return toast("Add an image URL or upload one.", "error");
    const id = originalId ?? uniqueId(slugify(a.id || a.title), catalog.artworks.map((x) => x.id));
    setSaving(true);
    const ok = await run(() => api.saveArtwork(originalId ?? id, { ...a, id: a.id ? slugify(a.id) : id, youtubeId: ytId }), "Saved!");
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <Drawer
      title={originalId ? `Edit ${initial.title}` : "New artwork"}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-white" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" onClick={save} disabled={saving}>
            {saving ? <SpinnerGapIcon className="animate-spin" aria-hidden /> : <FloppyDiskIcon weight="fill" aria-hidden />} Save
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <TextField label="Title" required value={a.title} onChange={(v) => set("title", v)} />
        <SelectField
          label="Type"
          value={a.kind}
          onChange={(v) => set("kind", v)}
          options={[
            { value: "youtube", label: "YouTube video" },
            { value: "image", label: "Image / render" },
          ]}
        />
        {a.kind === "youtube" ? (
          <TextField label="YouTube link" value={yt} onChange={setYt} placeholder="https://www.youtube.com/watch?v=…" hint={ytId ? `Video id: ${ytId}` : undefined} />
        ) : (
          <ImageField label="Image" value={a.image} onChange={(v) => set("image", v)} hint="Upload a render, or paste a link to one (e.g. from ArtStation)." />
        )}
        <TextField label="Link (optional)" value={a.link} onChange={(v) => set("link", v)} placeholder="ArtStation / Instagram post / YouTube" />
        <TextArea label="Description" value={a.description} onChange={(v) => set("description", v)} rows={3} />
        <ListInput label="Tools" value={a.tools} onChange={(v) => set("tools", v)} placeholder="Blender, Substance Painter" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle label="Featured" checked={a.featured} onChange={(v) => set("featured", v)} hint="Leads the 3D page." />
          <Toggle label="Hidden" checked={a.hidden} onChange={(v) => set("hidden", v)} />
        </div>
      </div>
    </Drawer>
  );
}
