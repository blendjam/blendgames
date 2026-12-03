import { ArrowUpRightIcon, GameControllerIcon } from "@phosphor-icons/react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { cn, PLATFORM_LABEL, primaryAction, safeUrl, type Game } from "@/lib/catalog";
import { ActionIcon, BRAND_COLOR, BrandIcon } from "@/components/ui/BrandIcon";

const CTA: Record<string, [string, string]> = {
  android: ["Get it on", "Google Play"],
  ios: ["Download on the", "App Store"],
  itch: ["Available on", "itch.io"],
  poki: ["Play it on", "Poki"],
  steam: ["Get it on", "Steam"],
  web: ["Play in your", "Browser"],
  windows: ["Download for", "Windows"],
  other: ["Open", "Link"],
};

/** Big play button + a store badge for every link on the game. */
export function StoreButtons({ game, className }: { game: Game; className?: string }) {
  const action = primaryAction(game);
  // Don't repeat the main button's destination as a separate badge.
  const norm = (u: string) => u.replace(/\/+$/, "").toLowerCase();
  const links = game.links.filter((l) => !(action && !action.internal && norm(l.url) === norm(action.href)));
  const showMain = action && (action.kind === "play" || action.platform === "android");

  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      {showMain &&
        (action.internal ? (
          <Link to={action.href} className="btn btn-lg">
            <GameControllerIcon weight="fill" size={22} aria-hidden /> {action.label}
          </Link>
        ) : (
          <a href={action.href} target="_blank" rel="noopener noreferrer" className="btn btn-lg">
            <ActionIcon action={action} size={22} /> {action.label}
          </a>
        ))}

      {links.map((l) => {
        const href = safeUrl(l.url);
        if (!href) return null;
        const [small, big] = CTA[l.platform] ?? CTA.other;
        return (
          <a
            key={l.platform + l.url}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-3 rounded-2xl bg-ink px-4 py-2.5 text-white shadow-[0_5px_0_0_rgb(0_0_0/0.35)] transition hover:-translate-y-0.5 active:translate-y-1 active:shadow-none"
            style={{ "--c": BRAND_COLOR[l.platform] } as CSSProperties}
          >
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-white text-[var(--c)]">
              <BrandIcon name={l.platform} size={18} />
            </span>
            <span className="text-left leading-tight">
              <span className="block text-[10px] font-semibold tracking-wider text-white/60 uppercase">{small}</span>
              <span className="font-display block text-[17px] font-semibold">{l.label || big || PLATFORM_LABEL[l.platform]}</span>
            </span>
            <ArrowUpRightIcon size={14} weight="bold" className="text-white/40 transition group-hover:text-white" aria-hidden />
          </a>
        );
      })}
    </div>
  );
}
