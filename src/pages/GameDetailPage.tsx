import {
  ArrowLeftIcon,
  CheckIcon,
  CodeIcon,
  DownloadSimpleIcon,
  GameControllerIcon,
  ShareNetworkIcon,
  StarIcon,
  TagIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { PLATFORM_LABEL, platformsOf, safeUrl, STATUS_LABEL, type Game } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { usePageTitle } from "@/lib/hooks";
import { GameCard, StatusBadge } from "@/components/games/GameCard";
import { StoreButtons } from "@/components/games/StoreButtons";
import { Modal } from "@/components/media/Lightbox";
import { YouTubeLite } from "@/components/media/YouTubeLite";
import { BRAND_COLOR, BrandIcon } from "@/components/ui/BrandIcon";
import { Orb, Star3D, Wave } from "@/components/ui/Decor";
import NotFoundPage from "./NotFoundPage";

export default function GameDetailPage() {
  const { gameId } = useParams();
  const { catalog, status } = useCatalog();
  const game = catalog?.games.find((g) => g.id === gameId);
  usePageTitle(game?.name ?? (status === "loading" ? "Loading…" : "Game not found"));

  if (status === "loading") {
    return (
      <div className="mx-auto max-w-6xl px-6 pt-40 pb-32" aria-busy>
        <div className="h-16 w-2/3 animate-pulse rounded-2xl bg-white/15" />
        <div className="mt-6 h-6 w-1/2 animate-pulse rounded-xl bg-white/10" />
        <div className="mt-10 aspect-video max-w-xl animate-pulse rounded-[28px] bg-white/10" />
      </div>
    );
  }
  if (!game) return <NotFoundPage message="We couldn't find that game. Maybe it rolled under the couch?" />;

  return <GameDetail game={game} others={catalog!.games.filter((g) => g.id !== game.id)} />;
}

function GameDetail({ game, others }: { game: Game; others: Game[] }) {
  const [shot, setShot] = useState<number | null>(null);
  const icon = safeUrl(game.icon);
  const cover = safeUrl(game.cover) || safeUrl(game.screenshots[0]);
  const shots = game.screenshots.map(safeUrl).filter(Boolean) as string[];
  const more = [...others.filter((g) => g.tags.some((t) => game.tags.includes(t))), ...others].filter(
    (g, i, arr) => arr.findIndex((x) => x.id === g.id) === i,
  ).slice(0, 3);

  const chips: { icon: ReactNode; text: string }[] = [
    game.genre && { icon: <TagIcon weight="fill" aria-hidden />, text: game.genre },
    game.players && { icon: <UsersThreeIcon weight="fill" aria-hidden />, text: game.players },
    game.engine && { icon: <BrandIcon name={game.engine} size={15} />, text: `Made with ${game.engine}` },
    game.downloads && { icon: <DownloadSimpleIcon weight="bold" aria-hidden />, text: `${game.downloads} downloads` },
    game.rating && { icon: <StarIcon weight="fill" aria-hidden />, text: `${game.rating.toFixed(1)} rating` },
  ].filter(Boolean) as { icon: ReactNode; text: string }[];

  return (
    <>
      <section
        className="relative overflow-hidden pt-28 pb-28 md:pt-36"
        style={{
          background: `linear-gradient(160deg, color-mix(in oklab, ${game.accent}, white 4%), color-mix(in oklab, ${game.accent}, #0a1b55 50%))`,
        }}
      >
        <div className="bg-halftone absolute inset-0" />
        <Orb className="animate-float top-32 right-[44%] hidden h-12 w-12 lg:block" />
        <Star3D className="animate-float bottom-28 left-[46%] h-10 w-10" rotate={-10} />

        <div className="relative mx-auto max-w-6xl px-6">
          <Link to="/games" className="font-display inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 font-semibold ring-1 ring-white/25 hover:bg-white/25">
            <ArrowLeftIcon weight="bold" aria-hidden /> All games
          </Link>

          <div className="mt-8 grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
            <div className="animate-pop-in">
              <div className="flex items-center gap-4">
                {icon && (
                  <img src={icon} alt="" className="h-24 w-24 -rotate-6 rounded-[28px] border-4 border-white object-cover shadow-[0_8px_0_0_rgb(10_27_85/0.3)]" />
                )}
                <StatusBadge game={game} />
              </div>
              <h1 className="mt-6 text-[clamp(2.8rem,7vw,5.2rem)] leading-[0.95] font-bold drop-shadow-[0_4px_0_rgb(10_27_85/0.25)]">{game.name}</h1>
              {game.tagline && <p className="mt-4 max-w-xl text-xl text-white/85">{game.tagline}</p>}
              {!!chips.length && (
                <ul className="mt-6 flex flex-wrap gap-2">
                  {chips.map((c) => (
                    <li key={c.text} className="inline-flex items-center gap-2 rounded-full bg-ink/25 px-3 py-1.5 text-sm font-semibold ring-1 ring-white/20">
                      {c.icon} {c.text}
                    </li>
                  ))}
                </ul>
              )}
              <StoreButtons game={game} className="mt-8" />
            </div>

            {cover && (
              <div className="relative">
                <div className="absolute -inset-3 rotate-3 rounded-[36px] bg-white/15" />
                <img
                  src={cover}
                  alt={`${game.name} cover art`}
                  className="card-pop relative aspect-[16/9] w-full -rotate-2 border-[6px] border-white object-cover"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="relative bg-mist pb-28 text-ink">
        <Wave fill="#f2f5ff" className="absolute -top-[49px] left-0 md:-top-[89px]" />
        <div className="mx-auto grid max-w-6xl gap-10 px-6 pt-10 lg:grid-cols-[1fr_320px]">
          <div className="min-w-0 space-y-12">
            {game.trailer && (
              <section aria-labelledby="trailer">
                <h2 id="trailer" className="text-3xl font-bold">Watch the trailer</h2>
                <YouTubeLite id={game.trailer} title={`${game.name} trailer`} className="card-pop mt-5" />
              </section>
            )}

            {!!shots.length && (
              <section aria-labelledby="shots">
                <h2 id="shots" className="text-3xl font-bold">Screenshots</h2>
                <div className="no-scrollbar -mx-6 mt-5 flex snap-x gap-4 overflow-x-auto px-6 pb-4">
                  {shots.map((src, i) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setShot(i)}
                      className="shrink-0 snap-start overflow-hidden rounded-2xl bg-white shadow-[0_6px_0_0_var(--color-royal-100)] transition hover:-translate-y-1"
                      aria-label={`Open screenshot ${i + 1}`}
                    >
                      <img src={src} alt="" loading="lazy" className="h-64 w-auto object-cover sm:h-80" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {game.description && (
              <section aria-labelledby="about-game" className="rounded-[28px] bg-white p-6 shadow-[0_8px_0_0_var(--color-royal-100)] sm:p-10">
                <h2 id="about-game" className="text-3xl font-bold">About {game.name}</h2>
                <RichText text={game.description} />
              </section>
            )}
          </div>

          <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
            <QuickFacts game={game} />
          </aside>
        </div>
      </div>

      {!!more.length && (
        <section className="relative pt-4 pb-36">
          <Wave fill="#f2f5ff" className="absolute top-0 left-0 -translate-y-px rotate-180" />
          <div className="mx-auto max-w-6xl px-6 pt-24">
            <h2 className="text-4xl font-bold">More from the jar</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {more.map((g) => (
                <GameCard key={g.id} game={g} />
              ))}
            </div>
          </div>
        </section>
      )}

      {shot !== null && (
        <Modal
          label={`${game.name} screenshot ${shot + 1} of ${shots.length}`}
          onClose={() => setShot(null)}
          onPrev={shots.length > 1 ? () => setShot((s) => ((s ?? 0) - 1 + shots.length) % shots.length) : undefined}
          onNext={shots.length > 1 ? () => setShot((s) => ((s ?? 0) + 1) % shots.length) : undefined}
        >
          <img src={shots[shot]} alt={`${game.name} screenshot ${shot + 1}`} className="mx-auto max-h-[85vh] w-auto rounded-2xl" />
        </Modal>
      )}
    </>
  );
}

/** Store descriptions use ALL-CAPS headings and "•" bullets; make them look nice. */
function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="mt-5 space-y-4 text-[17px] leading-relaxed text-ink/80">
      {blocks.map((block, i) => {
        const lines = block.split("\n").filter(Boolean);
        return (
          <div key={i} className="space-y-2">
            {lines.map((line, j) => {
              if (/^[•\-*]\s+/.test(line)) {
                return (
                  <p key={j} className="flex gap-3">
                    <span className="mt-2.5 h-2 w-2 shrink-0 rotate-45 rounded-sm bg-sun" aria-hidden />
                    <span>{line.replace(/^[•\-*]\s+/, "")}</span>
                  </p>
                );
              }
              if (line.length < 60 && line === line.toUpperCase() && /[A-Z]/.test(line)) {
                return (
                  <h3 key={j} className="pt-3 text-lg font-bold tracking-wide text-royal-600">
                    {line}
                  </h3>
                );
              }
              return <p key={j}>{line}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

function QuickFacts({ game }: { game: Game }) {
  const [copied, setCopied] = useState(false);
  const platforms = platformsOf(game);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: game.name, text: game.tagline, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* user cancelled */
    }
  };

  const rows: [string, ReactNode][] = [
    ["Status", STATUS_LABEL[game.status]],
    game.genre ? ["Genre", game.genre] : null,
    game.players ? ["Players", game.players] : null,
    game.engine ? ["Made with", game.engine] : null,
    game.downloads ? ["Downloads", game.downloads] : null,
  ].filter(Boolean) as [string, ReactNode][];

  return (
    <div className="rounded-[28px] bg-white p-6 shadow-[0_8px_0_0_var(--color-royal-100)]">
      <h2 className="font-display flex items-center gap-2 text-xl font-bold">
        <GameControllerIcon weight="duotone" className="text-royal-500" size={24} aria-hidden /> Quick facts
      </h2>
      {!!platforms.length && (
        <div className="mt-5">
          <p className="text-xs font-bold tracking-wider text-royal-400 uppercase">Play it on</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {platforms.map((p) => (
              <li
                key={p}
                className="inline-flex items-center gap-1.5 rounded-full bg-royal-50 px-3 py-1 text-sm font-semibold text-[var(--c)]"
                style={{ "--c": BRAND_COLOR[p] } as CSSProperties}
              >
                <BrandIcon name={p} size={14} />
                <span className="text-ink">{PLATFORM_LABEL[p]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <dl className="mt-5 divide-y divide-royal-50">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2.5">
            <dt className="text-ink/60">{k}</dt>
            <dd className="font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <button type="button" onClick={share} className="btn btn-royal btn-sm mt-5 w-full">
        {copied ? <CheckIcon weight="bold" aria-hidden /> : <ShareNetworkIcon weight="bold" aria-hidden />}
        {copied ? "Link copied!" : "Share with a friend"}
      </button>
      {game.tags.includes("web") && (
        <p className="mt-4 flex items-center gap-2 text-sm text-ink/60">
          <CodeIcon aria-hidden /> No install needed, it runs in your browser.
        </p>
      )}
    </div>
  );
}
