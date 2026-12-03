import { FloppyDiskIcon, PlusIcon, SpinnerGapIcon, TrashIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { cn, youtubeThumb, type SiteSettings, type Social, type SocialPlatform } from "@/lib/catalog";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { useAdmin } from "./admin-context";
import { api } from "./api";
import { Field, IconBtn, ListInput, TextArea, TextField, Toggle } from "./fields";

const SOCIAL_OPTIONS: { value: SocialPlatform; label: string }[] = [
  { value: "playstore", label: "Google Play" },
  { value: "itch", label: "itch.io" },
  { value: "artstation", label: "ArtStation" },
  { value: "instagram", label: "Instagram" },
  { value: "youtube", label: "YouTube" },
  { value: "poki", label: "Poki" },
  { value: "x", label: "X / Twitter" },
  { value: "email", label: "Email" },
  { value: "website", label: "Website" },
  { value: "other", label: "Other" },
];

export default function SiteTab() {
  const { catalog, run } = useAdmin();
  const [s, setS] = useState<SiteSettings>(catalog.site);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setS((p) => ({ ...p, [k]: v }));
  const setSocial = (i: number, patch: Partial<Social>) => set("socials", s.socials.map((x, k) => (k === i ? { ...x, ...patch } : x)));

  const save = async () => {
    setSaving(true);
    const c = await run(() => api.saveSite(s), "Site settings saved");
    if (c) setS(c.site);
    setSaving(false);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">Site &amp; socials</h1>
          <p className="mt-1 text-ink/60">Words on the home and about pages, and the links in the footer.</p>
        </div>
        <button className="btn" onClick={save} disabled={saving}>
          {saving ? <SpinnerGapIcon className="animate-spin" aria-hidden /> : <FloppyDiskIcon weight="fill" aria-hidden />} Save
        </button>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="space-y-4 rounded-[24px] bg-white p-5 shadow-[0_6px_0_0_var(--color-royal-100)]">
          <h2 className="font-display text-xl font-bold text-royal-700">Words</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Studio name" value={s.studioName} onChange={(v) => set("studioName", v)} />
            <TextField label="Your name" value={s.ownerName} onChange={(v) => set("ownerName", v)} hint="Signs the About page. Leave empty to stay anonymous." />
          </div>
          <TextField label="Headline" value={s.headline} onChange={(v) => set("headline", v)} hint='Two short sentences work best, e.g. "Tiny studio. Mighty games."' />
          <TextArea label="Intro" value={s.intro} onChange={(v) => set("intro", v)} rows={3} hint="Under the headline and in the footer." />
          <TextArea label="About" value={s.about} onChange={(v) => set("about", v)} rows={8} hint="About page. Blank line = new paragraph." />
          <ListInput label="Tools" value={s.tools} onChange={(v) => set("tools", v)} placeholder="Godot, Defold, Blender" />
        </section>

        <section className="space-y-4 rounded-[24px] bg-white p-5 shadow-[0_6px_0_0_var(--color-royal-100)]">
          <h2 className="font-display text-xl font-bold text-royal-700">Contact &amp; 3D</h2>
          <TextField label="Contact email" type="email" value={s.email} onChange={(v) => set("email", v)} hint="Shown publicly as a mailto link. Leave empty to hide." />
          <Toggle label="Open for 3D commissions" checked={s.commissionsOpen} onChange={(v) => set("commissionsOpen", v)} hint="Shows the commissions badge and card." />
          <TextField
            label="YouTube channel id"
            value={s.youtubeChannelId}
            onChange={(v) => set("youtubeChannelId", v.trim())}
            placeholder="UC…"
            hint="Used to list your latest uploads in the 3D Art tab."
          />

          <Field label="Social links">
            <div className="space-y-2">
              {s.socials.map((x, i) => (
                <div key={i} className="grid grid-cols-[auto_130px_1fr_auto] items-center gap-2 sm:grid-cols-[auto_130px_1fr_120px_auto]">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-royal-50 text-royal-600">
                    <BrandIcon name={x.platform} size={18} />
                  </span>
                  <select className="field" value={x.platform} onChange={(e) => setSocial(i, { platform: e.target.value as SocialPlatform })} aria-label="Platform">
                    {SOCIAL_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <input className="field" value={x.url} placeholder={x.platform === "email" ? "you@example.com" : "https://"} onChange={(e) => setSocial(i, { url: e.target.value })} aria-label="URL" />
                  <input className="field hidden sm:block" value={x.handle} placeholder="@handle" onChange={(e) => setSocial(i, { handle: e.target.value })} aria-label="Handle" />
                  <IconBtn label="Remove" danger onClick={() => set("socials", s.socials.filter((_, k) => k !== i))}>
                    <TrashIcon />
                  </IconBtn>
                </div>
              ))}
              <button
                type="button"
                className="btn btn-white btn-sm"
                onClick={() => set("socials", [...s.socials, { platform: "other", url: "", label: "", handle: "" }])}
              >
                <PlusIcon weight="bold" aria-hidden /> Add link
              </button>
            </div>
          </Field>
        </section>

        <section className="space-y-5 rounded-[24px] bg-white p-5 shadow-[0_6px_0_0_var(--color-royal-100)] xl:col-span-2">
          <div>
            <h2 className="font-display text-xl font-bold text-royal-700">Hero section</h2>
            <p className="text-sm text-ink/60">Pick what shows at the top of the pages. Click in the order you want. Nothing picked = automatic.</p>
          </div>
          <HeroPicker
            label="Games floating around the mascot (home page, up to 4)"
            max={4}
            value={s.heroGames}
            onChange={(v) => set("heroGames", v)}
            items={catalog.games.filter((g) => g.icon || g.cover).map((g) => ({ id: g.id, name: g.name, img: g.icon || g.cover }))}
          />
          <HeroPicker
            label="3D art hero (up to 3: first video = showreel, the rest float beside it)"
            max={3}
            value={s.heroArt}
            onChange={(v) => set("heroArt", v)}
            items={catalog.artworks.map((a) => ({ id: a.id, name: a.title, img: a.kind === "youtube" ? youtubeThumb(a.youtubeId, "mqdefault") : a.image }))}
          />
        </section>
      </div>
    </div>
  );
}

function HeroPicker({
  label,
  max,
  value,
  onChange,
  items,
}: {
  label: string;
  max: number;
  value: string[];
  onChange: (v: string[]) => void;
  items: { id: string; name: string; img: string }[];
}) {
  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((x) => x !== id) : value.length < max ? [...value, id] : value);
  return (
    <Field label={label}>
      <ul className="flex flex-wrap gap-3">
        {items.map((it) => {
          const n = value.indexOf(it.id);
          return (
            <li key={it.id}>
              <button
                type="button"
                onClick={() => toggle(it.id)}
                aria-pressed={n >= 0}
                className={cn(
                  "relative flex w-28 flex-col items-center gap-1 rounded-2xl p-2 text-center text-xs font-semibold ring-2 transition",
                  n >= 0 ? "bg-sun/20 ring-sun" : "ring-royal-100 hover:ring-royal-300",
                  n < 0 && value.length >= max && "opacity-40",
                )}
              >
                {it.img ? <img src={it.img} alt="" className="h-16 w-full rounded-xl object-cover" /> : <span className="h-16 w-full rounded-xl bg-royal-50" />}
                <span className="line-clamp-2">{it.name}</span>
                {n >= 0 && (
                  <span className="absolute -top-2 -right-2 grid h-6 w-6 place-items-center rounded-full bg-royal-600 text-white">{n + 1}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </Field>
  );
}
