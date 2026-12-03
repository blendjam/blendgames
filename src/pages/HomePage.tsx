import {
  ArrowRightIcon,
  BrowserIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CubeIcon,
  DeviceMobileIcon,
  DownloadSimpleIcon,
  GameControllerIcon,
  PlayIcon,
  SparkleIcon,
  StarIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  compactNumber,
  matchesFilter,
  parseDownloads,
  platformsOf,
  safeUrl,
  socialFor,
  youtubeThumb,
  type Artwork,
  type Catalog,
  type Game,
} from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { usePageTitle } from "@/lib/hooks";
import { GameCard, GameCardSkeleton } from "@/components/games/GameCard";
import { Eyebrow, Mascot } from "@/components/ui/Brand";
import { BRAND_COLOR, BrandIcon } from "@/components/ui/BrandIcon";
import { Cube3D, Orb, Plus3D, Ring3D, Star3D, Wave } from "@/components/ui/Decor";

export default function HomePage() {
  usePageTitle(undefined);
  const { catalog } = useCatalog();

  return (
    <>
      <Hero catalog={catalog} />
      <Ribbons tools={catalog?.site.tools ?? []} />
      <FeaturedGames catalog={catalog} />
      <Flavours catalog={catalog} />
      <Numbers catalog={catalog} />
      <ArtTeaser catalog={catalog} />
      <InTheOven catalog={catalog} />
    </>
  );
}

// ------------------------------------------------------------------ hero

function Hero({ catalog }: { catalog: Catalog | null }) {
  const site = catalog?.site;
  const picked = (catalog?.site.heroGames ?? []).map((id) => catalog?.games.find((g) => g.id === id)).filter((g): g is Game => !!(g?.icon || g?.cover));
  const floating = picked.length ? picked : (catalog?.games ?? []).filter((g) => g.icon).slice(0, 4);
  const heroArt = (catalog?.site.heroArt ?? []).map((id) => catalog?.artworks.find((a) => a.id === id)).filter((a): a is Artwork => !!a);
  const showreel = heroArt.find((a) => a.kind === "youtube") ?? catalog?.artworks.find((a) => a.featured && a.kind === "youtube");
  const headline = site?.headline || "Tiny studio. Mighty games.";
  const [first, ...rest] = headline.split(". ");
  const second = rest.join(". ").replace(/\.$/, "");
  const [mightyWord, ...tail] = second.split(" ");

  return (
    <section className="relative overflow-hidden pt-28 pb-24 md:pt-36 md:pb-32">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div
          className="bg-sunburst animate-spin-slow absolute top-1/2 left-[72%] h-[2200px] w-[2200px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ maskImage: "radial-gradient(circle, black 8%, transparent 42%)" }}
        />
        <div className="bg-halftone absolute inset-0" style={{ maskImage: "linear-gradient(160deg, black, transparent 55%)" }} />
        <div className="absolute top-20 -left-40 h-36 w-[150%] -rotate-[16deg] bg-royal-700/50" />
      </div>

      <Orb className="animate-float-slow top-28 right-[8%] hidden h-20 w-20 lg:block" color="#ffffff" />
      <Orb className="animate-float bottom-24 left-[6%] h-12 w-12" color="#ffffff" />
      <Orb className="animate-float top-[46%] left-[46%] hidden h-8 w-8 lg:block" color="#ffc83d" style={{ animationDelay: "-2s" }} />
      <Star3D className="animate-float bottom-16 left-[38%] h-12 w-12" rotate={-12} />
      <Plus3D className="animate-float-slow top-32 left-[44%] hidden h-9 w-9 md:block" color="#8bd450" rotate={18} />
      <Ring3D className="animate-float-slow -right-8 bottom-10 h-24 w-24 opacity-70" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="animate-pop-in">
          <Eyebrow>
            <SparkleIcon weight="fill" className="text-sun" aria-hidden /> Indie games · 3D design
          </Eyebrow>
          <h1 className="mt-6 text-[clamp(3rem,8vw,6.2rem)] leading-[0.92] font-bold tracking-tight">
            {first.replace(/\.$/, "")}.
            <br />
            <span className="squiggle text-sun">{mightyWord}</span> {tail.join(" ")}
            {second ? "." : ""}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80 sm:text-xl">
            {site?.intro ||
              "Party games for game night, brain-teasing puzzles for your pocket and squishy 3D worlds made in Blender."}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link to="/games" className="btn btn-lg">
              <GameControllerIcon weight="fill" size={24} aria-hidden /> Play our games
            </Link>
            <div className="flex rounded-2xl bg-white/10 p-1.5 ring-1 ring-white/20 backdrop-blur">
              <Link
                to={showreel ? "/art#showreel" : "/art"}
                className="font-display flex items-center gap-2 rounded-xl px-4 py-2 font-semibold hover:bg-white/10"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-leaf-deep shadow-[0_3px_0_0_var(--color-royal-200)]">
                  <PlayIcon weight="fill" size={14} aria-hidden />
                </span>
                Showreel
              </Link>
              <span className="my-2 w-px bg-white/20" />
              <Link to="/art" className="font-display flex items-center gap-2 rounded-xl px-4 py-2 font-semibold hover:bg-white/10">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-royal-600 shadow-[0_3px_0_0_var(--color-royal-200)]">
                  <StarIcon weight="fill" size={14} aria-hidden />
                </span>
                3D Art
              </Link>
            </div>
          </div>

          {!!site?.socials.length && (
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <span className="font-display text-sm font-semibold tracking-[0.2em] text-white/60 uppercase">Find us on</span>
              {site.socials.map((s) => {
                const href = s.platform === "email" ? `mailto:${s.url}` : safeUrl(s.url);
                return href ? (
                  <a
                    key={s.platform + s.url}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={s.label}
                    aria-label={s.label || s.platform}
                    className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[var(--c)] shadow-[0_4px_0_0_rgb(10_27_85/0.35)] transition hover:-translate-y-1 hover:rotate-6"
                    style={{ "--c": BRAND_COLOR[s.platform] } as CSSProperties}
                  >
                    <BrandIcon name={s.platform} size={20} />
                  </a>
                ) : null;
              })}
            </div>
          )}
        </div>

        <MascotStage games={floating} />
      </div>
    </section>
  );
}

const FLOAT_SPOTS = [
  "top-[4%] left-[2%] -rotate-12",
  "top-[0%] right-[6%] rotate-12",
  "top-[44%] -left-[4%] rotate-6",
  "top-[40%] -right-[2%] -rotate-6",
];

function MascotStage({ games }: { games: Game[] }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[480px]">
      <div className="absolute inset-[14%] rounded-full bg-royal-400/50 blur-3xl" />
      <div className="animate-spin-slow absolute inset-[4%] rounded-full border-[3px] border-dashed border-white/25" />

      {/* podium */}
      <div className="absolute bottom-[6%] left-1/2 h-[22%] w-[64%] -translate-x-1/2">
        <span className="absolute inset-x-0 bottom-0 h-[72%] rounded-b-[50%] bg-gradient-to-r from-sun-deep via-[#ffb703] to-sun-deep" />
        <span className="absolute inset-x-0 top-[14%] h-[56%] rounded-[50%] bg-gradient-to-b from-[#ffe08a] to-sun shadow-[inset_0_-6px_0_rgb(233_161_0/0.6)]" />
        <span className="absolute inset-x-[22%] top-[26%] h-[26%] rounded-[50%] bg-ink/20 blur-[2px]" />
      </div>

      <div className="absolute bottom-[24%] left-1/2 w-[44%] -translate-x-1/2">
        <Mascot hop alt="The blendjam mascot: a happy jam cup with a strawberry on its head" className="w-full drop-shadow-[0_20px_14px_rgb(10_27_85/0.4)]" />
      </div>

      <div className="font-display animate-wiggle absolute top-[14%] left-[56%] rounded-2xl rounded-bl-sm bg-white px-4 py-2 text-lg font-bold text-royal-700 shadow-[0_5px_0_0_var(--color-royal-200)]">
        Let&apos;s play!
      </div>

      {games.map((g, i) => (
        <Link
          key={g.id}
          to={`/games/${g.id}`}
          className={`animate-float absolute h-[19%] w-[19%] ${FLOAT_SPOTS[i]}`}
          style={{ animationDelay: `${-i * 1.4}s`, "--r": "0deg" } as CSSProperties}
          title={g.name}
        >
          <img
            src={safeUrl(g.icon) || safeUrl(g.cover)}
            alt={g.name}
            className="h-full w-full rounded-[26%] border-4 border-white object-cover shadow-[0_8px_0_0_rgb(10_27_85/0.3)] transition hover:scale-110"
          />
        </Link>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ ribbons

function Ribbons({ tools }: { tools: string[] }) {
  const words = ["Party games", "Puzzles", "3D art", ...tools, "Game jams", "Made in Nepal"];
  const Row = ({ dark }: { dark?: boolean }) => (
    <div className="animate-marquee flex w-max items-center gap-8 pr-8" style={dark ? { animationDirection: "reverse" } : undefined}>
      {[...words, ...words].map((w, i) => (
        <span key={i} className="font-display flex items-center gap-8 text-xl font-bold tracking-wide whitespace-nowrap uppercase sm:text-2xl">
          {w}
          <StarIcon weight="fill" size={18} className={dark ? "text-sun" : "text-jam"} aria-hidden />
        </span>
      ))}
    </div>
  );
  return (
    <div className="relative z-10 overflow-hidden py-10" aria-hidden>
      <div className="absolute inset-x-[-5%] top-1/2 -translate-y-1/2 rotate-[2.5deg] bg-jam py-3 text-white shadow-[0_6px_0_0_var(--color-jam-deep)]">
        <Row dark />
      </div>
      <div className="relative -rotate-[2deg] bg-sun py-3 text-sun-ink shadow-[0_6px_0_0_var(--color-sun-deep)] [margin-inline:-5%]">
        <Row />
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ featured carousel

function iconFor(g: Game): ReactNode {
  if (g.tags.includes("party")) return <UsersThreeIcon weight="fill" size={20} aria-hidden />;
  const p = platformsOf(g)[0];
  return p ? <BrandIcon name={p} size={18} /> : <GameControllerIcon weight="fill" size={20} aria-hidden />;
}

function SectionHead({ eyebrow, title, children, light }: { eyebrow: string; title: string; children?: ReactNode; light?: boolean }) {
  return (
    <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-6">
      <div>
        <p className={`font-display text-sm font-semibold tracking-[0.25em] uppercase ${light ? "text-royal-500" : "text-sky"}`}>{eyebrow}</p>
        <h2 className={`mt-2 text-4xl font-bold sm:text-5xl ${light ? "text-ink" : ""}`}>{title}</h2>
      </div>
      {children}
    </div>
  );
}

function FeaturedGames({ catalog }: { catalog: Catalog | null }) {
  const scroller = useRef<HTMLDivElement>(null);
  const all = catalog?.games ?? [];
  const featured = all.filter((g) => g.featured);
  const games = (featured.length >= 3 ? featured : [...featured, ...all.filter((g) => !g.featured)]).slice(0, 8);

  const scroll = (dir: number) => scroller.current?.scrollBy({ left: dir * 300, behavior: "smooth" });

  // Swapping skeletons for real cards can make the browser re-snap mid-row; start at the first card.
  useEffect(() => {
    const id = requestAnimationFrame(() => scroller.current?.scrollTo({ left: 0 }));
    return () => cancelAnimationFrame(id);
  }, [games.length]);

  return (
    <section className="relative pt-14 pb-28" aria-labelledby="featured-title">
      <Star3D className="animate-float top-10 left-[4%] hidden h-12 w-12 xl:block" rotate={-14} />
      <Star3D className="animate-float top-20 left-[7%] hidden h-8 w-8 xl:block" color="#163aa0" rotate={10} />
      <SectionHead eyebrow="Featured" title="Fresh out of the jar" />
      <span id="featured-title" className="sr-only">Featured games</span>

      <div
        ref={scroller}
        className="no-scrollbar mx-auto mt-8 flex max-w-[1400px] snap-x snap-mandatory items-stretch gap-5 overflow-x-auto scroll-px-6 px-6 pt-6 pb-10 xl:scroll-px-[calc((100vw-72rem)/2+1.5rem)] xl:px-[calc((100vw-72rem)/2+1.5rem)]"
      >
        {catalog
          ? games.map((g, i) => (i === 0 ? <HeroTile key={g.id} game={g} /> : <NumberTile key={g.id} game={g} index={i} />))
          : Array.from({ length: 4 }, (_, i) => <div key={i} className="h-[460px] w-[260px] shrink-0 animate-pulse rounded-[28px] bg-royal-700/60" />)}
        <Link
          to="/games"
          className="group grid w-[220px] shrink-0 snap-start place-items-center rounded-[28px] border-4 border-dashed border-white/25 p-6 text-center transition hover:border-sun hover:bg-white/5"
        >
          <span>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-sun text-sun-ink shadow-[0_5px_0_0_var(--color-sun-deep)] transition group-hover:scale-110">
              <ArrowRightIcon weight="bold" size={26} />
            </span>
            <span className="font-display mt-4 block text-2xl font-bold">See all games</span>
            <span className="mt-1 block text-sm text-white/60">{all.length} and counting</span>
          </span>
        </Link>
      </div>
        <div className="-mt-4 flex justify-center gap-3">
        <button type="button" onClick={() => scroll(-1)} aria-label="Scroll left" className="grid h-12 w-12 place-items-center rounded-full ring-2 ring-white/40 transition hover:bg-white hover:text-royal-700">
          <CaretLeftIcon weight="bold" size={20} />
        </button>
        <button type="button" onClick={() => scroll(1)} aria-label="Scroll right" className="grid h-12 w-12 place-items-center rounded-full ring-2 ring-white/40 transition hover:bg-white hover:text-royal-700">
          <CaretRightIcon weight="bold" size={20} />
        </button>
      </div>
    </section>
  );
}

function HeroTile({ game }: { game: Game }) {
  const cover = safeUrl(game.cover) || safeUrl(game.icon);
  return (
    <Link
      to={`/games/${game.id}`}
      className="group card-pop relative flex w-[300px] shrink-0 snap-start flex-col overflow-hidden transition duration-300 hover:-translate-y-2 sm:-my-5 sm:w-[320px]"
      style={{ background: `linear-gradient(170deg, color-mix(in oklab, ${game.accent}, white 10%), color-mix(in oklab, ${game.accent}, #0a1b55 35%))` }}
    >
      <div className="relative h-[230px] overflow-hidden">
        {cover && <img src={cover} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />}
        <div
          className="absolute inset-0"
          style={{ background: `linear-gradient(to bottom, transparent 55%, color-mix(in oklab, ${game.accent}, white 6%))` }}
        />
        <span className="font-display absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold tracking-wider text-ink uppercase">
          ★ Top pick
        </span>
      </div>
      <div className="bg-halftone relative flex flex-1 flex-col p-6">
        <span className="font-display text-lg font-semibold text-sun">01</span>
        <span className="mt-1 block h-1 w-6 rounded bg-sun" />
        <h3 className="mt-4 text-4xl leading-none font-bold">{game.name}</h3>
        <p className="mt-3 line-clamp-2 text-white/80">{game.tagline}</p>
        <span className="btn mt-auto self-start !gap-0 !p-0 pt-6">
          <span className="px-5 py-3">PLAY</span>
          <span className="grid h-full place-items-center border-l-2 border-sun-deep/40 px-3">
            <CaretRightIcon weight="bold" size={16} />
          </span>
        </span>
      </div>
    </Link>
  );
}

function NumberTile({ game, index }: { game: Game; index: number }) {
  const img = safeUrl(game.icon) || safeUrl(game.cover);
  const label = [game.genre, game.tags.includes("party") ? "Party" : platformsOf(game).includes("android") ? "Android" : "Web"]
    .filter((v, i, a) => v && a.indexOf(v) === i)
    .join(" · ");
  return (
    <Link
      to={`/games/${game.id}`}
      className="group flex w-[260px] shrink-0 snap-start flex-col rounded-[28px] bg-royal-700/70 p-6 ring-1 ring-white/10 transition duration-300 hover:-translate-y-2 hover:bg-royal-700"
    >
      <div className="flex items-start justify-between">
        <span className="font-display text-3xl font-semibold text-sun">{String(index + 1).padStart(2, "0")}</span>
        <span className="grid h-11 w-11 place-items-center rounded-full bg-royal-800 text-sun ring-1 ring-white/10">{iconFor(game)}</span>
      </div>
      <span className="mt-2 block h-1 w-6 rounded bg-white/20" />
      <h3 className="mt-6 text-2xl leading-tight font-bold">{game.name}</h3>
      <p className="mt-1 text-xs font-bold tracking-[0.16em] text-sky uppercase">{label}</p>
      <div className="relative mt-5 aspect-square overflow-hidden rounded-2xl" style={{ background: game.accent }}>
        {img && <img src={img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-110 group-hover:rotate-2" />}
      </div>
      <p className="mt-5 line-clamp-3 text-sm leading-relaxed text-white/70">{game.tagline}</p>
    </Link>
  );
}

// ------------------------------------------------------------------ flavours

function Flavours({ catalog }: { catalog: Catalog | null }) {
  const games = catalog?.games ?? [];
  const count = (f: Parameters<typeof matchesFilter>[1]) => games.filter((g) => matchesFilter(g, f)).length;
  const cards = [
    { to: "/games?filter=party", title: "Party games", blurb: "Browser party games for game night with your crew.", Icon: UsersThreeIcon, color: "#a855f7", n: count("party"), unit: "games" },
    { to: "/games?filter=mobile", title: "Pocket puzzles", blurb: "Brain-teasers, board games and idle sims on Google Play.", Icon: DeviceMobileIcon, color: "#0ea5e9", n: count("mobile"), unit: "apps" },
    { to: "/games?filter=browser", title: "Browser bites", blurb: "No install needed. Click a link and start playing.", Icon: BrowserIcon, color: "#5b9e25", n: count("browser"), unit: "games" },
    { to: "/art", title: "3D art", blurb: "Characters, product renders and Blender experiments.", Icon: CubeIcon, color: "#ff7a3d", n: catalog?.artworks.length ?? 0, unit: "works" },
  ];

  return (
    <section className="relative bg-mist pt-16 pb-28 text-ink">
      <Wave fill="#f2f5ff" className="absolute -top-[49px] left-0 md:-top-[89px]" />
      <div className="bg-halftone-royal absolute inset-0" style={{ maskImage: "linear-gradient(to bottom, black, transparent 60%)" }} />
      <SectionHead eyebrow="Something for everyone" title="Pick your flavour" light />
      <div className="relative mx-auto mt-16 grid max-w-6xl gap-x-6 gap-y-14 px-6 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ to, title, blurb, Icon, color, n, unit }) => (
          <Link
            key={title}
            to={to}
            className="group relative rounded-[28px] bg-white p-6 pt-16 shadow-[0_8px_0_0_var(--color-royal-100),0_24px_40px_-24px_rgb(10_27_85/0.4)] transition duration-300 hover:-translate-y-2"
          >
            <span
              className="absolute -top-9 right-6 grid h-24 w-24 rotate-6 place-items-center rounded-[28px] text-white transition duration-300 group-hover:rotate-[-6deg] group-hover:scale-110"
              style={{
                background: `linear-gradient(145deg, color-mix(in oklab, ${color}, white 30%), ${color} 60%)`,
                boxShadow: `0 8px 0 0 color-mix(in oklab, ${color}, #0a1b55 35%), 0 20px 24px -10px rgb(10 27 85 / 0.45), inset 0 3px 0 rgb(255 255 255 / 0.35)`,
              }}
            >
              <Icon weight="duotone" size={50} aria-hidden />
            </span>
            <span className="inline-block rounded-full bg-royal-50 px-3 py-1 text-xs font-bold tracking-wide text-royal-600 uppercase">
              {n} {unit}
            </span>
            <h3 className="mt-3 text-2xl font-bold">{title}</h3>
            <p className="mt-2 text-ink/65">{blurb}</p>
            <span className="mt-6 grid h-10 w-10 place-items-center rounded-full bg-tangerine text-white shadow-[0_4px_0_0_#c2410c] transition group-hover:translate-x-1">
              <ArrowRightIcon weight="bold" size={18} aria-hidden />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ numbers

type Stat = { value: string; label: string; Icon: typeof StarIcon; color: string; size: string; lift?: boolean };

function Numbers({ catalog }: { catalog: Catalog | null }) {
  if (!catalog) return null;
  const { games, artworks } = catalog;
  const platforms = new Set(games.flatMap(platformsOf));
  const installs = games.reduce((n, g) => n + parseDownloads(g.downloads), 0);
  const stats: Stat[] = [
    { value: String(games.length), label: "Games made", Icon: GameControllerIcon, color: "#ffc83d", size: "h-44 w-44 sm:h-56 sm:w-56" },
    { value: String(games.filter((g) => g.tags.includes("party")).length), label: "Party games", Icon: UsersThreeIcon, color: "#ff8fc7", size: "h-44 w-44 sm:h-52 sm:w-52", lift: true },
    ...(installs
      ? [{ value: `${compactNumber(installs)}+`, label: "Play Store installs", Icon: DownloadSimpleIcon, color: "#8bd450", size: "h-48 w-48 sm:h-64 sm:w-64" }]
      : []),
    { value: String(platforms.size), label: "Platforms", Icon: DeviceMobileIcon, color: "#5ecbf5", size: "h-44 w-44 sm:h-52 sm:w-52", lift: true },
    { value: String(artworks.length), label: "3D works", Icon: CubeIcon, color: "#ff7a3d", size: "h-44 w-44 sm:h-52 sm:w-52" },
  ];

  return (
    <section className="relative overflow-hidden pt-16 pb-24" aria-labelledby="numbers-title">
      <Wave fill="#2557e0" className="absolute top-0 left-0 -translate-y-px rotate-180" />
      <div className="mx-auto max-w-6xl px-6 pt-10">
        <h2 id="numbers-title" className="text-4xl font-bold sm:text-5xl">
          The jar, in numbers
        </h2>
      </div>
      <div className="relative mx-auto mt-12 flex max-w-6xl flex-wrap items-center justify-center gap-x-2 gap-y-6 px-6 sm:gap-x-6">
        <span className="absolute top-10 left-[12%] h-10 w-10 rotate-45 rounded-lg bg-royal-800/70" aria-hidden />
        <span className="absolute right-[10%] bottom-4 h-14 w-14 rotate-45 rounded-xl bg-royal-800/70" aria-hidden />
        <span className="absolute top-0 right-[30%] h-24 w-24 rotate-45 rounded-2xl ring-2 ring-royal-400/40" aria-hidden />
        {stats.map((s) => (
          <div key={s.label} className={`relative ${s.size} ${s.lift ? "sm:-translate-y-10" : "sm:translate-y-6"} transition hover:scale-105`}>
            <div
              className="absolute inset-[14.6%] rotate-45 rounded-[22%] ring-[10px] ring-royal-400/35"
              style={{ background: `linear-gradient(135deg, var(--color-royal-500) 80%, ${s.color} 80%)`, boxShadow: "0 20px 30px -14px rgb(10 27 85 / 0.6)" }}
            />
            <div className="relative grid h-full -translate-y-1 place-items-center content-center gap-1 text-center">
              <s.Icon weight="duotone" size={26} style={{ color: s.color }} aria-hidden />
              <span className="font-display text-4xl leading-none font-bold sm:text-5xl">{s.value}</span>
              <span className="max-w-[6.5rem] text-[10px] leading-tight font-bold tracking-wider uppercase sm:text-[11px]">{s.label}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ 3D teaser

function ArtTeaser({ catalog }: { catalog: Catalog | null }) {
  const art: Artwork[] = (catalog?.artworks ?? []).filter((a) => a.featured).slice(0, 3);
  const youtube = catalog ? socialFor(catalog.site, "youtube") : undefined;
  const tools = [...new Set([...(catalog?.site.tools ?? []), ...(catalog?.artworks ?? []).flatMap((a) => a.tools)])].slice(0, 6);
  const tilts = ["-rotate-6 translate-x-2", "rotate-3 -translate-y-6", "-rotate-2 translate-y-2"];

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-grape-deep via-grape to-royal-600 py-24">
      <div className="bg-halftone absolute inset-0 opacity-60" />
      <Cube3D size={90} className="animate-float absolute top-12 right-[6%] hidden md:block" />
      <Orb className="animate-float-slow bottom-10 left-[4%] h-14 w-14" color="#ff8fc7" />
      <Plus3D className="animate-float top-16 left-[46%] hidden h-8 w-8 sm:block" color="#ffc83d" rotate={20} />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-2">
        <div>
          <Eyebrow>
            <CubeIcon weight="fill" className="text-sun" aria-hidden /> Also a 3D designer
          </Eyebrow>
          <h2 className="mt-5 text-5xl leading-[0.95] font-bold sm:text-6xl">
            Games by day.
            <br />
            <span className="text-sun">Blender</span> by night.
          </h2>
          <p className="mt-5 max-w-lg text-lg text-white/80">
            Every chunky shape and squishy character starts in Blender. Peek into the 3D studio: characters, product animations,
            motion graphics and Geometry Nodes experiments.
          </p>
          {!!tools.length && (
            <ul className="mt-6 flex flex-wrap gap-2">
              {tools.map((t) => (
                <li key={t} className="font-display inline-flex items-center gap-2 rounded-full bg-white/12 px-4 py-2 text-sm font-semibold ring-1 ring-white/20">
                  <BrandIcon name={t} size={16} /> {t}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/art" className="btn btn-lg">
              <CubeIcon weight="fill" size={22} aria-hidden /> Step into the 3D studio
            </Link>
            {youtube && safeUrl(youtube.url) && (
              <a href={youtube.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-lg">
                <BrandIcon name="youtube" size={20} /> Watch on YouTube
              </a>
            )}
          </div>
        </div>

        <div className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-4 pt-6 sm:max-w-lg">
          {art.map((a, i) => (
            <Link
              key={a.id}
              to="/art"
              className={`group relative overflow-hidden rounded-[24px] border-[6px] border-white bg-white shadow-[0_10px_0_0_rgb(10_27_85/0.25),0_30px_40px_-20px_rgb(10_27_85/0.7)] transition duration-300 hover:z-10 hover:rotate-0 hover:scale-105 ${tilts[i]} ${i === 0 ? "col-span-2" : ""}`}
            >
              <img
                src={a.kind === "youtube" ? youtubeThumb(a.youtubeId) : safeUrl(a.image)}
                alt={a.title}
                loading="lazy"
                className={`w-full object-cover ${i === 0 ? "aspect-[16/8]" : "aspect-square scale-[1.34]"}`}
              />
              {a.kind === "youtube" && (
                <span className="absolute right-3 bottom-3 grid h-10 w-10 place-items-center rounded-full bg-sun text-sun-ink shadow-[0_4px_0_0_var(--color-sun-deep)]">
                  <PlayIcon weight="fill" size={16} aria-hidden />
                </span>
              )}
              <span className="font-display absolute top-3 left-3 rounded-full bg-ink/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur">{a.title}</span>
            </Link>
          ))}
          <Mascot className="animate-wiggle absolute -bottom-10 -left-10 h-28 w-auto -rotate-12 drop-shadow-xl" />
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ in development

function InTheOven({ catalog }: { catalog: Catalog | null }) {
  if (!catalog) {
    return (
      <section className="mx-auto grid max-w-6xl gap-6 px-6 py-24 sm:grid-cols-2 lg:grid-cols-3">
        <GameCardSkeleton />
        <GameCardSkeleton />
        <GameCardSkeleton />
      </section>
    );
  }
  const cooking = catalog.games.filter((g) => g.status !== "released");
  if (!cooking.length) return <div className="h-24" />;
  return (
    <section className="relative pt-24 pb-36">
      <SectionHead eyebrow="Work in progress" title="Still in the oven">
        <p className="max-w-sm text-white/70">Half-baked, fully fun. Try early builds and tell me what you think.</p>
      </SectionHead>
      <div className="mx-auto mt-10 grid max-w-6xl gap-6 px-6 sm:grid-cols-2 lg:grid-cols-3">
        {cooking.map((g) => (
          <GameCard key={g.id} game={g} />
        ))}
      </div>
    </section>
  );
}
