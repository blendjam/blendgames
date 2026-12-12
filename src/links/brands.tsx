// Which brand a link-page URL belongs to (from its address), and its icon.
// Kept out of BrandIcon so the main site doesn't ship these extra logos.
import { GameControllerIcon, StorefrontIcon } from "@phosphor-icons/react";
import { LINK_ICON_PATHS } from "./icon-paths";
import { BRAND_COLOR, BrandIcon } from "@/components/ui/BrandIcon";

/** Brand colours, tuned to read on a white card. */
const COLOR: Record<string, string> = {
  ...BRAND_COLOR,
  momo: "#ff7a3d",
  gumroad: "#e04fc0",
  creem: "#8b5cf6",
  blendjam: "#2557e0",
  buymeacoffee: "#d99a00",
  kofi: "#ff5e5b",
  patreon: "#f96854",
  tiktok: "#111111",
  discord: "#5865f2",
  github: "#181717",
  facebook: "#0866ff",
  threads: "#111111",
  bluesky: "#1185fe",
  reddit: "#ff4500",
  spotify: "#1db954",
  twitch: "#9146ff",
  behance: "#1769ff",
  dribbble: "#ea4c89",
  substack: "#ff6719",
  whatsapp: "#1fa855",
  telegram: "#229ed9",
  paypal: "#003087",
  etsy: "#f16521",
};

const HOSTS: [RegExp, string][] = [
  [/(^|\.)buymemomo\.com$/, "momo"],
  [/(^|\.)gumroad\.com$/, "gumroad"],
  [/(^|\.)creem\.io$/, "creem"],
  [/(^|\.)blendjam\.net$/, "blendjam"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)itch\.io$/, "itch"],
  [/^play\.google\.com$/, "playstore"],
  [/^apps\.apple\.com$/, "ios"],
  [/(^|\.)artstation\.com$/, "artstation"],
  [/(^|\.)(x|twitter)\.com$/, "x"],
  [/(^|\.)poki\.com$/, "poki"],
  [/(^|\.)(steampowered|steamcommunity)\.com$/, "steam"],
  [/(^|\.)buymeacoffee\.com$/, "buymeacoffee"],
  [/(^|\.)ko-fi\.com$/, "kofi"],
  [/(^|\.)patreon\.com$/, "patreon"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)(discord\.gg|discord\.com)$/, "discord"],
  [/(^|\.)github\.com$/, "github"],
  [/(^|\.)(facebook\.com|fb\.com)$/, "facebook"],
  [/(^|\.)threads\.(net|com)$/, "threads"],
  [/(^|\.)bsky\.app$/, "bluesky"],
  [/(^|\.)reddit\.com$/, "reddit"],
  [/(^|\.)spotify\.com$/, "spotify"],
  [/(^|\.)twitch\.tv$/, "twitch"],
  [/(^|\.)behance\.net$/, "behance"],
  [/(^|\.)dribbble\.com$/, "dribbble"],
  [/(^|\.)substack\.com$/, "substack"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "whatsapp"],
  [/(^|\.)(t\.me|telegram\.me)$/, "telegram"],
  [/(^|\.)(paypal\.com|paypal\.me)$/, "paypal"],
  [/(^|\.)etsy\.com$/, "etsy"],
];

const EMAIL = /^[^\s@<>"/]+@[^\s@<>"/]+\.[^\s@<>"/]+$/;

/** Same rules as the server's linkUrl(): an email becomes mailto:, a bare domain gets https://. Invalid → "". */
export function normalizeLinkUrl(v: string): string {
  let s = v.trim();
  if (!s) return "";
  const email = s.replace(/^mailto:/i, "");
  if (EMAIL.test(email)) return `mailto:${email}`;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = `https://${s.replace(/^\/+/, "")}`;
  try {
    const u = new URL(s);
    if ((u.protocol !== "https:" && u.protocol !== "http:") || !u.hostname.includes(".")) return "";
    return u.toString();
  } catch {
    return "";
  }
}

/** Only http(s) and mailto: links ever reach an href. */
export function linkHref(url: string): string | undefined {
  if (/^mailto:/i.test(url)) return EMAIL.test(url.slice(7)) ? url : undefined;
  return /^https?:\/\//i.test(url) ? url : undefined;
}

export function brandOf(url: string): { key: string; color: string } {
  let key = "other";
  if (/^mailto:/i.test(url)) key = "email";
  else {
    try {
      const host = new URL(url).hostname.toLowerCase();
      key = HOSTS.find(([re]) => re.test(host))?.[1] ?? "other";
    } catch {
      /* not a URL yet: generic link */
    }
  }
  return { key, color: COLOR[key] ?? COLOR.other };
}

/** A plate of momo: the mark for buymemomo.com. */
function MomoIcon({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 14.5c0-3.9 3.6-7 8-7s8 3.1 8 7c0 2.6-3.6 4.5-8 4.5s-8-1.9-8-4.5Z" fill="currentColor" fillOpacity={0.2} />
      <path d="M10.2 7.8 12 4.5l1.8 3.3" />
      <path d="M8.4 9.3c.9.9 1.5 2 1.7 3.2M15.6 9.3c-.9.9-1.5 2-1.7 3.2M12 7.6v4.6" />
    </svg>
  );
}

export function LinkBrandIcon({ name, size = 22 }: { name: string; size?: number }) {
  const path = LINK_ICON_PATHS[name];
  if (path) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
        <path d={path} />
      </svg>
    );
  }
  if (name === "momo") return <MomoIcon size={size} />;
  if (name === "creem") return <StorefrontIcon weight="fill" size={size} aria-hidden />;
  if (name === "blendjam") return <GameControllerIcon weight="fill" size={size} aria-hidden />;
  return <BrandIcon name={name} size={size} />;
}
