import { ArrowUpRightIcon, CodeIcon, CubeIcon, HandWavingIcon, PencilSimpleIcon, RocketLaunchIcon } from "@phosphor-icons/react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { safeUrl } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { usePageTitle } from "@/lib/hooks";
import { Eyebrow, Mascot } from "@/components/ui/Brand";
import { BRAND_COLOR, BrandIcon } from "@/components/ui/BrandIcon";
import { Orb, Plus3D, Star3D, Wave } from "@/components/ui/Decor";

const STEPS = [
  { Icon: PencilSimpleIcon, title: "Doodle the idea", text: "Every game starts as a scribble and a big “what if?”", color: "#ffc83d", edge: "#e9a100" },
  { Icon: CubeIcon, title: "Blend it in 3D", text: "Characters and props get sculpted, shaded and animated in Blender.", color: "#a855f7", edge: "#7e22ce" },
  { Icon: CodeIcon, title: "Jam on the code", text: "Godot, Defold or the web: whatever makes the game feel best.", color: "#8bd450", edge: "#5b9e25" },
  { Icon: RocketLaunchIcon, title: "Ship & play", text: "Out on Google Play, itch.io and your browser. Then on to the next one.", color: "#ff7a3d", edge: "#c2410c" },
];

export default function AboutPage() {
  usePageTitle("About");
  const { catalog } = useCatalog();
  const site = catalog?.site;
  const studio = site?.studioName || "blendjam";
  const paragraphs = (site?.about || "").split(/\n{2,}/).filter(Boolean);
  const skills = ["Game design", "3D modelling", "Character art", "Animation", "Motion graphics"];

  return (
    <>
      <section className="relative overflow-hidden pt-32 pb-28 md:pt-40">
        <div className="bg-halftone absolute inset-0" style={{ maskImage: "linear-gradient(to bottom, black, transparent)" }} />
        <Orb className="animate-float top-40 right-[8%] h-16 w-16" />
        <Star3D className="animate-float bottom-24 left-[44%] hidden h-10 w-10 lg:block" rotate={16} />
        <Plus3D className="animate-float-slow top-36 left-[6%] h-9 w-9" color="#ff8fc7" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="relative mx-auto aspect-square w-full max-w-[380px]">
            <div className="absolute inset-0 rotate-6 rounded-[64px] bg-sun shadow-[0_12px_0_0_var(--color-sun-deep)]" />
            <div className="bg-halftone-royal absolute inset-0 rotate-6 rounded-[64px]" />
            <div className="absolute inset-[8%] -rotate-3 rounded-[52px] bg-royal-500 shadow-[inset_0_-10px_0_rgb(10_27_85/0.25)]" />
            <Mascot hop alt="The blendjam mascot" className="absolute bottom-[10%] left-1/2 w-[50%] -translate-x-1/2" />
            <div className="font-display animate-wiggle absolute -top-4 -right-2 rounded-2xl rounded-bl-sm bg-white px-4 py-2 text-lg font-bold text-royal-700 shadow-[0_5px_0_0_var(--color-royal-200)]">
              <HandWavingIcon weight="fill" className="mr-1 inline text-sun-deep" aria-hidden /> Hi there!
            </div>
          </div>

          <div className="animate-pop-in">
            <Eyebrow>About {studio}</Eyebrow>
            <h1 className="mt-6 text-[clamp(2.8rem,6.5vw,5rem)] leading-[0.95] font-bold">
              A tiny studio with <span className="text-sun">big, jammy</span> ideas.
            </h1>
            <div className="mt-6 space-y-4 text-lg leading-relaxed text-white/85">
              {paragraphs.length ? paragraphs.map((p, i) => <p key={i}>{p}</p>) : <p>{site?.intro}</p>}
            </div>
            {site?.ownerName && (
              <p className="font-display mt-6 text-2xl font-semibold text-sun">— {site.ownerName}</p>
            )}
          </div>
        </div>
      </section>

      <section className="relative bg-mist pb-28 text-ink">
        <Wave fill="#f2f5ff" className="absolute -top-[49px] left-0 md:-top-[89px]" />
        <div className="mx-auto max-w-6xl px-6 pt-12">
          <p className="font-display text-sm font-semibold tracking-[0.25em] text-royal-500 uppercase">The recipe</p>
          <h2 className="mt-2 text-4xl font-bold sm:text-5xl">How a game gets blended</h2>

          <ol className="relative mt-14 grid gap-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            <span className="absolute top-10 right-[12%] left-[12%] hidden border-t-4 border-dashed border-royal-200 lg:block" aria-hidden />
            {STEPS.map(({ Icon, title, text, color, edge }, i) => (
              <li key={title} className="relative text-center">
                <span
                  className="relative mx-auto grid h-20 w-20 place-items-center rounded-[26px] text-white transition hover:-rotate-6"
                  style={{ background: color, boxShadow: `0 7px 0 0 ${edge}, 0 18px 24px -12px rgb(10 27 85 / 0.5)` }}
                >
                  <Icon weight="duotone" size={40} aria-hidden />
                  <span className="font-display absolute -top-3 -right-3 grid h-8 w-8 place-items-center rounded-full bg-ink text-sm font-bold text-white">
                    {i + 1}
                  </span>
                </span>
                <h3 className="mt-6 text-2xl font-bold">{title}</h3>
                <p className="mx-auto mt-2 max-w-[16rem] text-ink/65">{text}</p>
              </li>
            ))}
          </ol>

          <div className="mt-24 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <div className="rounded-[28px] bg-white p-8 shadow-[0_8px_0_0_var(--color-royal-100)]">
              <h2 className="text-3xl font-bold">The toolbox</h2>
              <ul className="mt-6 grid grid-cols-3 gap-4">
                {(site?.tools ?? []).map((t) => (
                  <li key={t} className="grid place-items-center gap-2 rounded-2xl bg-royal-50 p-4 text-center">
                    <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-[var(--c)] shadow-[0_4px_0_0_var(--color-royal-100)]" style={{ "--c": BRAND_COLOR[t.toLowerCase()] ?? "#2557e0" } as CSSProperties}>
                      <BrandIcon name={t} size={30} />
                    </span>
                    <span className="font-display font-semibold">{t}</span>
                  </li>
                ))}
              </ul>
              <ul className="mt-6 flex flex-wrap gap-2">
                {skills.map((s) => (
                  <li key={s} className="rounded-full bg-sun/30 px-3 py-1 text-sm font-semibold text-sun-ink">
                    {s}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[28px] bg-royal-600 p-8 text-white shadow-[0_8px_0_0_var(--color-royal-800)]">
              <h2 className="text-3xl font-bold">Find me around the internet</h2>
              <a href={`mailto:${site?.email || "slamsal2000@gmail.com"}`} className="btn btn-jam mt-5">
                <BrandIcon name="email" size={18} /> {site?.email || "slamsal2000@gmail.com"}
              </a>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {(site?.socials ?? []).map((s) => {
                  const href = s.platform === "email" ? `mailto:${s.url}` : safeUrl(s.url);
                  return href ? (
                    <li key={s.platform + s.url}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center gap-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-white hover:text-ink"
                      >
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-[var(--c)]" style={{ "--c": BRAND_COLOR[s.platform] } as CSSProperties}>
                          <BrandIcon name={s.platform} size={22} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="font-display block font-semibold">{s.label || s.platform}</span>
                          {s.handle && <span className="block truncate text-sm opacity-70">{s.handle}</span>}
                        </span>
                        <ArrowUpRightIcon weight="bold" className="opacity-50" aria-hidden />
                      </a>
                    </li>
                  ) : null;
                })}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="relative pb-36">
        <Wave fill="#f2f5ff" className="absolute top-0 left-0 -translate-y-px rotate-180" />
        <div className="mx-auto flex max-w-6xl flex-col items-center px-6 pt-24 text-center">
          <h2 className="text-4xl font-bold sm:text-5xl">Enough reading. Let&apos;s play!</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/games" className="btn btn-lg">Browse the games</Link>
            <Link to="/art" className="btn btn-ghost btn-lg">See the 3D art</Link>
          </div>
        </div>
      </section>
    </>
  );
}
