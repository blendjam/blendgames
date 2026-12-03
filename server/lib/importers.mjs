// Turn store pages into catalog drafts. Drafts are never saved here: the admin
// panel shows them first, and the admin adds or merges them.

import { fetchJson, fetchText, FetchError } from "./safe-fetch.mjs";
import { normalizeArtwork, normalizeGame, slugify, youtubeId } from "./schema.mjs";

// ---------------------------------------------------------------- helpers

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export function htmlToText(html) {
  return decodeEntities(
    String(html)
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|h\d|li|ul|ol)>/gi, "\n")
      .replace(/<li[^>]*>/gi, "• ")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** All <meta> tags keyed by property/name/itemprop, whatever the attribute order. */
export function parseMeta(html) {
  const out = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const key = tag.match(/\b(?:property|name|itemprop)=["']([^"']+)["']/i)?.[1];
    const content = tag.match(/\bcontent=["']([^"']*)["']/i)?.[1];
    if (key && content != null && !(key.toLowerCase() in out)) out[key.toLowerCase()] = decodeEntities(content);
  }
  return out;
}

function parseLdJson(html) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const v = JSON.parse(m[1]);
      out.push(...(Array.isArray(v) ? v : [v]));
    } catch {
      /* ignore */
    }
  }
  return out;
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await fn(items[idx]).then(
        (value) => ({ ok: true, value }),
        (error) => ({ ok: false, error }),
      );
    }
  });
  await Promise.all(workers);
  return results;
}

function shortName(title) {
  // "Piston Puzzle: Push Box Logic" → "Piston Puzzle"
  const head = title.split(/\s*[:|–—]\s+|\s+-\s+/)[0].trim();
  return head.length >= 3 ? head : title;
}

const toRgbHex = (r, g, b) => "#" + [r, g, b].map((n) => Number(n).toString(16).padStart(2, "0")).join("");

function prettyCategory(cat) {
  if (!cat) return "";
  return String(cat)
    .replace(/^GAME_/, "")
    .toLowerCase()
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

// ---------------------------------------------------------------- Google Play

const PKG_RE = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$/;

export function parsePlayInput(input) {
  const s = String(input || "").trim();
  if (PKG_RE.test(s)) return { kind: "app", id: s };
  try {
    const u = new URL(s);
    if (!/(^|\.)play\.google\.com$/.test(u.hostname)) return null;
    const id = u.searchParams.get("id");
    if (!id) return null;
    if (/\/store\/apps\/details/.test(u.pathname) && PKG_RE.test(id)) return { kind: "app", id };
    if (/\/store\/apps\/dev(eloper)?$/.test(u.pathname)) {
      return { kind: "developer", id, path: u.pathname.endsWith("developer") ? "developer" : "dev" };
    }
  } catch {
    /* not a URL */
  }
  return null;
}

const playBase = (url) => url.split("=")[0];

export async function importPlayApp(pkg) {
  const pageUrl = `https://play.google.com/store/apps/details?id=${encodeURIComponent(pkg)}&hl=en&gl=US`;
  const html = await fetchText(pageUrl, { maxBytes: 8_000_000 });
  const meta = parseMeta(html);
  const ld = parseLdJson(html).find((x) => x && x.name && /Application|Game/.test(String(x["@type"]))) || {};

  const fullTitle = String(ld.name || (meta["og:title"] || "").replace(/\s*-\s*Apps on Google Play\s*$/i, "")).trim();
  if (!fullTitle) throw new FetchError("Google Play did not return an app page for that id.", 404);

  const short = ld.description || meta["twitter:description"] || meta.description || "";
  const descHtml = html.match(/data-g-id="description"[^>]*>([\s\S]*?)<\/div>/)?.[1];
  const description = descHtml ? htmlToText(descHtml) : short;

  const iconSrc = ld.image || meta["og:image"] || "";
  const icon = iconSrc ? `${playBase(iconSrc)}=s512` : "";

  const screenshots = [];
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/alt="Screenshot \d+ of \d+"/.test(m[0])) continue;
    const src = m[0].match(/\bsrc="(https:\/\/play-lh\.googleusercontent\.com\/[^"]+)"/)?.[1];
    if (src) {
      const url = `${playBase(src)}=h720`;
      if (!screenshots.includes(url)) screenshots.push(url);
    }
  }

  // Feature graphic (1024×500) and its dominant colour live in the inline data blob.
  const feature = html.match(
    /\[null,2,\[500,1024\],\[null,null,"(https:\/\/play-lh\.googleusercontent\.com\/[^"]+)"\](?:,null,\[(\d+),(\d+),(\d+),255\])?/,
  );
  const cover = feature ? `${playBase(feature[1])}=w1024-h500` : screenshots[0] || icon;
  const accent = feature?.[2] ? toRgbHex(feature[2], feature[3], feature[4]) : undefined;

  // The app's trailer is stored right before one of the occurrences of its own
  // feature graphic. Other trailers on the page sit next to other apps'
  // graphics ("More by this developer"), so they never match here.
  let trailer = "";
  if (feature) {
    const base = playBase(feature[1]);
    for (let at = html.indexOf(base); at !== -1 && !trailer; at = html.indexOf(base, at + base.length)) {
      const before = html.slice(Math.max(0, at - 400), at);
      trailer = [...before.matchAll(/youtube\.com\/watch\?v(?:\\u003d|=)([A-Za-z0-9_-]{11})/g)].pop()?.[1] || "";
    }
  }
  const downloads = html.match(/>([\d.,]+[KMB]?\+)<\/div><div[^>]*>Downloads</)?.[1] || "";
  const rating = Number(ld.aggregateRating?.ratingValue) || null;
  const genre = html.match(/itemprop="genre"[^>]*>(?:<[^>]+>)*([^<]+)/)?.[1] || prettyCategory(ld.applicationCategory);

  return normalizeGame({
    id: slugify(shortName(fullTitle)),
    name: shortName(fullTitle),
    tagline: short,
    description,
    genre: decodeEntities(genre),
    tags: ["mobile", genre.toLowerCase()],
    cover,
    icon,
    screenshots: screenshots.slice(0, 10),
    trailer,
    play: { mode: "none", url: "" },
    links: [{ platform: "android", url: `https://play.google.com/store/apps/details?id=${pkg}` }],
    status: "released",
    accent,
    rating,
    downloads,
    sources: [{ kind: "playstore", ref: pkg }],
  });
}

export async function importPlayDeveloper(devId, path = "dev") {
  const html = await fetchText(
    `https://play.google.com/store/apps/${path}?id=${encodeURIComponent(devId)}&hl=en&gl=US`,
    { maxBytes: 8_000_000 },
  );
  const pkgs = [...new Set([...html.matchAll(/\/store\/apps\/details\?id=([A-Za-z0-9_.]+)/g)].map((m) => m[1]))];
  if (!pkgs.length) throw new FetchError("No apps found on that developer page.", 404);
  return pkgs.slice(0, 40);
}

// ---------------------------------------------------------------- itch.io

export function parseItchInput(input) {
  try {
    const u = new URL(String(input || "").trim());
    const m = u.hostname.match(/^([a-z0-9-]+)\.itch\.io$/i);
    if (!m) return null;
    const slug = u.pathname.split("/").filter(Boolean)[0];
    const base = `https://${m[1].toLowerCase()}.itch.io`;
    return slug ? { kind: "game", url: `${base}/${slug}` } : { kind: "profile", url: base };
  } catch {
    return null;
  }
}

function itchInfo(html, label) {
  const m = html.match(new RegExp(`<td>${label}</td>\\s*<td>([\\s\\S]*?)</td>`, "i"));
  return m ? htmlToText(m[1]) : "";
}

export async function importItchGame(pageUrl) {
  const [data, html] = await Promise.all([
    fetchJson(`${pageUrl}/data.json`).catch(() => ({})),
    fetchText(pageUrl),
  ]);
  const meta = parseMeta(html);
  const title = data.title || (meta["og:title"] || "").trim();
  if (!title) throw new FetchError("That itch.io page has no game title.", 404);

  const descHtml = html.match(/class="formatted_description[^"]*"[^>]*>([\s\S]*?)<\/div>/)?.[1];
  const description = descHtml ? htmlToText(descHtml) : "";
  const shots = [];
  const list = html.match(/class="screenshot_list"[\s\S]*?<\/div>/)?.[0] || "";
  for (const m of list.matchAll(/href="(https:\/\/img\.itch\.zone\/[^"]+)"/g)) if (!shots.includes(m[1])) shots.push(m[1]);

  const html5 = html.match(/(https:\/\/html-classic\.itch\.zone\/html\/[\d-]+\/[^"&]*?index\.html)/)?.[1] || "";
  const statusText = itchInfo(html, "Status").toLowerCase();
  const status = statusText.includes("development")
    ? "in-development"
    : statusText.includes("prototype")
      ? "beta"
      : "released";
  const genre = itchInfo(html, "Genre").split(",")[0].trim();
  const engine = itchInfo(html, "Made with").split(",")[0].trim();
  const tags = (data.tags || []).filter((t) => !/^no-?ai$/i.test(t));

  return {
    draft: normalizeGame({
      id: slugify(title),
      name: title,
      tagline: meta["og:description"] || "",
      description: description || meta["og:description"] || "",
      genre,
      engine,
      tags: html5 ? ["web", ...tags] : tags,
      cover: meta["og:image"] || data.cover_image || "",
      screenshots: shots.slice(0, 10),
      play: html5 ? { mode: "redirect", url: pageUrl } : { mode: "none", url: "" },
      links: [{ platform: "itch", url: pageUrl }],
      status,
      sources: [{ kind: "itch", ref: pageUrl }],
    }),
    notes: html5
      ? `Browser build found (${html5}). Play opens the itch.io page; switch Play to "iframe" with that URL to run it inside your site.`
      : "",
  };
}

export async function listItchProfile(profileUrl) {
  const html = await fetchText(profileUrl);
  const host = new URL(profileUrl).host.replace(/\./g, "\\.");
  const re = new RegExp(`href="(https://${host}/[a-z0-9-]+)"`, "gi");
  const urls = [...new Set([...html.matchAll(re)].map((m) => m[1]))].filter(
    (u) => !/\/(devlog|community|comments|purchase|download|rss)$/.test(u),
  );
  if (!urls.length) throw new FetchError("No games found on that itch.io profile.", 404);
  return urls.slice(0, 40);
}

// ---------------------------------------------------------------- any URL (Poki etc.)

const PLATFORM_HOSTS = [
  [/(^|\.)poki\.com$/, "poki"],
  [/(^|\.)store\.steampowered\.com$/, "steam"],
  [/(^|\.)apps\.apple\.com$/, "ios"],
];

function cleanTitle(t) {
  return t
    .split(/\s+\|\s+/)[0]
    .replace(/\s+[-–—]\s+(Play\b.*|Free\b.*|Online\b.*)$/i, "")
    .replace(/\s+(Play Online|Online for Free)!?$/i, "")
    .trim();
}

export async function importAnyUrl(raw, target = "game") {
  const url = new URL(raw).toString();
  const html = await fetchText(url);
  const meta = parseMeta(html);
  const rawTitle = meta["og:title"] || meta["twitter:title"] || decodeEntities(html.match(/<title>([^<]*)<\/title>/i)?.[1] || "");
  const title = cleanTitle(rawTitle);
  if (!title) throw new FetchError("That page has no title to import.", 404);
  const description = meta["og:description"] || meta.description || meta["twitter:description"] || "";
  const image = meta["og:image"] || meta["twitter:image"] || "";

  if (target === "artwork") {
    if (!image) throw new FetchError("That page has no preview image. Upload the image instead.", 404);
    return { draft: normalizeArtwork({ title, kind: "image", image, link: url, description }) };
  }

  const host = new URL(url).hostname;
  const platform = PLATFORM_HOSTS.find(([re]) => re.test(host))?.[1] || "web";
  return {
    draft: normalizeGame({
      id: slugify(title),
      name: title,
      tagline: description,
      description,
      cover: image,
      tags: platform === "poki" ? ["web", "poki"] : platform === "web" ? ["web"] : [],
      play: platform === "poki" || platform === "web" ? { mode: "redirect", url } : { mode: "none", url: "" },
      links: [{ platform, url }],
      status: "released",
      sources: [{ kind: "url", ref: url }],
    }),
    notes:
      platform === "poki"
        ? "Poki games open on poki.com. Poki usually asks for web exclusivity, so link to it instead of hosting the same build yourself."
        : "",
  };
}

// ---------------------------------------------------------------- YouTube

export async function importYouTubeVideo(input) {
  const id = youtubeId(input);
  if (!id) throw new FetchError("That isn't a YouTube video link.", 400);
  const watch = `https://www.youtube.com/watch?v=${id}`;
  const o = await fetchJson(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`);
  return {
    draft: normalizeArtwork({
      id: slugify(`${o.title || "video"}-${id}`),
      title: o.title || "Untitled video",
      kind: "youtube",
      youtubeId: id,
      image: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      link: watch,
    }),
  };
}

export async function fetchYouTubeFeed(channelId) {
  const xml = await fetchText(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`, {
    accept: "application/atom+xml,application/xml",
  });
  const videos = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const e = m[1];
    const id = e.match(/<yt:videoId>([^<]+)</)?.[1];
    if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) continue;
    videos.push({
      id,
      title: decodeEntities(e.match(/<title>([^<]*)</)?.[1] || ""),
      published: e.match(/<published>([^<]+)</)?.[1] || "",
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      isShort: /\/shorts\//.test(e),
    });
  }
  return videos;
}

// ---------------------------------------------------------------- dispatcher

/**
 * source: "playstore" | "itch" | "url" | "youtube"
 * target: "game" | "artwork"
 * Returns { items: [{ draft, notes }], errors: [string] }
 */
export async function runImport(source, input, target = "game") {
  const items = [];
  const errors = [];
  const collect = (results, labels) =>
    results.forEach((r, i) => {
      if (r.ok) items.push(r.value.draft ? r.value : { draft: r.value, notes: "" });
      else errors.push(`${labels[i]}: ${r.error.message}`);
    });

  if (source === "playstore") {
    const p = parsePlayInput(input);
    if (!p) throw new FetchError("Paste a Google Play app link, a package name (com.example.game) or a developer page link.", 400);
    const pkgs = p.kind === "app" ? [p.id] : await importPlayDeveloper(p.id, p.path);
    collect(await mapLimit(pkgs, 3, importPlayApp), pkgs);
  } else if (source === "itch") {
    const p = parseItchInput(input);
    if (!p) throw new FetchError("Paste an itch.io link like https://you.itch.io/game or https://you.itch.io/.", 400);
    const urls = p.kind === "game" ? [p.url] : await listItchProfile(p.url);
    collect(await mapLimit(urls, 3, importItchGame), urls);
  } else if (source === "youtube") {
    items.push(await importYouTubeVideo(input));
  } else if (source === "url") {
    let url;
    try {
      url = new URL(String(input).trim());
    } catch {
      throw new FetchError("Paste a full link starting with https://", 400);
    }
    if (target === "game" && parsePlayInput(url.toString())) return runImport("playstore", url.toString(), target);
    if (target === "game" && parseItchInput(url.toString())) return runImport("itch", url.toString(), target);
    if (youtubeId(url.toString())) return runImport("youtube", url.toString(), target);
    items.push(await importAnyUrl(url.toString(), target));
  } else {
    throw new FetchError("Unknown import source.", 400);
  }
  if (!items.length && errors.length) throw new FetchError(errors.join(" · "), 502);
  return { items, errors };
}
