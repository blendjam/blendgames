import { ArrowRightIcon, GameControllerIcon, HourglassIcon } from "@phosphor-icons/react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { cn, platformsOf, PLATFORM_LABEL, primaryAction, safeUrl, STATUS_LABEL, type Game } from "@/lib/catalog";
import { ActionIcon, BRAND_COLOR, BrandIcon } from "@/components/ui/BrandIcon";

export function StatusBadge({ game, className }: { game: Game; className?: string }) {
  if (game.status === "released") return null;
  return (
    <span
      className={cn(
        "font-display inline-flex items-center gap-1 rounded-full bg-sun px-3 py-1 text-xs font-bold tracking-wide text-sun-ink uppercase shadow-[0_3px_0_0_var(--color-sun-deep)]",
        className,
      )}
    >
      <HourglassIcon weight="fill" size={13} aria-hidden /> {STATUS_LABEL[game.status]}
    </span>
  );
}

export function PlatformDots({ game, className }: { game: Game; className?: string }) {
  return (
    <div className={cn("flex gap-1.5", className)}>
      {platformsOf(game).map((p) => (
        <span
          key={p}
          title={PLATFORM_LABEL[p]}
          className="grid h-8 w-8 place-items-center rounded-full bg-white text-[var(--c)] shadow-[0_3px_0_0_rgb(10_27_85/0.2)]"
          style={{ "--c": BRAND_COLOR[p] } as CSSProperties}
        >
          <BrandIcon name={p} size={15} />
          <span className="sr-only">{PLATFORM_LABEL[p]}</span>
        </span>
      ))}
    </div>
  );
}

export function GameCover({ game, className, sizes }: { game: Game; className?: string; sizes?: string }) {
  const src = safeUrl(game.cover) || safeUrl(game.icon) || safeUrl(game.screenshots[0]);
  return (
    <div className={cn("relative overflow-hidden", className)} style={{ background: game.accent }}>
      <div className="bg-halftone absolute inset-0" />
      {src ? (
        <img src={src} alt="" loading="lazy" decoding="async" sizes={sizes} className="relative h-full w-full object-cover" />
      ) : (
        <div className="relative grid h-full w-full place-items-center">
          <GameControllerIcon weight="duotone" size={64} className="text-white/80" aria-hidden />
        </div>
      )}
    </div>
  );
}

export function GameCard({ game, className }: { game: Game; className?: string }) {
  const action = primaryAction(game);
  const icon = safeUrl(game.icon);
  const meta = [game.genre, game.players].filter(Boolean).join(" · ");

  return (
    <article
      className={cn(
        "group card-pop relative flex flex-col overflow-hidden bg-white text-ink transition duration-300 hover:-translate-y-1.5 hover:rotate-[-0.6deg]",
        className,
      )}
    >
      <div className="relative">
        <GameCover game={game} className="aspect-[16/9] transition duration-500 group-hover:scale-[1.04]" />
        <div className="absolute top-3 right-3 left-3 flex items-start justify-between">
          <StatusBadge game={game} />
          <PlatformDots game={game} className="ml-auto" />
        </div>
        {icon && (
          <img
            src={icon}
            alt=""
            loading="lazy"
            className="absolute -bottom-7 left-5 h-16 w-16 rounded-2xl border-4 border-white bg-white object-cover shadow-[0_6px_0_0_rgb(10_27_85/0.15)] transition group-hover:-rotate-6"
          />
        )}
      </div>

      <div className={cn("flex flex-1 flex-col p-5", icon && "pt-9")}>
        <h3 className="text-2xl leading-tight font-bold">
          <Link to={`/games/${game.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {game.name}
          </Link>
        </h3>
        {meta && <p className="mt-1 text-xs font-bold tracking-[0.14em] text-royal-500 uppercase">{meta}</p>}
        {game.tagline && <p className="mt-3 line-clamp-2 text-[15px] leading-relaxed text-ink/70">{game.tagline}</p>}

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          {action ? (
            action.internal ? (
              <Link to={action.href} className="btn btn-sm relative z-10">
                <GameControllerIcon weight="fill" size={16} aria-hidden /> {action.label}
              </Link>
            ) : (
              <a href={action.href} target="_blank" rel="noopener noreferrer" className="btn btn-sm relative z-10">
                <ActionIcon action={action} size={15} />
                {action.label}
              </a>
            )
          ) : (
            <span />
          )}
          <span className="font-display inline-flex items-center gap-1 text-sm font-semibold text-royal-600 transition group-hover:gap-2">
            Details <ArrowRightIcon weight="bold" size={14} aria-hidden />
          </span>
        </div>
      </div>
    </article>
  );
}

export function GameCardSkeleton() {
  return (
    <div className="card-pop overflow-hidden bg-white/90" aria-hidden>
      <div className="aspect-[16/9] animate-pulse bg-royal-100" />
      <div className="space-y-3 p-5">
        <div className="h-6 w-2/3 animate-pulse rounded-lg bg-royal-100" />
        <div className="h-3 w-1/3 animate-pulse rounded bg-royal-100" />
        <div className="h-4 w-full animate-pulse rounded bg-royal-50" />
        <div className="h-9 w-28 animate-pulse rounded-xl bg-sun/50" />
      </div>
    </div>
  );
}
