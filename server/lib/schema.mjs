// Canonical catalog shape + sanitisers. Everything that is written to disk or
// sent to the browser goes through normalizeCatalog(), so the frontend can
// trust the shape and every URL in it.

import crypto from "node:crypto";

export const PLATFORMS = ["web", "android", "ios", "itch", "poki", "steam", "windows", "other"];
export const PLAY_MODES = ["none", "redirect", "iframe"];
export const STATUSES = ["released", "beta", "in-development", "coming-soon"];
export const ART_KINDS = ["youtube", "image"];
export const SOURCE_KINDS = ["playstore", "itch", "url", "youtube"];
export const SOCIALS = ["playstore", "itch", "artstation", "instagram", "youtube", "poki", "x", "email", "website", "other"];

const ACCENTS = ["#ff7a3d", "#a855f7", "#14b8a6", "#ef4444", "#f59e0b", "#3b82f6", "#ec4899", "#22c55e"];

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

export function str(v, max = 200) {
  if (typeof v === "number") v = String(v);
  if (typeof v !== "string") return "";
  // strip control chars except newlines/tabs
  return v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max);
}

export function bool(v, fallback = false) {
  return typeof v === "boolean" ? v : fallback;
}

export function oneOf(v, list, fallback) {
  return list.includes(v) ? v : fallback;
}

/** http(s) absolute URL, or a root-relative path ("/uploads/x.png"). Anything else → "". */
export function cleanUrl(v) {
  const s = str(v, 2000);
  if (!s) return "";
  if (s.startsWith("/") && !s.startsWith("//") && !s.includes("\\")) return s;
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    return u.toString();
  } catch {
    return "";
  }
}

export function slugify(v) {
  return str(v, 200)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function hexColor(v, fallback) {
  const s = str(v, 7);
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : fallback;
}

export function accentFor(id) {
  let h = 0;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return ACCENTS[h % ACCENTS.length];
}

/** Accepts a YouTube id, watch URL, youtu.be URL or shorts URL. */
export function youtubeId(v) {
  const s = str(v, 300);
  if (!s) return "";
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return youtubeId(u.pathname.slice(1).split("/")[0]);
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const q = u.searchParams.get("v");
      if (q) return youtubeId(q);
      const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/);
      if (m) return m[1];
    }
  } catch {
    /* not a URL */
  }
  return "";
}

function strList(v, maxItems, maxLen) {
  if (typeof v === "string") v = v.split(",");
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const item of v) {
    const s = str(item, maxLen);
    if (s && !out.some((o) => o.toLowerCase() === s.toLowerCase())) out.push(s);
    if (out.length >= maxItems) break;
  }
  return out;
}

function urlList(v, maxItems) {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const item of v) {
    const u = cleanUrl(item);
    if (u && !out.includes(u)) out.push(u);
    if (out.length >= maxItems) break;
  }
  return out;
}

function isoDate(v, fallback) {
  const s = str(v, 40);
  return s && !Number.isNaN(Date.parse(s)) ? new Date(s).toISOString() : fallback;
}

export function normalizeLinks(v) {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const l of v) {
    if (!isObj(l)) continue;
    const url = cleanUrl(l.url);
    if (!url) continue;
    out.push({ platform: oneOf(l.platform, PLATFORMS, "other"), url, label: str(l.label, 40) });
    if (out.length >= 8) break;
  }
  return out;
}

function normalizeSources(v) {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const s of v) {
    if (!isObj(s)) continue;
    const kind = oneOf(s.kind, SOURCE_KINDS, null);
    const ref = str(s.ref, 500);
    if (!kind || !ref) continue;
    if (!out.some((o) => o.kind === kind && o.ref === ref)) out.push({ kind, ref });
  }
  return out.slice(0, 4);
}

/** Old games.json entries: { id, name, description, thumbnail, launchMode, url } */
function fromLegacyGame(g) {
  if (!("launchMode" in g) && !("thumbnail" in g)) return g;
  const mode = g.launchMode === "iframe" ? "iframe" : "redirect";
  return {
    id: g.id,
    name: g.name,
    tagline: g.description,
    description: g.description,
    cover: g.thumbnail,
    play: { mode, url: g.url },
    links: g.url ? [{ platform: "web", url: g.url }] : [],
    tags: ["party"],
  };
}

export function normalizeGame(input, now = new Date().toISOString()) {
  if (!isObj(input)) return null;
  const g = fromLegacyGame(input);
  const name = str(g.name, 80);
  const id = slugify(g.id || name);
  if (!id || !name) return null;

  const playIn = isObj(g.play) ? g.play : {};
  let playMode = oneOf(playIn.mode, PLAY_MODES, "none");
  const playUrl = cleanUrl(playIn.url);
  if (!playUrl) playMode = "none";

  const rating = Number(g.rating);
  return {
    id,
    name,
    tagline: str(g.tagline, 160),
    description: str(g.description, 6000),
    genre: str(g.genre, 40),
    tags: strList(g.tags, 12, 24).map((t) => t.toLowerCase()),
    cover: cleanUrl(g.cover),
    icon: cleanUrl(g.icon),
    screenshots: urlList(g.screenshots, 16),
    trailer: youtubeId(g.trailer),
    play: { mode: playMode, url: playMode === "none" ? "" : playUrl },
    links: normalizeLinks(g.links),
    status: oneOf(g.status, STATUSES, "released"),
    featured: bool(g.featured),
    hidden: bool(g.hidden),
    accent: hexColor(g.accent, accentFor(id)),
    engine: str(g.engine, 30),
    players: str(g.players, 30),
    rating: Number.isFinite(rating) && rating > 0 && rating <= 5 ? Math.round(rating * 10) / 10 : null,
    downloads: str(g.downloads, 20),
    sources: normalizeSources(g.sources),
    createdAt: isoDate(g.createdAt, now),
    updatedAt: isoDate(g.updatedAt, now),
  };
}

export function normalizeArtwork(a, now = new Date().toISOString()) {
  if (!isObj(a)) return null;
  const title = str(a.title, 100);
  const kind = oneOf(a.kind, ART_KINDS, "image");
  const yt = youtubeId(a.youtubeId);
  const image = cleanUrl(a.image) || (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : "");
  if (!title) return null;
  if (kind === "youtube" && !yt) return null;
  if (kind === "image" && !image) return null;
  const id = slugify(a.id || `${title}-${yt}`) || slugify(title);
  return {
    id,
    title,
    kind,
    youtubeId: kind === "youtube" ? yt : "",
    image,
    link: cleanUrl(a.link) || (yt ? `https://www.youtube.com/watch?v=${yt}` : ""),
    description: str(a.description, 600),
    tools: strList(a.tools, 8, 24),
    featured: bool(a.featured),
    hidden: bool(a.hidden),
    createdAt: isoDate(a.createdAt, now),
    updatedAt: isoDate(a.updatedAt, now),
  };
}

export function normalizeSite(s) {
  const site = isObj(s) ? s : {};
  const socials = [];
  if (Array.isArray(site.socials)) {
    for (const x of site.socials) {
      if (!isObj(x)) continue;
      const platform = oneOf(x.platform, SOCIALS, "other");
      let url = str(x.url, 500);
      if (platform === "email") {
        url = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(url.replace(/^mailto:/, "")) ? url.replace(/^mailto:/, "") : "";
      } else {
        url = cleanUrl(url);
      }
      if (url) socials.push({ platform, url, label: str(x.label, 40), handle: str(x.handle, 60) });
      if (socials.length >= 12) break;
    }
  }
  const channel = str(site.youtubeChannelId, 40);
  return {
    studioName: str(site.studioName, 40) || "blendjam",
    ownerName: str(site.ownerName, 60),
    headline: str(site.headline, 120),
    intro: str(site.intro, 400),
    about: str(site.about, 4000),
    email: /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(str(site.email, 120)) ? str(site.email, 120) : "",
    commissionsOpen: bool(site.commissionsOpen, true),
    youtubeChannelId: /^UC[A-Za-z0-9_-]{22}$/.test(channel) ? channel : "",
    tools: strList(site.tools, 16, 24),
    heroGames: strList(site.heroGames, 4, 80),
    heroArt: strList(site.heroArt, 3, 80),
    socials,
  };
}

// ---------------------------------------------------------------- link page (links.blendjam.net)

const EMAIL = /^[^\s@<>"/]+@[^\s@<>"/]+\.[^\s@<>"/]+$/;

/** A link-page address: an email becomes mailto:, a bare "gumroad.com/x" gets https://. Anything else → "". */
export function linkUrl(v) {
  let s = str(v, 2000);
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

/** What links.blendjam.net shows until the admin saves its own. */
const DEFAULT_LINK_PAGE = {
  title: "blendjam",
  bio: "Tiny studio. Mighty games.",
  showSocials: true,
  links: [
    { id: "momo", title: "Buy me a momo", url: "https://buymemomo.com/blendjam", subtitle: "", featured: true, hidden: false },
    { id: "gumroad", title: "Gumroad shop", url: "https://blendjam.gumroad.com/", subtitle: "", featured: false, hidden: false },
    { id: "creem", title: "Creem store", url: "https://www.creem.io/stores/blendjam", subtitle: "", featured: false, hidden: false },
  ],
};

/** Keeps a list item's id if it's usable and unused, otherwise makes one. */
function itemId(v, ids) {
  let id = typeof v === "string" && /^[a-z0-9-]{1,40}$/.test(v) && !ids.has(v) ? v : "";
  while (!id || ids.has(id)) id = crypto.randomBytes(4).toString("hex");
  ids.add(id);
  return id;
}

/** Link-page buttons: { id, title, url, subtitle, featured, hidden }. No title or no usable link → dropped. */
function normalizeLinkItems(list, max) {
  const links = [];
  const ids = new Set();
  for (const l of Array.isArray(list) ? list : []) {
    if (!isObj(l)) continue;
    const title = str(l.title, 80);
    const url = linkUrl(l.url);
    if (!title || !url) continue;
    links.push({ id: itemId(l.id, ids), title, url, subtitle: str(l.subtitle, 120), featured: bool(l.featured), hidden: bool(l.hidden) });
    if (links.length >= max) break;
  }
  return links;
}

export function normalizeLinkPage(v) {
  if (!isObj(v)) return structuredClone(DEFAULT_LINK_PAGE);
  return {
    title: str(v.title, 60) || "blendjam",
    bio: str(v.bio, 300),
    showSocials: bool(v.showSocials, true),
    links: normalizeLinkItems(v.links, 40),
  };
}

// ---------------------------------------------------------------- channel pages (links.blendjam.net/<slug>)

/** Paths links.blendjam.net already uses, or that would be confusing as a page's address. */
const RESERVED_SLUGS = new Set(["admin", "api", "assets", "brand", "uploads", "channels", "catalog", "links", "preview", "new", "index", "static", "www", "favicon", "robots", "sitemap"]);

/** A channel page's address: lowercase letters, digits and dashes, up to 40, not a reserved path. Else "". */
export function channelSlug(v) {
  const s = slugify(v).slice(0, 40).replace(/-+$/, "");
  return s && !RESERVED_SLUGS.has(s) ? s : "";
}

/** What exists before the admin saves any channel page: infographinx. */
const DEFAULT_CHANNEL_PAGES = [
  {
    slug: "infographinx",
    name: "infographinx",
    bio: "Motion-graphics explainers.",
    avatar: "/channels/infographinx.jpg",
    accent: "#3a6df0",
    socials: [],
    linksTitle: "",
    links: [
      { id: "youtube", title: "YouTube", url: "https://www.youtube.com/@infographinx", subtitle: "@infographinx", featured: true, hidden: false },
      { id: "tiktok", title: "TikTok", url: "https://www.tiktok.com/@infographinx", subtitle: "@infographinx", featured: false, hidden: false },
      { id: "instagram", title: "Instagram", url: "https://www.instagram.com/infographinx/", subtitle: "@infographinx", featured: false, hidden: false },
    ],
    productsTitle: "Products",
    products: [],
    disclosure: "",
    hidden: false,
  },
];

export function normalizeChannelPage(p, now = new Date().toISOString()) {
  if (!isObj(p)) return null;
  const name = str(p.name, 60);
  const slug = channelSlug(p.slug || name);
  if (!name || !slug) return null;

  const socials = [];
  const socialIds = new Set();
  for (const s of Array.isArray(p.socials) ? p.socials : []) {
    const url = linkUrl(isObj(s) ? s.url : s);
    if (url && !socials.some((x) => x.url === url)) socials.push({ id: itemId(isObj(s) ? s.id : "", socialIds), url });
    if (socials.length >= 12) break;
  }

  const products = [];
  const productIds = new Set();
  for (const x of Array.isArray(p.products) ? p.products : []) {
    if (!isObj(x)) continue;
    const title = str(x.title, 80);
    const url = linkUrl(x.url);
    if (!title || !url) continue;
    products.push({ id: itemId(x.id, productIds), title, url, image: cleanUrl(x.image), price: str(x.price, 30), hidden: bool(x.hidden) });
    if (products.length >= 60) break;
  }

  return {
    slug,
    name,
    bio: str(p.bio, 300),
    avatar: cleanUrl(p.avatar),
    accent: hexColor(p.accent, "#3a6df0"),
    socials,
    linksTitle: str(p.linksTitle, 60),
    links: normalizeLinkItems(p.links, 40),
    productsTitle: str(p.productsTitle, 60),
    products,
    disclosure: str(p.disclosure, 300),
    hidden: bool(p.hidden),
    updatedAt: isoDate(p.updatedAt, now),
  };
}

export function normalizeChannelPages(v) {
  const now = new Date().toISOString();
  if (!Array.isArray(v)) return DEFAULT_CHANNEL_PAGES.map((p) => normalizeChannelPage(p, now));
  const out = [];
  for (const p of v) {
    const page = normalizeChannelPage(p, now);
    if (page && !out.some((x) => x.slug === page.slug)) out.push(page);
    if (out.length >= 50) break;
  }
  return out;
}

function uniqueById(list) {
  const seen = new Set();
  return list.filter((x) => {
    if (!x || seen.has(x.id)) return false;
    seen.add(x.id);
    return true;
  });
}

export function normalizeCatalog(raw) {
  const now = new Date().toISOString();
  // A bare array is the legacy games.json format.
  const c = Array.isArray(raw) ? { games: raw } : isObj(raw) ? raw : {};
  return {
    version: 1,
    updatedAt: isoDate(c.updatedAt, now),
    site: normalizeSite(c.site),
    games: uniqueById((Array.isArray(c.games) ? c.games : []).map((g) => normalizeGame(g, now))),
    artworks: uniqueById((Array.isArray(c.artworks) ? c.artworks : []).map((a) => normalizeArtwork(a, now))),
    linkPage: normalizeLinkPage(c.linkPage),
    // Rendered on the server (channel-page.mjs), so they're not part of the public catalog below.
    channelPages: normalizeChannelPages(c.channelPages),
  };
}

/** What the public site gets: hidden items removed, internal bookkeeping dropped. */
export function publicCatalog(c) {
  return {
    version: c.version,
    updatedAt: c.updatedAt,
    site: c.site,
    games: c.games.filter((g) => !g.hidden).map(({ sources: _s, ...g }) => g),
    artworks: c.artworks.filter((a) => !a.hidden),
    linkPage: { ...c.linkPage, links: c.linkPage.links.filter((l) => !l.hidden) },
  };
}

// How much we trust each source for store facts (description, screenshots…).
const SOURCE_RANK = { playstore: 3, itch: 2, url: 1, youtube: 0 };
const rankOf = (sources = []) => Math.max(0, ...sources.map((s) => SOURCE_RANK[s.kind] ?? 0));

/**
 * Merge freshly imported data into a curated game. Store-derived facts
 * (description, screenshots, rating…) are refreshed when the draft comes from
 * an equally or more trusted source (a Play Store sync refreshes, an itch.io
 * page merged into a Play Store game only fills gaps; a hand-made game only
 * gets its gaps filled). Things the admin
 * curates (id, name, tagline, cover, featured, hidden, status, accent) are kept.
 */
export function mergeGame(existing, draft) {
  const out = { ...existing };
  // A hand-made game (no sources yet) is curated: imports only fill its gaps.
  const authoritative = !!existing.sources?.length && rankOf(draft.sources) >= rankOf(existing.sources);
  for (const k of ["description", "icon", "genre", "engine", "downloads", "trailer"]) {
    if (draft[k] && (authoritative || !existing[k])) out[k] = draft[k];
  }
  if (draft.screenshots?.length && (authoritative || !existing.screenshots?.length)) out.screenshots = draft.screenshots;
  if (draft.rating && (authoritative || !existing.rating)) out.rating = draft.rating;
  for (const k of ["tagline", "cover", "players"]) {
    if (!existing[k] && draft[k]) out[k] = draft[k];
  }
  out.tags = [...new Set([...(existing.tags || []), ...(draft.tags || [])])].slice(0, 12);
  const links = [...(existing.links || [])];
  for (const l of draft.links || []) {
    if (!links.some((x) => x.platform === l.platform)) links.push(l);
  }
  out.links = links.slice(0, 8);
  if ((!existing.play || existing.play.mode === "none") && draft.play?.mode && draft.play.mode !== "none") {
    out.play = draft.play;
  }
  const sources = [...(existing.sources || [])];
  for (const s of draft.sources || []) {
    if (!sources.some((x) => x.kind === s.kind && x.ref === s.ref)) sources.push(s);
  }
  out.sources = sources;
  out.updatedAt = new Date().toISOString();
  return out;
}
