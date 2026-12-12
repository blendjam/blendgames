// blendjam catalog API — zero dependencies, Node >= 20.
//
//   ADMIN_PASSWORD=...  SESSION_SECRET=...  DATA_DIR=/var/www/games/data  node server/index.mjs
//
// Public:  GET /api/catalog, GET /uploads/<file>, GET /api/pages/<slug> (a channel page, as HTML)
// Admin:   everything under /api/admin (Bearer token from POST /api/admin/login)

import crypto from "node:crypto";
import { createReadStream } from "node:fs";
import { stat, writeFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAuth } from "./lib/auth.mjs";
import { renderChannelPage, renderNotFound } from "./lib/channel-page.mjs";
import {
  fetchYouTubeFeed,
  importAnyUrl,
  importItchGame,
  importPlayApp,
  runImport,
} from "./lib/importers.mjs";
import { FetchError } from "./lib/safe-fetch.mjs";
import {
  mergeGame,
  normalizeArtwork,
  normalizeCatalog,
  normalizeChannelPage,
  normalizeGame,
  normalizeLinkPage,
  normalizeSite,
} from "./lib/schema.mjs";
import { createStore } from "./lib/store.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "127.0.0.1";
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(here, "data"));
const CORS_ORIGINS = (process.env.CORS_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
const MAX_UPLOAD = 8 * 1024 * 1024;

if (!process.env.SESSION_SECRET) {
  console.warn("SESSION_SECRET is not set: admin logins will reset whenever the server restarts.");
}
const auth = createAuth({ password: process.env.ADMIN_PASSWORD, secret: process.env.SESSION_SECRET });
const store = await createStore({
  dataDir: DATA_DIR,
  seedFiles: [path.join(here, "seed-catalog.json"), path.join(here, "../public/catalog.json")],
});

// ---------------------------------------------------------------- http helpers

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function send(res, status, data, headers = {}) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    ...headers,
  });
  res.end(JSON.stringify(data));
}

// Channel pages are complete documents with inline CSS and no scripts: the policy allows exactly that.
const PAGE_CSP = "default-src 'none'; img-src 'self' https: data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

function sendHtml(res, status, html, headers = {}) {
  res.writeHead(status, {
    "content-type": "text/html; charset=utf-8",
    "cache-control": status === 200 ? "public, max-age=60" : "no-store",
    "x-content-type-options": "nosniff",
    "content-security-policy": PAGE_CSP,
    "referrer-policy": "strict-origin-when-cross-origin",
    ...headers,
  });
  res.end(html);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(new HttpError(413, "That's too big."));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJson(req, limit = 2_000_000) {
  const buf = await readBody(req, limit);
  try {
    return JSON.parse(buf.toString("utf8") || "{}");
  } catch {
    throw new HttpError(400, "Body must be JSON.");
  }
}

function clientIp(req) {
  const direct = req.socket.remoteAddress || "";
  const behindProxy = direct === "127.0.0.1" || direct === "::1" || direct === "::ffff:127.0.0.1";
  return (behindProxy && (req.headers["x-real-ip"] || String(req.headers["x-forwarded-for"] || "").split(",")[0].trim())) || direct;
}

// ---------------------------------------------------------------- matching helpers

const sameUrl = (a, b) => a.replace(/\/+$/, "").toLowerCase() === b.replace(/\/+$/, "").toLowerCase();

function findGameMatch(games, draft) {
  return (
    games.find((g) => g.sources?.some((s) => draft.sources.some((d) => d.kind === s.kind && d.ref === s.ref))) ||
    games.find((g) => g.links.some((l) => draft.links.some((d) => sameUrl(d.url, l.url)))) ||
    games.find((g) => g.id === draft.id) ||
    null
  );
}

async function reimport(source) {
  if (source.kind === "playstore") return importPlayApp(source.ref);
  if (source.kind === "itch") return (await importItchGame(source.ref)).draft;
  if (source.kind === "url") return (await importAnyUrl(source.ref)).draft;
  throw new HttpError(400, `Can't sync from ${source.kind}.`);
}

// ---------------------------------------------------------------- uploads

const IMAGE_TYPES = {
  "image/png": { ext: "png", magic: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  "image/jpeg": { ext: "jpg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/webp": { ext: "webp", magic: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP" },
  "image/gif": { ext: "gif", magic: (b) => b.subarray(0, 4).toString() === "GIF8" },
  "image/avif": { ext: "avif", magic: (b) => b.subarray(4, 12).toString().startsWith("ftypavi") },
};
const MIME_BY_EXT = { png: "image/png", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif", avif: "image/avif" };

async function serveUpload(res, name) {
  if (!/^[a-f0-9]{24}\.(png|jpg|webp|gif|avif)$/.test(name)) throw new HttpError(404, "Not found.");
  const file = path.join(store.uploadsDir, name);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) throw new HttpError(404, "Not found.");
  res.writeHead(200, {
    "content-type": MIME_BY_EXT[name.split(".").pop()],
    "content-length": info.size,
    "cache-control": "public, max-age=31536000, immutable",
    "x-content-type-options": "nosniff",
    "content-security-policy": "default-src 'none'",
  });
  createReadStream(file).pipe(res);
}

// ---------------------------------------------------------------- youtube cache

let ytCache = { channel: "", at: 0, videos: [] };
async function latestVideos() {
  const channel = store.get().site.youtubeChannelId;
  if (!channel) return [];
  if (ytCache.channel === channel && Date.now() - ytCache.at < 30 * 60 * 1000) return ytCache.videos;
  try {
    ytCache = { channel, at: Date.now(), videos: await fetchYouTubeFeed(channel) };
  } catch (err) {
    console.warn("YouTube feed failed:", err.message);
    ytCache = { ...ytCache, channel, at: Date.now() - 25 * 60 * 1000 }; // retry in ~5 min, keep stale list
  }
  return ytCache.videos;
}

// ---------------------------------------------------------------- routes

const routes = [];
const route = (method, pattern, handler, { admin = false } = {}) => routes.push({ method, pattern, handler, admin });

route("GET", /^\/api\/health$/, () => ({ ok: true }));

route("GET", /^\/api\/catalog$/, (_req, res) => {
  send(res, 200, store.getPublic(), { "cache-control": "public, max-age=30" });
});

route("GET", /^\/uploads\/([^/]+)$/, (_req, res, [name]) => serveUpload(res, name));

// links.blendjam.net/<slug>: nginx sends it here.
route("GET", /^\/api\/pages\/([a-z0-9-]+)$/, (_req, res, [slug]) => {
  const page = store.get().channelPages.find((p) => p.slug === slug && !p.hidden);
  if (page) sendHtml(res, 200, renderChannelPage(page));
  else sendHtml(res, 404, renderNotFound());
});

route("POST", /^\/api\/admin\/login$/, async (req) => {
  const ip = clientIp(req);
  const wait = auth.limited(ip);
  if (wait) throw new HttpError(429, `Too many tries. Wait ${Math.ceil(wait / 60)} min and try again.`);
  const { password } = await readJson(req, 10_000);
  if (!auth.checkPassword(ip, typeof password === "string" ? password : "")) {
    throw new HttpError(401, "That password doesn't open the jar.");
  }
  return auth.issue();
});

route("GET", /^\/api\/admin\/session$/, () => ({ ok: true }), { admin: true });

route("GET", /^\/api\/admin\/catalog$/, () => store.get(), { admin: true });

route(
  "PUT",
  /^\/api\/admin\/catalog$/,
  async (req) => {
    const { catalog } = await readJson(req, 5_000_000);
    const next = normalizeCatalog(catalog);
    if (!next.games.length && !next.artworks.length) throw new HttpError(400, "That backup has no games or artworks.");
    return store.update(() => next);
  },
  { admin: true },
);

route(
  "PUT",
  /^\/api\/admin\/games\/([a-z0-9-]+)$/,
  async (req, _res, [id]) => {
    const { game } = await readJson(req);
    const incoming = normalizeGame(game && typeof game === "object" ? { ...game, id: game.id || id } : game);
    if (!incoming) throw new HttpError(400, "A game needs at least a name.");
    return store.update((c) => {
      const idx = c.games.findIndex((g) => g.id === id);
      const clash = c.games.findIndex((g) => g.id === incoming.id);
      if (clash !== -1 && clash !== idx) throw new HttpError(409, `Another game already uses the id "${incoming.id}".`);
      const now = new Date().toISOString();
      if (idx === -1) c.games.unshift({ ...incoming, createdAt: now, updatedAt: now });
      else c.games[idx] = { ...incoming, createdAt: c.games[idx].createdAt, updatedAt: now };
      return c;
    });
  },
  { admin: true },
);

route(
  "DELETE",
  /^\/api\/admin\/games\/([a-z0-9-]+)$/,
  (_req, _res, [id]) =>
    store.update((c) => {
      if (!c.games.some((g) => g.id === id)) throw new HttpError(404, "No such game.");
      c.games = c.games.filter((g) => g.id !== id);
      return c;
    }),
  { admin: true },
);

route(
  "POST",
  /^\/api\/admin\/games\/([a-z0-9-]+)\/merge$/,
  async (req, _res, [id]) => {
    const draft = normalizeGame((await readJson(req)).draft);
    if (!draft) throw new HttpError(400, "Nothing to merge.");
    return store.update((c) => {
      const idx = c.games.findIndex((g) => g.id === id);
      if (idx === -1) throw new HttpError(404, "No such game.");
      c.games[idx] = mergeGame(c.games[idx], draft);
      return c;
    });
  },
  { admin: true },
);

route(
  "POST",
  /^\/api\/admin\/games\/([a-z0-9-]+)\/sync$/,
  async (_req, _res, [id]) => {
    const game = store.get().games.find((g) => g.id === id);
    if (!game) throw new HttpError(404, "No such game.");
    if (!game.sources.length) throw new HttpError(400, "This game wasn't imported, so there's nothing to sync from.");
    const drafts = [];
    const errors = [];
    for (const s of game.sources) {
      try {
        drafts.push(await reimport(s));
      } catch (err) {
        errors.push(`${s.kind}: ${err.message}`);
      }
    }
    if (!drafts.length) throw new HttpError(502, errors.join(" · "));
    const catalog = await store.update((c) => {
      const idx = c.games.findIndex((g) => g.id === id);
      if (idx !== -1) for (const d of drafts) c.games[idx] = mergeGame(c.games[idx], d);
      return c;
    });
    return { catalog, errors };
  },
  { admin: true },
);

route(
  "PUT",
  /^\/api\/admin\/order$/,
  async (req) => {
    const { collection, ids } = await readJson(req);
    if (collection !== "games" && collection !== "artworks") throw new HttpError(400, "Unknown collection.");
    if (!Array.isArray(ids)) throw new HttpError(400, "ids must be a list.");
    return store.update((c) => {
      const rank = new Map(ids.map((id, i) => [id, i]));
      c[collection].sort((a, b) => (rank.get(a.id) ?? 1e9) - (rank.get(b.id) ?? 1e9));
      return c;
    });
  },
  { admin: true },
);

route(
  "PUT",
  /^\/api\/admin\/artworks\/([a-z0-9-]+)$/,
  async (req, _res, [id]) => {
    const { artwork } = await readJson(req);
    const incoming = normalizeArtwork(artwork && typeof artwork === "object" ? { ...artwork, id: artwork.id || id } : artwork);
    if (!incoming) throw new HttpError(400, "An artwork needs a title and an image or YouTube link.");
    return store.update((c) => {
      const idx = c.artworks.findIndex((a) => a.id === id);
      const clash = c.artworks.findIndex((a) => a.id === incoming.id);
      if (clash !== -1 && clash !== idx) throw new HttpError(409, `Another artwork already uses the id "${incoming.id}".`);
      const now = new Date().toISOString();
      if (idx === -1) c.artworks.unshift({ ...incoming, createdAt: now, updatedAt: now });
      else c.artworks[idx] = { ...incoming, createdAt: c.artworks[idx].createdAt, updatedAt: now };
      return c;
    });
  },
  { admin: true },
);

route(
  "DELETE",
  /^\/api\/admin\/artworks\/([a-z0-9-]+)$/,
  (_req, _res, [id]) =>
    store.update((c) => {
      c.artworks = c.artworks.filter((a) => a.id !== id);
      return c;
    }),
  { admin: true },
);

route(
  "PUT",
  /^\/api\/admin\/site$/,
  async (req) => {
    const site = normalizeSite((await readJson(req)).site);
    ytCache = { channel: "", at: 0, videos: [] };
    return store.update((c) => ({ ...c, site }));
  },
  { admin: true },
);

// The link-in-bio page at links.blendjam.net: its title, bio and links.
route(
  "PUT",
  /^\/api\/admin\/links$/,
  async (req) => {
    const { linkPage } = await readJson(req, 200_000);
    if (!linkPage || typeof linkPage !== "object" || Array.isArray(linkPage)) throw new HttpError(400, "Send the link page.");
    const next = normalizeLinkPage(linkPage);
    return store.update((c) => ({ ...c, linkPage: next }));
  },
  { admin: true },
);

// Channel pages (links.blendjam.net/<slug>). The slug in the path is the page's current address,
// so a save can rename it; a slug nobody has yet creates the page.
route(
  "POST",
  /^\/api\/admin\/channels\/preview$/,
  async (req) => {
    const page = normalizeChannelPage((await readJson(req, 300_000)).page);
    if (!page) throw new HttpError(400, "A page needs a name.");
    return { html: renderChannelPage(page, { preview: true }) };
  },
  { admin: true },
);

route(
  "PUT",
  /^\/api\/admin\/channels\/([a-z0-9-]+)$/,
  async (req, _res, [slug]) => {
    const { page } = await readJson(req, 300_000);
    const incoming = normalizeChannelPage(page);
    if (!incoming) throw new HttpError(400, "A page needs a name and an address (letters, digits and dashes; not a reserved word like admin).");
    return store.update((c) => {
      const idx = c.channelPages.findIndex((p) => p.slug === slug);
      const clash = c.channelPages.findIndex((p) => p.slug === incoming.slug);
      if (clash !== -1 && clash !== idx) throw new HttpError(409, `Another page already uses links.blendjam.net/${incoming.slug}.`);
      const next = { ...incoming, updatedAt: new Date().toISOString() };
      if (idx === -1) c.channelPages.push(next);
      else c.channelPages[idx] = next;
      return c;
    });
  },
  { admin: true },
);

route(
  "DELETE",
  /^\/api\/admin\/channels\/([a-z0-9-]+)$/,
  (_req, _res, [slug]) =>
    store.update((c) => {
      if (!c.channelPages.some((p) => p.slug === slug)) throw new HttpError(404, "No such page.");
      c.channelPages = c.channelPages.filter((p) => p.slug !== slug);
      return c;
    }),
  { admin: true },
);

route(
  "POST",
  /^\/api\/admin\/import$/,
  async (req) => {
    const { source, input, target = "game" } = await readJson(req, 20_000);
    if (typeof input !== "string" || !input.trim()) throw new HttpError(400, "Paste a link first.");
    const { items, errors } = await runImport(source, input.trim(), target === "artwork" ? "artwork" : "game");
    const c = store.get();
    return {
      errors,
      items: items.map(({ draft, notes }) => {
        const isGame = "play" in draft;
        const match = isGame
          ? findGameMatch(c.games, draft)
          : c.artworks.find((a) => (draft.youtubeId && a.youtubeId === draft.youtubeId) || a.id === draft.id);
        return { kind: isGame ? "game" : "artwork", draft, notes: notes || "", matchId: match?.id ?? null };
      }),
    };
  },
  { admin: true },
);

route(
  "POST",
  /^\/api\/admin\/upload$/,
  async (req) => {
    const type = String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
    const spec = IMAGE_TYPES[type];
    if (!spec) throw new HttpError(415, "Upload a PNG, JPG, WebP, GIF or AVIF image.");
    const buf = await readBody(req, MAX_UPLOAD);
    if (!buf.length || !spec.magic(buf)) throw new HttpError(415, "That file isn't the image type it claims to be.");
    const name = `${crypto.createHash("sha256").update(buf).digest("hex").slice(0, 24)}.${spec.ext}`;
    await writeFile(path.join(store.uploadsDir, name), buf);
    return { url: `/uploads/${name}` };
  },
  { admin: true },
);

route("GET", /^\/api\/admin\/youtube$/, async () => ({ videos: await latestVideos() }), { admin: true });

// ---------------------------------------------------------------- server

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://local");
  const origin = req.headers.origin;
  const isPublicGet = req.method === "GET" && url.pathname === "/api/catalog";
  if (origin && isPublicGet && CORS_ORIGINS.includes(origin)) {
    res.setHeader("access-control-allow-origin", origin);
    res.setHeader("vary", "origin");
  }

  try {
    const methodRoutes = routes.filter((r) => r.pattern.test(url.pathname));
    if (!methodRoutes.length) throw new HttpError(404, "Not found.");
    const r = methodRoutes.find((x) => x.method === req.method || (req.method === "HEAD" && x.method === "GET"));
    if (!r) throw new HttpError(405, "Method not allowed.");
    if (r.admin && !auth.verify(req.headers.authorization)) throw new HttpError(401, "Please log in again.");
    const params = url.pathname.match(r.pattern).slice(1).map(decodeURIComponent);
    const result = await r.handler(req, res, params);
    if (!res.headersSent && result !== undefined) send(res, 200, result);
  } catch (err) {
    const status = err instanceof HttpError || err instanceof FetchError ? err.status : 500;
    if (status === 500) console.error(err);
    if (!res.headersSent) send(res, status, { error: status === 500 ? "Something broke on the server." : err.message });
    else res.end();
  }
});

server.listen(PORT, HOST, () => {
  console.log(`blendjam API on http://${HOST}:${PORT} (data: ${DATA_DIR})`);
});

for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => server.close(() => process.exit(0)));
