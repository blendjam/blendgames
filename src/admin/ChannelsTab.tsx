import {
  ArrowDownIcon,
  ArrowSquareOutIcon,
  ArrowUpIcon,
  CopyIcon,
  EyeIcon,
  EyeSlashIcon,
  FloppyDiskIcon,
  ImageIcon,
  PlusIcon,
  SpinnerGapIcon,
  StarIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { cn, safeUrl, type ChannelPage, type ChannelProduct, type LinkItem } from "@/lib/catalog";
import { brandOf, LinkBrandIcon, normalizeLinkUrl } from "@/links/brands";
import { useAdmin } from "./admin-context";
import { api, slugify } from "./api";
import { IconBtn, ImageField, TextArea, TextField, Toggle, UploadButton } from "./fields";

const ORIGIN = "https://links.blendjam.net/";
/** Same list as RESERVED_SLUGS in server/lib/schema.mjs. */
const RESERVED = new Set(["admin", "api", "assets", "brand", "uploads", "channels", "catalog", "links", "preview", "new", "index", "static", "www", "favicon", "robots", "sitemap"]);
const ACCENTS = ["#3a6df0", "#0ea5e9", "#2557e0", "#7c3aed", "#e11d48", "#f97316", "#16a34a", "#1d1533"];

const newId = () => Math.random().toString(16).slice(2, 10).padEnd(8, "0");
const toSlug = (v: string) => slugify(v).slice(0, 40).replace(/-+$/, "");

const blankPage = (): ChannelPage => ({
  slug: "",
  name: "",
  bio: "",
  avatar: "",
  accent: ACCENTS[0],
  socials: [],
  linksTitle: "",
  links: [],
  productsTitle: "Products",
  products: [],
  disclosure: "",
  hidden: false,
  updatedAt: "",
});

function linkProblem(l: { title: string; url: string }) {
  if (!l.title.trim()) return "Give it a title.";
  if (!l.url.trim()) return "Paste the link.";
  if (!normalizeLinkUrl(l.url)) return "That doesn't look like a link. Paste the full address, like https://…";
  return "";
}
function productProblem(p: ChannelProduct) {
  return linkProblem(p) || (p.image.trim() && !safeUrl(p.image.trim()) ? "The image address won't load. Paste an https:// link or upload one." : "");
}
function slugProblem(slug: string) {
  if (!slug) return "Pick an address: letters, numbers and dashes.";
  if (RESERVED.has(slug)) return `"${slug}" is taken by the site itself. Pick another.`;
  return "";
}

/** The page as the server wants it: trimmed, links completed with https://. */
function prepare(p: ChannelPage): ChannelPage {
  return {
    ...p,
    name: p.name.trim(),
    slug: toSlug(p.slug),
    accent: /^#[0-9a-f]{6}$/i.test(p.accent) ? p.accent.toLowerCase() : ACCENTS[0],
    socials: p.socials.map((s) => ({ ...s, url: normalizeLinkUrl(s.url) })).filter((s) => s.url),
    links: p.links.map((l) => ({ ...l, title: l.title.trim(), subtitle: l.subtitle.trim(), url: normalizeLinkUrl(l.url) })),
    products: p.products.map((x) => ({ ...x, title: x.title.trim(), price: x.price.trim(), image: x.image.trim(), url: normalizeLinkUrl(x.url) })),
  };
}

function move<T>(list: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export default function ChannelsTab() {
  const { catalog } = useAdmin();
  const { slug } = useParams();
  const navigate = useNavigate();
  const pages = catalog.channelPages ?? [];
  const dirty = useRef(false);

  const isNew = slug === "new";
  const current = isNew ? null : (pages.find((p) => p.slug === slug) ?? pages[0] ?? null);
  const go = (to: string) => {
    if (dirty.current && !confirm("Leave without saving your changes?")) return;
    dirty.current = false;
    navigate(to);
  };

  return (
    <div>
      <div>
        <h1 className="text-4xl font-bold">Channel pages</h1>
        <p className="mt-1 text-ink/60">
          A link page for each channel, like <span className="font-semibold text-royal-600">links.blendjam.net/infographinx</span>. Plain and tiny, so it opens fast on any phone.
        </p>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {pages.map((p) => {
          const active = !isNew && current?.slug === p.slug;
          return (
            <button
              key={p.slug}
              type="button"
              onClick={() => go(`/admin/channels/${p.slug}`)}
              className={cn(
                "font-display flex items-center gap-2 rounded-full py-1.5 pr-4 pl-1.5 font-semibold transition",
                active ? "bg-royal-600 text-white shadow-[0_4px_0_0_var(--color-royal-800)]" : "bg-white text-royal-700 shadow-[0_4px_0_0_var(--color-royal-100)] hover:bg-royal-50",
              )}
            >
              <Avatar page={p} />
              {p.name}
              {p.hidden && <EyeSlashIcon weight="bold" aria-label="unpublished" />}
            </button>
          );
        })}
        <button type="button" className="btn btn-royal btn-sm self-center" onClick={() => go("/admin/channels/new")}>
          <PlusIcon weight="bold" aria-hidden /> New page
        </button>
      </div>

      {isNew || current ? (
        <ChannelEditor
          key={isNew ? "new" : current!.slug}
          original={isNew ? null : current}
          onDirty={(d) => {
            dirty.current = d;
          }}
          onSaved={(s) => {
            dirty.current = false;
            if (s !== slug) navigate(`/admin/channels/${s}`, { replace: true });
          }}
          onDeleted={() => {
            dirty.current = false;
            navigate("/admin/channels", { replace: true });
          }}
        />
      ) : (
        <p className="mt-6 rounded-[24px] bg-white p-6 text-center text-ink/60 shadow-[0_6px_0_0_var(--color-royal-100)]">No channel pages yet. Make your first one with New page.</p>
      )}
    </div>
  );
}

function Avatar({ page }: { page: ChannelPage }) {
  const src = safeUrl(page.avatar);
  return src ? (
    <img src={src} alt="" className="h-7 w-7 rounded-full bg-white object-cover" />
  ) : (
    <span className="grid h-7 w-7 place-items-center rounded-full text-sm font-bold text-white" style={{ background: page.accent }}>
      {[...page.name][0]?.toUpperCase() ?? "?"}
    </span>
  );
}

function Card({ title, sub, action, children }: { title: string; sub?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[24px] bg-white p-5 shadow-[0_6px_0_0_var(--color-royal-100)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-royal-700">{title}</h2>
          {sub && <p className="text-sm text-ink/60">{sub}</p>}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function BrandChip({ url }: { url: string }) {
  const brand = brandOf(normalizeLinkUrl(url));
  return (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-[var(--c)] shadow-[0_3px_0_0_var(--color-royal-100)]" style={{ "--c": brand.color } as CSSProperties}>
      <LinkBrandIcon name={brand.key} size={22} />
    </span>
  );
}

/** Fixes a typed address (adds https://) when the field loses focus. */
const fixUrlOnBlur = (value: string, set: (v: string) => void) => () => {
  const fixed = normalizeLinkUrl(value);
  if (fixed && fixed !== value) set(fixed);
};

function rowClass(problem: string, hidden: boolean) {
  return cn("rounded-2xl p-3 ring-2 transition", problem ? "bg-jam/5 ring-jam/50" : hidden ? "bg-royal-50/60 ring-royal-100 opacity-70" : "bg-royal-50 ring-transparent");
}

function ChannelEditor({
  original,
  onDirty,
  onSaved,
  onDeleted,
}: {
  original: ChannelPage | null;
  onDirty: (dirty: boolean) => void;
  onSaved: (slug: string) => void;
  onDeleted: () => void;
}) {
  const { run, toast } = useAdmin();
  const [page, setPage] = useState<ChannelPage>(original ?? blankPage());
  const [slugTouched, setSlugTouched] = useState(!!original);
  const [showProblems, setShowProblems] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(page) !== JSON.stringify(original ?? blankPage());
  useEffect(() => {
    onDirty(dirty);
  }, [dirty, onDirty]);

  const set = <K extends keyof ChannelPage>(k: K, v: ChannelPage[K]) => setPage((p) => ({ ...p, [k]: v }));
  const setLink = (i: number, patch: Partial<LinkItem>) => setPage((p) => ({ ...p, links: p.links.map((l, k) => (k === i ? { ...l, ...patch } : l)) }));
  const setProduct = (i: number, patch: Partial<ChannelProduct>) => setPage((p) => ({ ...p, products: p.products.map((x, k) => (k === i ? { ...x, ...patch } : x)) }));
  const setSocial = (i: number, url: string) => setPage((p) => ({ ...p, socials: p.socials.map((s, k) => (k === i ? { ...s, url } : s)) }));

  const slug = toSlug(page.slug);
  const liveUrl = original && !original.hidden ? ORIGIN + original.slug : "";
  const problems = {
    name: page.name.trim() ? "" : "Give the page a name.",
    slug: slugProblem(slug),
    socials: page.socials.map((s) => (s.url.trim() && !normalizeLinkUrl(s.url) ? "That doesn't look like a link." : "")),
    links: page.links.map(linkProblem),
    products: page.products.map(productProblem),
  };
  const shown = (p: string) => (showProblems ? p : "");
  const hasProblems = !!(problems.name || problems.slug || [...problems.socials, ...problems.links, ...problems.products].some(Boolean));

  // ---- live preview: the server renders the real page, so the preview is exactly what visitors get
  const [html, setHtml] = useState("");
  const seq = useRef(0);
  useEffect(() => {
    const n = ++seq.current;
    const t = setTimeout(async () => {
      try {
        const res = await api.previewChannel({ ...prepare(page), name: page.name.trim() || "Your page", slug: "page" });
        if (n === seq.current) setHtml(res.html);
      } catch {
        /* keep the last preview */
      }
    }, 350);
    return () => clearTimeout(t);
  }, [page]);

  const save = async () => {
    if (hasProblems) {
      setShowProblems(true);
      toast("Some things need fixing first (marked in red).", "error");
      return;
    }
    setBusy(true);
    const next = prepare(page);
    const c = await run(() => api.saveChannel(original?.slug ?? next.slug, next), next.hidden ? "Saved (unpublished)" : `Saved: it's live at links.blendjam.net/${next.slug}`);
    setBusy(false);
    const saved = c?.channelPages?.find((p) => p.slug === next.slug);
    if (!saved) return;
    setPage(saved);
    setShowProblems(false);
    onSaved(saved.slug);
  };

  const remove = async () => {
    if (!original || !confirm(`Delete links.blendjam.net/${original.slug}? The link stops working right away.`)) return;
    setBusy(true);
    const c = await run(() => api.deleteChannel(original.slug), "Page deleted");
    setBusy(false);
    if (c) onDeleted();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(liveUrl);
      toast("Link copied. Paste it in your bio.", "ok");
    } catch {
      toast(liveUrl, "info");
    }
  };

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display min-w-0 truncate text-2xl font-bold text-royal-800">{original ? original.name : "New page"}</h2>
        <div className="flex flex-wrap items-center gap-2">
          {dirty && <span className="rounded-full bg-sun/30 px-3 py-1 text-xs font-bold tracking-wide text-sun-ink uppercase">Unsaved changes</span>}
          {original && (
            <button type="button" className="btn btn-white btn-sm" onClick={remove} disabled={busy}>
              <TrashIcon weight="bold" aria-hidden /> Delete
            </button>
          )}
          {liveUrl && (
            <>
              <button type="button" className="btn btn-white btn-sm" onClick={copy}>
                <CopyIcon weight="bold" aria-hidden /> Copy link
              </button>
              <a href={liveUrl} target="_blank" rel="noopener" className="btn btn-white btn-sm">
                <ArrowSquareOutIcon weight="bold" aria-hidden /> Open
              </a>
            </>
          )}
          <button className="btn" onClick={save} disabled={busy || (!dirty && !!original)}>
            {busy ? <SpinnerGapIcon className="animate-spin" aria-hidden /> : <FloppyDiskIcon weight="fill" aria-hidden />} Save
          </button>
        </div>
      </div>

      <div className="mt-5 grid items-start gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card title="Top of the page">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <TextField
                    label="Name"
                    required
                    value={page.name}
                    placeholder="infographinx"
                    onChange={(v) => setPage((p) => ({ ...p, name: v, slug: slugTouched ? p.slug : toSlug(v) }))}
                  />
                  {shown(problems.name) && <p className="mt-1 text-sm font-semibold text-jam">{problems.name}</p>}
                </div>
                <div>
                  <label className="label" htmlFor="channel-slug">
                    Address<span className="text-jam"> *</span>
                  </label>
                  <div className={cn("field flex items-center gap-0 !py-0 pr-0", shown(problems.slug) && "ring-2 ring-jam/50")}>
                    <span className="shrink-0 text-ink/45">links.blendjam.net/</span>
                    <input
                      id="channel-slug"
                      className="min-w-0 flex-1 bg-transparent py-2.5 pr-3 outline-none"
                      value={page.slug}
                      placeholder="your-channel"
                      onChange={(e) => {
                        setSlugTouched(true);
                        set("slug", e.target.value.toLowerCase());
                      }}
                      onBlur={() => set("slug", toSlug(page.slug))}
                    />
                  </div>
                  {shown(problems.slug) ? (
                    <p className="mt-1 text-sm font-semibold text-jam">{problems.slug}</p>
                  ) : (
                    original && slug && slug !== original.slug && <p className="mt-1 text-xs font-semibold text-sun-ink">The old address stops working when you save.</p>
                  )}
                </div>
              </div>
              <TextArea label="Bio" value={page.bio} onChange={(v) => set("bio", v)} rows={2} hint="A line or two under the name. Leave empty to hide it." />
              <ImageField label="Logo" value={page.avatar} onChange={(v) => set("avatar", v)} aspect="aspect-square" hint="Square works best. It's also the picture when the link is shared." />
              <div>
                <span className="label">Colour</span>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENTS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Colour ${c}`}
                      onClick={() => set("accent", c)}
                      className={cn("h-9 w-9 rounded-full ring-offset-2 transition", page.accent.toLowerCase() === c ? "ring-3 ring-ink" : "ring-2 ring-black/5 hover:scale-110")}
                      style={{ background: c }}
                    />
                  ))}
                  <label className="flex items-center gap-2 rounded-full bg-royal-50 py-1 pr-3 pl-1">
                    <input type="color" value={/^#[0-9a-f]{6}$/i.test(page.accent) ? page.accent : ACCENTS[0]} onChange={(e) => set("accent", e.target.value)} className="h-7 w-7 cursor-pointer rounded-full" aria-label="Pick any colour" />
                    <input className="w-20 bg-transparent font-mono text-sm outline-none" value={page.accent} onChange={(e) => set("accent", e.target.value.trim())} aria-label="Colour code" />
                  </label>
                </div>
                <p className="mt-1 text-xs text-ink/55">For highlighted links and the glow at the top.</p>
              </div>
              <Toggle label="Unpublished" checked={page.hidden} onChange={(v) => set("hidden", v)} hint="Visitors get a 'no page here' message. Keeps everything so you can publish it later." />
            </div>
          </Card>

          <Card
            title={`Social icons (${page.socials.length})`}
            sub="Round icons under the bio. Paste the profile link; the icon comes from the address."
            action={
              <button type="button" className="btn btn-royal btn-sm" onClick={() => set("socials", [...page.socials, { id: newId(), url: "" }])}>
                <PlusIcon weight="bold" aria-hidden /> Add icon
              </button>
            }
          >
            <ol className="space-y-2">
              {page.socials.map((s, i) => {
                const problem = shown(problems.socials[i]);
                return (
                  <li key={s.id} className={rowClass(problem, false)}>
                    <div className="flex items-center gap-3">
                      <BrandChip url={s.url} />
                      <input
                        className="field min-w-0 flex-1"
                        value={s.url}
                        inputMode="url"
                        placeholder="https://www.youtube.com/@…"
                        aria-label="Profile link"
                        onChange={(e) => setSocial(i, e.target.value)}
                        onBlur={fixUrlOnBlur(s.url, (v) => setSocial(i, v))}
                      />
                      <IconBtn label="Move up" onClick={() => set("socials", move(page.socials, i, -1))} disabled={i === 0}>
                        <ArrowUpIcon weight="bold" />
                      </IconBtn>
                      <IconBtn label="Delete icon" danger onClick={() => set("socials", page.socials.filter((_, k) => k !== i))}>
                        <TrashIcon weight="bold" />
                      </IconBtn>
                    </div>
                    {problem && <p className="mt-2 pl-14 text-sm font-semibold text-jam">{problem}</p>}
                  </li>
                );
              })}
            </ol>
            {!page.socials.length && <p className="rounded-2xl bg-royal-50 p-4 text-center text-sm text-ink/60">No icons. That's fine: the links below are enough.</p>}
          </Card>

          <Card
            title={`Links (${page.links.length})`}
            sub="Big buttons, top to bottom. The star fills a button with the page colour."
            action={
              <button type="button" className="btn btn-royal btn-sm" onClick={() => set("links", [...page.links, { id: newId(), title: "", url: "", subtitle: "", featured: false, hidden: false }])}>
                <PlusIcon weight="bold" aria-hidden /> Add link
              </button>
            }
          >
            <TextField label="Heading above the links (optional)" value={page.linksTitle} onChange={(v) => set("linksTitle", v)} placeholder="e.g. Watch" className="mb-4" />
            <ol className="space-y-3">
              {page.links.map((l, i) => {
                const problem = shown(problems.links[i]);
                return (
                  <li key={l.id} className={rowClass(problem, l.hidden)}>
                    <div className="flex items-start gap-3">
                      <span className="mt-6">
                        <BrandChip url={l.url} />
                      </span>
                      <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                        <label className="block">
                          <span className="label">Title</span>
                          <input className="field" value={l.title} placeholder="YouTube" onChange={(e) => setLink(i, { title: e.target.value })} />
                        </label>
                        <label className="block">
                          <span className="label">Link</span>
                          <input className="field" value={l.url} inputMode="url" placeholder="https://…" onChange={(e) => setLink(i, { url: e.target.value })} onBlur={fixUrlOnBlur(l.url, (url) => setLink(i, { url }))} />
                        </label>
                        <label className="block sm:col-span-2">
                          <span className="label">Small text under the title (optional)</span>
                          <input className="field" value={l.subtitle} placeholder="@infographinx" onChange={(e) => setLink(i, { subtitle: e.target.value })} />
                        </label>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 sm:pl-14">
                      <IconBtn label={l.featured ? "Highlighted: click to make it white" : "Highlight it in the page colour"} active={l.featured} onClick={() => setLink(i, { featured: !l.featured })}>
                        <StarIcon weight={l.featured ? "fill" : "bold"} />
                      </IconBtn>
                      <IconBtn label={l.hidden ? "Hidden: click to show it" : "Hide it (keeps it here)"} active={l.hidden} onClick={() => setLink(i, { hidden: !l.hidden })}>
                        {l.hidden ? <EyeSlashIcon weight="bold" /> : <EyeIcon weight="bold" />}
                      </IconBtn>
                      <IconBtn label="Move up" onClick={() => set("links", move(page.links, i, -1))} disabled={i === 0}>
                        <ArrowUpIcon weight="bold" />
                      </IconBtn>
                      <IconBtn label="Move down" onClick={() => set("links", move(page.links, i, 1))} disabled={i === page.links.length - 1}>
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
            {!page.links.length && <p className="rounded-2xl bg-royal-50 p-4 text-center text-sm text-ink/60">No links yet. Add your channels, shop or anything else.</p>}
          </Card>

          <Card
            title={`Products (${page.products.length})`}
            sub="Affiliate links and things you sell, shown as picture cards."
            action={
              <button type="button" className="btn btn-royal btn-sm" onClick={() => set("products", [...page.products, { id: newId(), title: "", url: "", image: "", price: "", hidden: false }])}>
                <PlusIcon weight="bold" aria-hidden /> Add product
              </button>
            }
          >
            <TextField label="Heading above the products" value={page.productsTitle} onChange={(v) => set("productsTitle", v)} placeholder="Products" className="mb-4" hint="e.g. My gear, Shop. Leave empty for no heading." />
            <ol className="space-y-3">
              {page.products.map((x, i) => {
                const problem = shown(problems.products[i]);
                const img = safeUrl(x.image.trim());
                return (
                  <li key={x.id} className={rowClass(problem, x.hidden)}>
                    <div className="flex items-start gap-3">
                      <span className="mt-6 grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-white shadow-[0_3px_0_0_var(--color-royal-100)]">
                        {img ? <img src={img} alt="" className="h-full w-full object-cover" /> : <ImageIcon size={26} className="text-royal-300" aria-hidden />}
                      </span>
                      <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_8rem]">
                        <label className="block">
                          <span className="label">Title</span>
                          <input className="field" value={x.title} placeholder="My microphone" onChange={(e) => setProduct(i, { title: e.target.value })} />
                        </label>
                        <label className="block">
                          <span className="label">Price (optional)</span>
                          <input className="field" value={x.price} placeholder="$49" onChange={(e) => setProduct(i, { price: e.target.value })} />
                        </label>
                        <label className="block sm:col-span-2">
                          <span className="label">Link (affiliate or shop)</span>
                          <input className="field" value={x.url} inputMode="url" placeholder="https://amzn.to/…" onChange={(e) => setProduct(i, { url: e.target.value })} onBlur={fixUrlOnBlur(x.url, (url) => setProduct(i, { url }))} />
                        </label>
                        <div className="sm:col-span-2">
                          <span className="label">Picture</span>
                          <div className="flex gap-2">
                            <input className="field min-w-0 flex-1" value={x.image} inputMode="url" placeholder="https://… or upload" aria-label="Picture address" onChange={(e) => setProduct(i, { image: e.target.value })} />
                            <UploadButton onUploaded={(url) => setProduct(i, { image: url })} />
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 sm:pl-[92px]">
                      <IconBtn label={x.hidden ? "Hidden: click to show it" : "Hide it (keeps it here)"} active={x.hidden} onClick={() => setProduct(i, { hidden: !x.hidden })}>
                        {x.hidden ? <EyeSlashIcon weight="bold" /> : <EyeIcon weight="bold" />}
                      </IconBtn>
                      <IconBtn label="Move up" onClick={() => set("products", move(page.products, i, -1))} disabled={i === 0}>
                        <ArrowUpIcon weight="bold" />
                      </IconBtn>
                      <IconBtn label="Move down" onClick={() => set("products", move(page.products, i, 1))} disabled={i === page.products.length - 1}>
                        <ArrowDownIcon weight="bold" />
                      </IconBtn>
                      <IconBtn label="Delete product" danger onClick={() => set("products", page.products.filter((_, k) => k !== i))}>
                        <TrashIcon weight="bold" />
                      </IconBtn>
                      {problem && <span className="text-sm font-semibold text-jam">{problem}</span>}
                      {!problem && x.hidden && <span className="text-sm font-semibold text-royal-400">Hidden from the page</span>}
                    </div>
                  </li>
                );
              })}
            </ol>
            {!page.products.length && <p className="rounded-2xl bg-royal-50 p-4 text-center text-sm text-ink/60">No products yet. The section doesn't show until you add one.</p>}
            <div className="mt-4">
              <TextArea
                label="Affiliate note (optional)"
                value={page.disclosure}
                onChange={(v) => set("disclosure", v)}
                rows={2}
                placeholder="Some links are affiliate links: I may earn a small commission, at no extra cost to you."
                hint="Small print at the bottom. Amazon and most affiliate programs ask for one."
              />
            </div>
          </Card>
        </div>

        <aside className="xl:sticky xl:top-24">
          <p className="label text-center">Preview</p>
          <div className="mx-auto h-[720px] max-w-[360px] overflow-hidden rounded-[44px] border-[10px] border-ink bg-ink shadow-[0_10px_0_0_var(--color-royal-200)]">
            {html ? (
              <iframe title="Page preview" srcDoc={html} sandbox="allow-popups allow-popups-to-escape-sandbox" className="h-full w-full rounded-[34px] bg-white" />
            ) : (
              <div className="grid h-full place-items-center rounded-[34px] bg-white text-royal-300">
                <SpinnerGapIcon size={32} className="animate-spin" aria-hidden />
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
