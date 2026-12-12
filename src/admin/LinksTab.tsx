import { ArrowDownIcon, ArrowSquareOutIcon, ArrowUpIcon, EyeIcon, EyeSlashIcon, FloppyDiskIcon, PlusIcon, SpinnerGapIcon, StarIcon, TrashIcon } from "@phosphor-icons/react";
import { useState, type CSSProperties } from "react";
import { cn, type LinkItem, type LinkPage } from "@/lib/catalog";
import { brandOf, LinkBrandIcon, normalizeLinkUrl } from "@/links/brands";
import { LinkPageView } from "@/links/LinkPageView";
import { useAdmin } from "./admin-context";
import { api } from "./api";
import { IconBtn, TextArea, TextField, Toggle } from "./fields";

const PAGE_URL = "https://links.blendjam.net/";

const newId = () => Math.random().toString(16).slice(2, 10).padEnd(8, "0");

/** What's wrong with a link, or "" if it can be saved. */
function problemOf(l: LinkItem) {
  if (!l.title.trim()) return "Give it a title.";
  if (!l.url.trim()) return "Paste the link.";
  if (!normalizeLinkUrl(l.url)) return "That doesn't look like a link. Paste the full address, like https://…";
  return "";
}

export default function LinksTab() {
  const { catalog, run, toast } = useAdmin();
  const [page, setPage] = useState<LinkPage>(catalog.linkPage);
  const [saving, setSaving] = useState(false);
  const [showProblems, setShowProblems] = useState(false);
  const dirty = JSON.stringify(page) !== JSON.stringify(catalog.linkPage);

  const set = <K extends keyof LinkPage>(k: K, v: LinkPage[K]) => setPage((p) => ({ ...p, [k]: v }));
  const setLink = (i: number, patch: Partial<LinkItem>) => set("links", page.links.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= page.links.length) return;
    const next = [...page.links];
    [next[i], next[j]] = [next[j], next[i]];
    set("links", next);
  };
  const add = () => {
    set("links", [...page.links, { id: newId(), title: "", url: "", subtitle: "", featured: false, hidden: false }]);
    setShowProblems(false);
  };

  const save = async () => {
    if (page.links.some((l) => problemOf(l))) {
      setShowProblems(true);
      toast("Some links need fixing first (marked in red).", "error");
      return;
    }
    setSaving(true);
    const links = page.links.map((l) => ({ ...l, title: l.title.trim(), subtitle: l.subtitle.trim(), url: normalizeLinkUrl(l.url) }));
    const c = await run(() => api.saveLinks({ ...page, links }), "Link page saved: it's live");
    if (c) {
      setPage(c.linkPage);
      setShowProblems(false);
    }
    setSaving(false);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">Link page</h1>
          <p className="mt-1 text-ink/60">
            The page behind the link in your Instagram and other bios:{" "}
            <a href={PAGE_URL} target="_blank" rel="noopener" className="font-semibold text-royal-600 underline decoration-royal-200 underline-offset-2 hover:decoration-royal-600">
              links.blendjam.net
            </a>
          </p>
        </div>
        <div className="flex items-center gap-3">
          {dirty && <span className="rounded-full bg-sun/30 px-3 py-1 text-xs font-bold tracking-wide text-sun-ink uppercase">Unsaved changes</span>}
          <a href={PAGE_URL} target="_blank" rel="noopener" className="btn btn-white">
            <ArrowSquareOutIcon weight="bold" aria-hidden /> Open
          </a>
          <button className="btn" onClick={save} disabled={saving || !dirty}>
            {saving ? <SpinnerGapIcon className="animate-spin" aria-hidden /> : <FloppyDiskIcon weight="fill" aria-hidden />} Save
          </button>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="space-y-4 rounded-[24px] bg-white p-5 shadow-[0_6px_0_0_var(--color-royal-100)]">
            <h2 className="font-display text-xl font-bold text-royal-700">Top of the page</h2>
            <TextField label="Title" value={page.title} onChange={(v) => set("title", v)} hint='The big name under the mascot. A name ending in "jam" gets the yellow jam.' />
            <TextArea label="Bio" value={page.bio} onChange={(v) => set("bio", v)} rows={2} hint="A line or two under the title. Leave empty to hide it." />
            <Toggle
              label="Show social icons"
              checked={page.showSocials}
              onChange={(v) => set("showSocials", v)}
              hint="The round icons from Site & socials (Instagram, YouTube…), under the bio."
            />
          </section>

          <section className="rounded-[24px] bg-white p-5 shadow-[0_6px_0_0_var(--color-royal-100)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-royal-700">Links ({page.links.length})</h2>
                <p className="text-sm text-ink/60">Top to bottom, as they show on the page. The icon comes from the address.</p>
              </div>
              <button type="button" className="btn btn-royal btn-sm" onClick={add}>
                <PlusIcon weight="bold" aria-hidden /> Add link
              </button>
            </div>

            <ol className="mt-5 space-y-3">
              {page.links.map((l, i) => {
                const brand = brandOf(normalizeLinkUrl(l.url));
                const problem = showProblems ? problemOf(l) : "";
                return (
                  <li
                    key={l.id}
                    className={cn(
                      "rounded-2xl p-3 ring-2 transition",
                      problem ? "bg-jam/5 ring-jam/50" : l.hidden ? "bg-royal-50/60 ring-royal-100 opacity-70" : "bg-royal-50 ring-transparent",
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-6 grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-[var(--c)] shadow-[0_3px_0_0_var(--color-royal-100)]" style={{ "--c": brand.color } as CSSProperties}>
                        <LinkBrandIcon name={brand.key} size={22} />
                      </span>
                      <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                        <label className="block">
                          <span className="label">Title</span>
                          <input className="field" value={l.title} placeholder="Buy me a momo" onChange={(e) => setLink(i, { title: e.target.value })} />
                        </label>
                        <label className="block">
                          <span className="label">Link</span>
                          <input
                            className="field"
                            value={l.url}
                            inputMode="url"
                            placeholder="https://…"
                            onChange={(e) => setLink(i, { url: e.target.value })}
                            onBlur={() => {
                              const fixed = normalizeLinkUrl(l.url);
                              if (fixed && fixed !== l.url) setLink(i, { url: fixed });
                            }}
                          />
                        </label>
                        <label className="block sm:col-span-2">
                          <span className="label">Small text under the title (optional)</span>
                          <input className="field" value={l.subtitle} placeholder="e.g. 3D models, templates and game assets" onChange={(e) => setLink(i, { subtitle: e.target.value })} />
                        </label>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 sm:pl-14">
                      <IconBtn label={l.featured ? "Highlighted (yellow): click to make it white" : "Highlight it in yellow"} active={l.featured} onClick={() => setLink(i, { featured: !l.featured })}>
                        <StarIcon weight={l.featured ? "fill" : "bold"} />
                      </IconBtn>
                      <IconBtn label={l.hidden ? "Hidden: click to show it" : "Hide it (keeps it here)"} active={l.hidden} onClick={() => setLink(i, { hidden: !l.hidden })}>
                        {l.hidden ? <EyeSlashIcon weight="bold" /> : <EyeIcon weight="bold" />}
                      </IconBtn>
                      <IconBtn label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
                        <ArrowUpIcon weight="bold" />
                      </IconBtn>
                      <IconBtn label="Move down" onClick={() => move(i, 1)} disabled={i === page.links.length - 1}>
                        <ArrowDownIcon weight="bold" />
                      </IconBtn>
                      <IconBtn label="Delete link" danger onClick={() => set("links", page.links.filter((_, k) => k !== i))}>
                        <TrashIcon weight="bold" />
                      </IconBtn>
                      {problem && <span className="text-sm font-semibold text-jam">{problem}</span>}
                      {!problem && l.hidden && <span className="text-sm font-semibold text-royal-400">Hidden from the page</span>}
                    </div>
                  </li>
                );
              })}
            </ol>
            {!page.links.length && <p className="mt-5 rounded-2xl bg-royal-50 p-4 text-center text-ink/60">No links yet. Add your first one.</p>}
          </section>
        </div>

        <aside className="xl:sticky xl:top-24">
          <p className="label text-center">Preview</p>
          <div className="mx-auto h-[720px] max-w-[360px] overflow-hidden rounded-[44px] border-[10px] border-ink bg-ink shadow-[0_10px_0_0_var(--color-royal-200)]">
            <div className="no-scrollbar h-full overflow-y-auto rounded-[34px]">
              <LinkPageView page={page} socials={catalog.site.socials} preview />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
