import { ArrowUpRightIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { cn, safeUrl } from "@/lib/catalog";

export function Mascot({ className, hop = false, alt = "" }: { className?: string; hop?: boolean; alt?: string }) {
  return (
    <img
      src="/brand/mascot.webp"
      alt={alt}
      width={674}
      height={930}
      draggable={false}
      className={cn("select-none", hop && "animate-hop origin-bottom", className)}
    />
  );
}

export function Wordmark({ className, studio = "blendjam" }: { className?: string; studio?: string }) {
  const split = studio.toLowerCase().endsWith("jam") ? [studio.slice(0, -3), studio.slice(-3)] : [studio, ""];
  return (
    <span className={cn("font-display leading-none font-bold tracking-tight", className)}>
      {split[0]}
      <span className="text-sun">{split[1]}</span>
    </span>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "font-display inline-flex items-center gap-2 rounded-full bg-white/12 px-4 py-1.5 text-xs font-semibold tracking-[0.2em] text-sky uppercase ring-1 ring-white/20 backdrop-blur",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** External link styled as a chunky button; refuses unsafe URLs. */
export function ExternalButton({
  href,
  children,
  className,
  style,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const url = safeUrl(href);
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={cn("btn", className)} style={style}>
      {children}
      <ArrowUpRightIcon weight="bold" size={14} aria-hidden className="opacity-70" />
    </a>
  );
}
