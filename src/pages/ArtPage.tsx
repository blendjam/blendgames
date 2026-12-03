import { ArrowUpRightIcon, CubeIcon, PaintBrushIcon, PlayIcon, SparkleIcon } from "@phosphor-icons/react";
import { useState, type CSSProperties } from "react";
import { cn, safeUrl, socialFor, youtubeThumb, type Artwork } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { usePageTitle } from "@/lib/hooks";
import { Modal } from "@/components/media/Lightbox";
import { YouTubeLite } from "@/components/media/YouTubeLite";
import { Eyebrow, Mascot } from "@/components/ui/Brand";
import { BRAND_COLOR, BrandIcon } from "@/components/ui/BrandIcon";
import { Cube3D, Orb, Plus3D, Ring3D, Star3D, Wave } from "@/components/ui/Decor";

const thumb = (a: Artwork) => (a.kind === "youtube" ? youtubeThumb(a.youtubeId) : safeUrl(a.image));

export default function ArtPage() {
  usePageTitle("3D Art");
  const { catalog, status } = useCatalog();
  const art = catalog?.artworks ?? [];
  const site = catalog?.site;
  const [tool, setTool] = useState("All");
  const [open, setOpen] = useState<number | null>(null);

  const tools = ["All", ...new Set(art.flatMap((a) => a.tools))];
  const list = tool === "All" ? art : art.filter((a) => a.tools.includes(tool));
  const heroArt = (site?.heroArt ?? []).map((id) => art.find((a) => a.id === id)).filter((a): a is Artwork => !!a);
  const reel = heroArt.find((a) => a.kind === "youtube") ?? art.find((a) => a.featured && a.kind === "youtube") ?? art.find((a) => a.kind === "youtube");
  const picks = heroArt.filter((a) => a.id !== reel?.id);
  const frames = (picks.length ? picks : art.filter((a) => a.featured && a.id !== reel?.id)).slice(0, 2);
  const socials = (site?.socials ?? []).filter((s) => ["artstation", "instagram", "youtube"].includes(s.platform));
  const instagram = site ? socialFor(site, "instagram") : undefined;
  const artstation = site ? socialFor(site, "artstation") : undefined;

  return (
    <>
      {/* ------------------------------------------------ hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-grape-deep via-grape to-royal-600 pt-32 pb-32 md:pt-40">
        <div className="bg-halftone absolute inset-0 opacity-70" />
        <Orb className="animate-float top-36 left-[42%] hidden h-14 w-14 md:block" color="#ff8fc7" />
        <Star3D className="animate-float bottom-28 left-[8%] hidden h-12 w-12 lg:block" rotate={-12} />
        <Plus3D className="animate-float-slow top-28 right-[6%] h-10 w-10" color="#8bd450" rotate={12} />
        <Ring3D className="animate-float-slow bottom-20 right-[44%] h-16 w-16 opacity-80" color="#ffc83d" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-[1.05fr_1fr]">
          <div className="animate-pop-in">
            <Eyebrow>
              <PaintBrushIcon weight="fill" className="text-sun" aria-hidden /> The 3D studio
            </Eyebrow>
            <h1 className="mt-6 text-[clamp(3rem,7.5vw,5.8rem)] leading-[0.92] font-bold">
              Also a <span className="squiggle text-sun">3D</span>
              <br />
              designer.
            </h1>
            <p className="mt-6 max-w-lg text-lg text-white/85 sm:text-xl">
              The same hands that build the games also sculpt, shade and animate in Blender: characters, product animations,
              motion graphics and Geometry Nodes experiments.
            </p>
            {site?.commissionsOpen && (
              <a href={safeUrl(instagram?.url) || undefined} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-full bg-leaf px-4 py-2 font-bold text-[#1f3d0a] shadow-[0_4px_0_0_var(--color-leaf-deep)] transition hover:-translate-y-0.5">
                <SparkleIcon weight="fill" aria-hidden /> Open for commissions
              </a>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              {reel && (
                <a href="#showreel" className="btn btn-lg">
                  <PlayIcon weight="fill" size={20} aria-hidden /> Watch the reel
                </a>
              )}
              {socials.map((s) =>
                safeUrl(s.url) ? (
                  <a
                    key={s.platform}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-white"
                    style={{ "--btn-fg": BRAND_COLOR[s.platform] } as CSSProperties}
                  >
                    <BrandIcon name={s.platform} size={18} /> <span className="text-ink">{s.label}</span>
                  </a>
                ) : null,
              )}
            </div>
          </div>

          <div className="relative mx-auto aspect-square w-full max-w-[460px]" style={{ perspective: "1000px" }}>
            <div className="absolute inset-[16%] rounded-full bg-sun/30 blur-3xl" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <Cube3D size={170} />
            </div>
            {frames.map((a, i) => (
              <div
                key={a.id}
                className={cn(
                  "animate-float absolute w-[52%] overflow-hidden rounded-[22px] border-[5px] border-white bg-white shadow-[0_24px_40px_-16px_rgb(10_27_85/0.7)]",
                  i === 0 ? "top-[2%] -left-[2%]" : "right-[-2%] bottom-[8%]",
                )}
                style={{
                  transform: i === 0 ? "rotateY(18deg) rotateZ(-6deg)" : "rotateY(-18deg) rotateZ(5deg)",
                  animationDelay: `${-i * 2}s`,
                }}
              >
                <img src={thumb(a)} alt={a.title} className="aspect-video w-full object-cover" />
              </div>
            ))}
            <Mascot className="animate-hop absolute bottom-[2%] left-[6%] h-[30%] w-auto -rotate-6 drop-shadow-xl" />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ showreel */}
      <div className="relative bg-mist pb-24 text-ink">
        <Wave fill="#f2f5ff" className="absolute -top-[49px] left-0 md:-top-[89px]" />
        {reel && (
          <section id="showreel" className="mx-auto grid max-w-6xl scroll-mt-28 items-center gap-10 px-6 pt-12 lg:grid-cols-[1.5fr_1fr]">
            <YouTubeLite id={reel.youtubeId} title={reel.title} className="card-pop" />
            <div>
              <p className="font-display text-sm font-semibold tracking-[0.25em] text-grape uppercase">Showreel</p>
              <h2 className="mt-2 text-4xl font-bold">{reel.title}</h2>
              {reel.description && <p className="mt-3 text-lg text-ink/70">{reel.description}</p>}
              {!!reel.tools.length && <ToolChips tools={reel.tools} className="mt-5" />}
              {safeUrl(reel.link) && (
                <a href={reel.link} target="_blank" rel="noopener noreferrer" className="btn btn-jam mt-6">
                  <BrandIcon name="youtube" size={18} /> Watch on YouTube
                </a>
              )}
            </div>
          </section>
        )}

        {/* ------------------------------------------------ gallery */}
        <section className="mx-auto max-w-6xl px-6 pt-24" aria-labelledby="gallery-title">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-display text-sm font-semibold tracking-[0.25em] text-royal-500 uppercase">Gallery</p>
              <h2 id="gallery-title" className="mt-2 text-4xl font-bold sm:text-5xl">
                Fresh renders
              </h2>
            </div>
            {tools.length > 2 && (
              <div className="no-scrollbar -my-2 flex gap-2 overflow-x-auto py-2" role="tablist" aria-label="Filter by tool">
                {tools.map((t) => (
                  <button
                    key={t}
                    role="tab"
                    aria-selected={tool === t}
                    onClick={() => setTool(t)}
                    className={cn(
                      "font-display shrink-0 rounded-full px-4 py-2 font-semibold transition",
                      tool === t ? "bg-grape text-white shadow-[0_4px_0_0_var(--color-grape-deep)]" : "bg-white text-ink shadow-[0_4px_0_0_var(--color-royal-100)] hover:-translate-y-0.5",
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>

          {status === "loading" ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="aspect-[4/3] animate-pulse rounded-[24px] bg-royal-100" />
              ))}
            </div>
          ) : list.length ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((a, i) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setOpen(i)}
                  className={cn(
                    "group animate-pop-in rounded-[24px] bg-white p-2.5 text-left shadow-[0_8px_0_0_var(--color-royal-100)] transition duration-300 hover:-translate-y-2",
                    i % 3 === 0 ? "hover:-rotate-1" : i % 3 === 1 ? "hover:rotate-1" : "hover:-rotate-[0.5deg]",
                  )}
                  style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
                >
                  <div className="relative overflow-hidden rounded-[18px] bg-ink">
                    <img src={thumb(a)} alt="" loading="lazy" className="aspect-video w-full object-cover transition duration-500 group-hover:scale-105" />
                    {a.kind === "youtube" && (
                      <span className="absolute right-3 bottom-3 grid h-11 w-11 place-items-center rounded-full bg-sun text-sun-ink shadow-[0_4px_0_0_var(--color-sun-deep)] transition group-hover:scale-110">
                        <PlayIcon weight="fill" size={18} aria-hidden />
                      </span>
                    )}
                    {a.featured && (
                      <span className="font-display absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-grape">★ Featured</span>
                    )}
                  </div>
                  <div className="px-2 pt-3 pb-2">
                    <h3 className="text-lg leading-snug font-bold">{a.title}</h3>
                    {!!a.tools.length && <ToolChips tools={a.tools} className="mt-2" small />}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-10 rounded-2xl bg-white p-8 text-center text-ink/60">New renders are on the way!</p>
          )}
        </section>
      </div>

      {/* ------------------------------------------------ follow + commissions */}
      <section className="relative pb-36">
        <Wave fill="#f2f5ff" className="absolute top-0 left-0 -translate-y-px rotate-180" />
        <div className="mx-auto max-w-6xl px-6 pt-24">
          <h2 className="text-4xl font-bold sm:text-5xl">Follow the 3D journey</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {socials.map((s) =>
              safeUrl(s.url) ? (
                <a
                  key={s.platform}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group card-pop relative overflow-hidden p-6 transition hover:-translate-y-2"
                  style={{ background: `linear-gradient(150deg, ${BRAND_COLOR[s.platform]}, color-mix(in oklab, ${BRAND_COLOR[s.platform]}, #0a1b55 45%))` }}
                >
                  <div className="bg-halftone absolute inset-0" />
                  <BrandIcon name={s.platform} size={120} className="absolute -right-5 -bottom-6 rotate-12 text-white/15 transition group-hover:rotate-0" />
                  <div className="relative">
                    <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-[var(--c)]" style={{ "--c": BRAND_COLOR[s.platform] } as CSSProperties}>
                      <BrandIcon name={s.platform} size={28} />
                    </span>
                    <h3 className="mt-5 text-2xl font-bold">{s.label}</h3>
                    {s.handle && <p className="text-white/75">{s.handle}</p>}
                    <span className="font-display mt-6 inline-flex items-center gap-1 font-semibold">
                      Visit <ArrowUpRightIcon weight="bold" aria-hidden />
                    </span>
                  </div>
                </a>
              ) : null,
            )}
          </div>

          {site?.commissionsOpen && (
            <div className="relative mt-16 overflow-hidden rounded-[36px] bg-white p-8 text-ink sm:p-12">
              <div className="bg-halftone-royal absolute inset-0" />
              <Cube3D size={80} className="absolute top-8 right-10 hidden sm:block" faces={["#a855f7", "#ffc83d", "#5ecbf5", "#dc1f35", "#8bd450", "#ff7a3d"]} />
              <div className="relative max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full bg-leaf/20 px-3 py-1 text-sm font-bold text-leaf-deep">
                  <CubeIcon weight="fill" aria-hidden /> Commissions open
                </span>
                <h2 className="mt-4 text-4xl font-bold sm:text-5xl">Need a 3D artist?</h2>
                <p className="mt-3 text-lg text-ink/70">
                  Characters, product animations, motion graphics and stylised props for your game or brand. Let&apos;s make something chunky.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {site.email && (
                    <a href={`mailto:${site.email}?subject=3D%20commission`} className="btn btn-grape">
                      <BrandIcon name="email" size={18} /> Email me
                    </a>
                  )}
                  {instagram && safeUrl(instagram.url) && (
                    <a href={instagram.url} target="_blank" rel="noopener noreferrer" className="btn btn-jam">
                      <BrandIcon name="instagram" size={18} /> DM on Instagram
                    </a>
                  )}
                  {artstation && safeUrl(artstation.url) && (
                    <a href={artstation.url} target="_blank" rel="noopener noreferrer" className="btn btn-royal">
                      <BrandIcon name="artstation" size={18} /> Portfolio on ArtStation
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {open !== null && list[open] && (
        <Modal
          label={list[open].title}
          onClose={() => setOpen(null)}
          onPrev={list.length > 1 ? () => setOpen((o) => ((o ?? 0) - 1 + list.length) % list.length) : undefined}
          onNext={list.length > 1 ? () => setOpen((o) => ((o ?? 0) + 1) % list.length) : undefined}
        >
          <ArtViewer art={list[open]} />
        </Modal>
      )}
    </>
  );
}

function ArtViewer({ art }: { art: Artwork }) {
  return (
    <figure className="overflow-hidden rounded-[28px] bg-white text-ink">
      {art.kind === "youtube" ? (
        <YouTubeLite key={art.youtubeId} id={art.youtubeId} title={art.title} autoplay />
      ) : (
        <img src={safeUrl(art.image)} alt={art.title} className="max-h-[70vh] w-full bg-ink object-contain" />
      )}
      <figcaption className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h3 className="text-2xl font-bold">{art.title}</h3>
          {art.description && <p className="mt-1 text-ink/70">{art.description}</p>}
          {!!art.tools.length && <ToolChips tools={art.tools} className="mt-2" small />}
        </div>
        {safeUrl(art.link) && (
          <a href={art.link} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-royal">
            Open original <ArrowUpRightIcon weight="bold" aria-hidden />
          </a>
        )}
      </figcaption>
    </figure>
  );
}

function ToolChips({ tools, className, small }: { tools: string[]; className?: string; small?: boolean }) {
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {tools.map((t) => (
        <li
          key={t}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full bg-royal-50 font-semibold text-royal-700",
            small ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-sm",
          )}
        >
          <span style={{ color: BRAND_COLOR[t.toLowerCase()] }}>
            <BrandIcon name={t} size={small ? 12 : 14} />
          </span>
          {t}
        </li>
      ))}
    </ul>
  );
}
