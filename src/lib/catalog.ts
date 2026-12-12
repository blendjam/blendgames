// Catalog types + helpers shared by the public site and the admin panel.
// The server (server/lib/schema.mjs) is the source of truth for the shape;
// normalizeCatalog() here only defends against missing fields.

export type Platform = "web" | "android" | "ios" | "itch" | "poki" | "steam" | "windows" | "other";
export type PlayMode = "none" | "redirect" | "iframe";
export type GameStatus = "released" | "beta" | "in-development" | "coming-soon";
export type SocialPlatform =
  | "playstore"
  | "itch"
  | "artstation"
  | "instagram"
  | "youtube"
  | "poki"
  | "x"
  | "email"
  | "website"
  | "other";

export type GameLink = { platform: Platform; url: string; label: string };
export type GameSource = { kind: "playstore" | "itch" | "url" | "youtube"; ref: string };

export type Game = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  genre: string;
  tags: string[];
  cover: string;
  icon: string;
  screenshots: string[];
  trailer: string;
  play: { mode: PlayMode; url: string };
  links: GameLink[];
  status: GameStatus;
  featured: boolean;
  hidden: boolean;
  accent: string;
  engine: string;
  players: string;
  rating: number | null;
  downloads: string;
  sources?: GameSource[];
  createdAt: string;
  updatedAt: string;
};

export type Artwork = {
  id: string;
  title: string;
  kind: "youtube" | "image";
  youtubeId: string;
  image: string;
  link: string;
  description: string;
  tools: string[];
  featured: boolean;
  hidden: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Social = { platform: SocialPlatform; url: string; label: string; handle: string };

export type SiteSettings = {
  studioName: string;
  ownerName: string;
  headline: string;
  intro: string;
  about: string;
  email: string;
  commissionsOpen: boolean;
  youtubeChannelId: string;
  tools: string[];
  socials: Social[];
  /** Game ids floating around the mascot on the home hero (max 4). */
  heroGames: string[];
  /** Artwork ids for the Art hero: first = showreel, rest = frames (max 3). */
  heroArt: string[];
};

/** One button on the link-in-bio page. url is http(s) or mailto:. */
export type LinkItem = { id: string; title: string; url: string; subtitle: string; featured: boolean; hidden: boolean };

/** links.blendjam.net: the page behind the link in the social media bios. */
export type LinkPage = { title: string; bio: string; showSocials: boolean; links: LinkItem[] };

export type ChannelSocial = { id: string; url: string };
export type ChannelProduct = { id: string; title: string; url: string; image: string; price: string; hidden: boolean };

/** links.blendjam.net/<slug>: a channel's link page (e.g. infographinx), rendered by the API as plain HTML. */
export type ChannelPage = {
  slug: string;
  name: string;
  bio: string;
  avatar: string;
  accent: string;
  socials: ChannelSocial[];
  linksTitle: string;
  links: LinkItem[];
  productsTitle: string;
  products: ChannelProduct[];
  disclosure: string;
  hidden: boolean;
  updatedAt: string;
};

export type Catalog = {
  version: number;
  updatedAt: string;
  site: SiteSettings;
  games: Game[];
  artworks: Artwork[];
  linkPage: LinkPage;
  /** Only in the admin's copy: the public catalog leaves them out. */
  channelPages?: ChannelPage[];
};

export const API_BASE: string = import.meta.env.VITE_API_BASE ?? "";

// ------------------------------------------------------------------ safety

/** Only http(s) or root-relative URLs ever reach an href/src. */
export function safeUrl(url: string | undefined | null): string | undefined {
  if (!url) return undefined;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  return /^https?:\/\//i.test(url) ? url : undefined;
}

// ------------------------------------------------------------------ normalise

const DEFAULT_SITE: SiteSettings = {
  studioName: "blendjam",
  ownerName: "",
  headline: "Tiny studio. Mighty games.",
  intro: "",
  about: "",
  email: "",
  commissionsOpen: false,
  youtubeChannelId: "",
  tools: [],
  socials: [],
  heroGames: [],
  heroArt: [],
};

const asArray = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const asString = (v: unknown) => (typeof v === "string" ? v : "");

type LegacyGame = { id?: string; name?: string; description?: string; thumbnail?: string; launchMode?: string; url?: string };

function normalizeGame(raw: Partial<Game> & LegacyGame): Game | null {
  if (!raw || typeof raw !== "object" || !raw.id || !raw.name) return null;
  const legacy = "launchMode" in raw;
  const play =
    raw.play && typeof raw.play === "object"
      ? raw.play
      : legacy && raw.url
        ? { mode: (raw.launchMode === "iframe" ? "iframe" : "redirect") as PlayMode, url: raw.url }
        : { mode: "none" as PlayMode, url: "" };
  return {
    id: raw.id,
    name: raw.name,
    tagline: asString(raw.tagline) || asString(raw.description),
    description: asString(raw.description),
    genre: asString(raw.genre),
    tags: asArray<string>(raw.tags),
    cover: asString(raw.cover) || asString(raw.thumbnail),
    icon: asString(raw.icon),
    screenshots: asArray<string>(raw.screenshots),
    trailer: asString(raw.trailer),
    play,
    links: asArray<GameLink>(raw.links).length
      ? asArray<GameLink>(raw.links)
      : legacy && raw.url
        ? [{ platform: "web", url: raw.url, label: "" }]
        : [],
    status: raw.status ?? "released",
    featured: !!raw.featured,
    hidden: !!raw.hidden,
    accent: asString(raw.accent) || "#ff7a3d",
    engine: asString(raw.engine),
    players: asString(raw.players),
    rating: typeof raw.rating === "number" ? raw.rating : null,
    downloads: asString(raw.downloads),
    sources: asArray<GameSource>(raw.sources),
    createdAt: asString(raw.createdAt),
    updatedAt: asString(raw.updatedAt),
  };
}

export function normalizeCatalog(raw: unknown): Catalog {
  const c = (Array.isArray(raw) ? { games: raw } : raw && typeof raw === "object" ? raw : {}) as Partial<Catalog>;
  return {
    version: c.version ?? 1,
    updatedAt: asString(c.updatedAt),
    site: { ...DEFAULT_SITE, ...(c.site ?? {}) },
    games: asArray<Game>(c.games)
      .map((g) => normalizeGame(g))
      .filter((g): g is Game => !!g && !g.hidden),
    artworks: asArray<Artwork>(c.artworks).filter((a) => a && a.id && a.title && !a.hidden),
    linkPage: normalizeLinkPage(c.linkPage),
  };
}

function normalizeLinkPage(raw: Partial<LinkPage> | undefined): LinkPage {
  const p = raw && typeof raw === "object" ? raw : {};
  return {
    title: asString(p.title) || "blendjam",
    bio: asString(p.bio),
    showSocials: p.showSocials !== false,
    links: asArray<LinkItem>(p.links).filter((l) => l && l.id && l.title && l.url && !l.hidden),
  };
}

async function fetchJson(url: string, timeoutMs: number) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`${url} → ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

/** Live API first, then the static snapshot that ships with the build. */
export async function loadCatalog(): Promise<Catalog> {
  try {
    return normalizeCatalog(await fetchJson(`${API_BASE}/api/catalog`, 6000));
  } catch (err) {
    console.info("Catalog API unavailable, using the static snapshot.", err);
    return normalizeCatalog(await fetchJson("/catalog.json", 8000));
  }
}

// ------------------------------------------------------------------ helpers

export const PLATFORM_LABEL: Record<Platform, string> = {
  web: "Browser",
  android: "Google Play",
  ios: "App Store",
  itch: "itch.io",
  poki: "Poki",
  steam: "Steam",
  windows: "Windows",
  other: "Link",
};

export const STATUS_LABEL: Record<GameStatus, string> = {
  released: "Out now",
  beta: "Beta",
  "in-development": "Cooking",
  "coming-soon": "Coming soon",
};

export type GameFilter = "all" | "party" | "mobile" | "browser" | "poki" | "cooking";

export const FILTERS: { key: GameFilter; label: string }[] = [
  { key: "all", label: "Everything" },
  { key: "party", label: "Party" },
  { key: "mobile", label: "Mobile" },
  { key: "browser", label: "Browser" },
  { key: "poki", label: "Poki" },
  { key: "cooking", label: "In the oven" },
];

const has = (g: Game, p: Platform) => g.links.some((l) => l.platform === p);

export function matchesFilter(g: Game, f: GameFilter): boolean {
  switch (f) {
    case "party":
      return g.tags.includes("party");
    case "mobile":
      return has(g, "android") || has(g, "ios");
    case "browser":
      return g.play.mode !== "none" || has(g, "web") || has(g, "poki") || g.tags.includes("web");
    case "poki":
      return has(g, "poki");
    case "cooking":
      return g.status !== "released";
    default:
      return true;
  }
}

export function platformsOf(g: Game): Platform[] {
  const set = new Set<Platform>(g.links.map((l) => l.platform));
  if (g.play.mode === "iframe") set.add("web");
  return [...set];
}

export type PrimaryAction = {
  label: string;
  href: string;
  internal: boolean;
  kind: "play" | "store" | "link";
  /** Which store/site the button goes to, for its logo. */
  platform?: Platform;
};

export function primaryAction(g: Game): PrimaryAction | null {
  if (g.play.mode === "iframe" && g.play.url) return { label: "Play now", href: `/play/${g.id}`, internal: true, kind: "play" };
  // Mobile games point at Google Play first, even when there's also an itch.io build.
  const android = g.links.find((l) => l.platform === "android" && safeUrl(l.url));
  if (android) return { label: "Play on Android", href: android.url, internal: false, kind: "store", platform: "android" };
  if (g.play.mode === "redirect" && safeUrl(g.play.url)) {
    const host = g.play.url.includes("itch.io") ? " on itch.io" : g.play.url.includes("poki.com") ? " on Poki" : "";
    return { label: `Play${host}`, href: g.play.url, internal: false, kind: "play" };
  }
  const ios = g.links.find((l) => l.platform === "ios");
  if (ios) return { label: "Get it on iPhone", href: ios.url, internal: false, kind: "store", platform: "ios" };
  const first = g.links[0];
  return first ? { label: `Open on ${PLATFORM_LABEL[first.platform]}`, href: first.url, internal: false, kind: "link", platform: first.platform } : null;
}

/** "100+", "1.5K+", "10M+" → lower bound number. */
export function parseDownloads(s: string): number {
  const m = s.replace(/,/g, "").match(/^([\d.]+)\s*([KMB])?/i);
  if (!m) return 0;
  const mult = { K: 1e3, M: 1e6, B: 1e9 }[(m[2] || "").toUpperCase() as "K" | "M" | "B"] ?? 1;
  return Math.round(parseFloat(m[1]) * mult);
}

export function compactNumber(n: number): string {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function youtubeThumb(id: string, quality: "hqdefault" | "mqdefault" | "maxresdefault" = "hqdefault") {
  return `https://i.ytimg.com/vi/${id}/${quality}.jpg`;
}

export function socialFor(site: SiteSettings, platform: SocialPlatform): Social | undefined {
  return site.socials.find((s) => s.platform === platform);
}

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}
