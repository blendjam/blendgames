import { API_BASE, type Artwork, type Catalog, type ChannelPage, type Game, type LinkPage, type SiteSettings } from "@/lib/catalog";

const TOKEN_KEY = "blendjam.admin.token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t: string | null) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));
export const LOGOUT_EVENT = "blendjam:logout";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  opts: { method?: string; body?: unknown; raw?: Blob; contentType?: string } = {},
): Promise<T> {
  const headers: Record<string, string> = { accept: "application/json" };
  const token = getToken();
  if (token) headers.authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (opts.raw) {
    body = opts.raw;
    headers["content-type"] = opts.contentType || "application/octet-stream";
  } else if (opts.body !== undefined) {
    body = JSON.stringify(opts.body);
    headers["content-type"] = "application/json";
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { method: opts.method ?? "GET", headers, body });
  } catch {
    throw new ApiError(0, "Can't reach the API. Is the server running?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path !== "/api/admin/login") {
      setToken(null);
      window.dispatchEvent(new Event(LOGOUT_EVENT));
    }
    throw new ApiError(res.status, data.error || `Request failed (${res.status}).`);
  }
  return data as T;
}

export type ImportSource = "playstore" | "itch" | "url" | "youtube";
export type ImportItem =
  | { kind: "game"; draft: Game; notes: string; matchId: string | null }
  | { kind: "artwork"; draft: Artwork; notes: string; matchId: string | null };
export type YouTubeVideo = { id: string; title: string; published: string; thumbnail: string; isShort?: boolean };

const enc = encodeURIComponent;

export const api = {
  login: (password: string) => request<{ token: string; expiresAt: string }>("/api/admin/login", { method: "POST", body: { password } }),
  session: () => request<{ ok: true }>("/api/admin/session"),
  catalog: () => request<Catalog>("/api/admin/catalog"),

  saveGame: (originalId: string, game: Game) => request<Catalog>(`/api/admin/games/${enc(originalId)}`, { method: "PUT", body: { game } }),
  deleteGame: (id: string) => request<Catalog>(`/api/admin/games/${enc(id)}`, { method: "DELETE" }),
  mergeGame: (id: string, draft: Game) => request<Catalog>(`/api/admin/games/${enc(id)}/merge`, { method: "POST", body: { draft } }),
  syncGame: (id: string) => request<{ catalog: Catalog; errors: string[] }>(`/api/admin/games/${enc(id)}/sync`, { method: "POST" }),
  reorder: (collection: "games" | "artworks", ids: string[]) => request<Catalog>("/api/admin/order", { method: "PUT", body: { collection, ids } }),

  saveArtwork: (originalId: string, artwork: Artwork) =>
    request<Catalog>(`/api/admin/artworks/${enc(originalId)}`, { method: "PUT", body: { artwork } }),
  deleteArtwork: (id: string) => request<Catalog>(`/api/admin/artworks/${enc(id)}`, { method: "DELETE" }),

  saveSite: (site: SiteSettings) => request<Catalog>("/api/admin/site", { method: "PUT", body: { site } }),
  saveLinks: (linkPage: LinkPage) => request<Catalog>("/api/admin/links", { method: "PUT", body: { linkPage } }),
  /** `slug` is the page's current address (a new one creates it); the page's own slug may rename it. */
  saveChannel: (slug: string, page: ChannelPage) => request<Catalog>(`/api/admin/channels/${enc(slug)}`, { method: "PUT", body: { page } }),
  deleteChannel: (slug: string) => request<Catalog>(`/api/admin/channels/${enc(slug)}`, { method: "DELETE" }),
  previewChannel: (page: ChannelPage) => request<{ html: string }>("/api/admin/channels/preview", { method: "POST", body: { page } }),
  restore: (catalog: unknown) => request<Catalog>("/api/admin/catalog", { method: "PUT", body: { catalog } }),

  import: (source: ImportSource, input: string, target: "game" | "artwork" = "game") =>
    request<{ items: ImportItem[]; errors: string[] }>("/api/admin/import", { method: "POST", body: { source, input, target } }),
  upload: (file: File) => request<{ url: string }>("/api/admin/upload", { method: "POST", raw: file, contentType: file.type }),
  youtube: () => request<{ videos: YouTubeVideo[] }>("/api/admin/youtube"),
};

export function slugify(v: string) {
  return v
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function uniqueId(base: string, taken: string[]) {
  let id = base || "untitled";
  for (let i = 2; taken.includes(id); i++) id = `${base}-${i}`;
  return id;
}

export function blankGame(): Game {
  const now = new Date().toISOString();
  return {
    id: "",
    name: "",
    tagline: "",
    description: "",
    genre: "",
    tags: [],
    cover: "",
    icon: "",
    screenshots: [],
    trailer: "",
    play: { mode: "none", url: "" },
    links: [],
    status: "released",
    featured: false,
    hidden: false,
    accent: "#ff7a3d",
    engine: "",
    players: "",
    rating: null,
    downloads: "",
    sources: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function blankArtwork(): Artwork {
  const now = new Date().toISOString();
  return {
    id: "",
    title: "",
    kind: "youtube",
    youtubeId: "",
    image: "",
    link: "",
    description: "",
    tools: [],
    featured: false,
    hidden: false,
    createdAt: now,
    updatedAt: now,
  };
}
