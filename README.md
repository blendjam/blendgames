# blendjam: blendjam.net

The blendjam studio site: party games, Android games and 3D art, plus an admin
panel ("Jam Kitchen") for keeping the catalog up to date.

| Path | What's there |
| --- | --- |
| `/` | Hero, featured games, studio numbers, 3D art teaser |
| `/games` | Every game, with filters (party, mobile, browser, Poki…) and search |
| `/games/:id` | Game page: store buttons, trailer, screenshots, facts |
| `/play/:id` | Full-screen player for games hosted as an iframe |
| `/art` | 3D work: showreel, gallery, commissions |
| `/about` | The studio and the toolbox |
| `/admin` | Admin panel (password protected) |

Two more addresses on the same server:

| Address | What's there |
| --- | --- |
| `links.blendjam.net` | The link-in-bio page for Instagram and other bios (`links.html`, its own small bundle with no ads). Edited in the admin under **Link page**. |
| `links.blendjam.net/<name>` | A link page per channel, e.g. `/infographinx`: plain HTML the API renders (`server/lib/channel-page.mjs`), no scripts or web fonts, so it opens fast on slow phones. Edited in the admin under **Channel pages**. |
| `game.blendjam.net/<game>/` | Standalone web builds (Godot exports…), uploaded with `./deploy_game.sh <folder> <game>`. |

The site is a Vite + React app. The catalog (games, artworks, site settings)
comes from a small Node API in `server/` that has no npm dependencies and stores
everything as JSON on disk.

## Run it locally

```sh
npm install --legacy-peer-deps      # see "Known issues" for why the flag is needed
cp server/.env.example server/.env  # then set ADMIN_PASSWORD
npm run dev:api                     # API on http://127.0.0.1:8787
npm run dev                         # site on http://localhost:5173 (proxies /api and /uploads)
```

Open http://localhost:5173/admin and log in with `ADMIN_PASSWORD`. Local data is
written to `server/data/`, which git ignores.

If the API isn't running, the site still works: it falls back to
`public/catalog.json`.

## Admin panel

- **Games**: reorder, feature, hide, edit, delete. "Sync" re-imports a game from
  its stores; "Sync all" does every game.
- **Import**: paste a link and the game is filled in for you.
  - **Google Play**: an app link, a package name, or your developer page (imports
    every app). Brings in the icon, feature graphic, screenshots, description,
    rating, installs and trailer.
  - **itch.io**: a game page or your profile. Detects HTML5 builds, which can then
    be played on this site.
  - **Poki & any link**: reads the page's title, image and description.
  - **YouTube**: a video for the 3D art gallery.

  If the import matches a game you already have, you can merge it in. Google Play
  wins over itch.io, which wins over a plain link, and games you created by hand
  only get their empty fields filled.
- **3D Art**: add YouTube videos (or pick from your latest uploads) and images.
- **Link page**: the title, bio and links of `links.blendjam.net`, with a live
  phone preview. Add, reorder, highlight (yellow) or hide links; the icon comes
  from the address (Gumroad, Ko-fi, YouTube…). Saving publishes it: no deploy.
- **Channel pages**: a link page per channel at `links.blendjam.net/<name>`
  (infographinx is the first). Name, address, bio, logo, colour, social icons,
  links and product cards (affiliate links with a picture and price), plus an
  affiliate note. The phone preview is the real page, rendered by the API. New
  page makes another one; saving publishes it: no deploy. Small logos you want in
  the repo go in `public/channels/`; otherwise upload them in the editor.
- **Site & socials**: headline, intro, toolbox, social links, commissions status.
- **Backup**: download the catalog as JSON, or restore one. Restore also accepts
  the old `games.json` format.

### Poki games

Poki has no public API that lists a developer's games, so they can't be fetched
automatically. When a game goes live on Poki, paste its `poki.com` link into
**Import → Poki & any link**. It's added as a "Play on Poki" link: Poki usually
asks for web exclusivity, so link out to Poki rather than hosting the same build
here.

## Deploying to OCI

Both pieces go to the same server, so the site and the API share one origin.

| Piece | Where on the server | Deploy with |
| --- | --- | --- |
| Static site (`build/`) | `/var/www/games/blendgames` | `npm run deploy:oci` |
| API (`server/`) | `/opt/blendjam-api`, systemd unit `blendjam-api` | `npm run deploy:api` |
| Catalog data, uploads, backups | `/var/lib/blendjam` | not touched by deploys |
| Standalone games | `/var/www/games/hosted/<game>` | `./deploy_game.sh <folder> <game>` |
| nginx, firewall | `deploy/nginx-games.conf`, `deploy/cloudflare-origin.sh` | by hand (see the files' headers) |

Both scripts use the ssh alias `oci`. To use another host, run them with
`HOST=user@ip`.

### One-time setup

1. Install Node 20 or newer system-wide on the server, e.g. from
   [NodeSource](https://github.com/nodesource/distributions). The service can't
   use an nvm install under a home folder.
2. Run `npm run deploy:api`. The first run creates the `blendjam` user, installs
   the systemd unit, and writes `/etc/blendjam/api.env` with a random
   `SESSION_SECRET`.
3. On the server, set `ADMIN_PASSWORD` (10+ characters) with
   `sudo nano /etc/blendjam/api.env`, then run `npm run deploy:api` again.
4. Merge the locations from `deploy/nginx-games.conf` into the site's nginx
   server block (keep your TLS lines), then run
   `sudo nginx -t && sudo systemctl reload nginx`.
5. Run `npm run deploy:oci` to publish the site.

On first start the API seeds its catalog from `public/catalog.json`. After that,
`/var/lib/blendjam/catalog.json` is the source of truth. Every save also keeps a
timestamped backup (the last 30) in `/var/lib/blendjam/backups/`.

### Day to day

- **New game or edit**: use `/admin`. No deploy needed.
- **Link page**: `/admin/links`. No deploy needed.
- **Channel pages** (`links.blendjam.net/<name>`): `/admin/channels`. No deploy needed.
- **New web build of a game**: `./deploy_game.sh <export folder> <game>`, then set
  its Play URL in the admin to `https://game.blendjam.net/<game>/`.
- **Site code changed**: `npm run deploy:oci`.
- **API code changed**: `npm run deploy:api`.
- **Logs**: `sudo journalctl -u blendjam-api -f`.

From time to time, download a backup from the admin panel and save it as
`public/catalog.json`. That keeps the fallback copy and the seed current.

## Configuration

API (`server/.env` locally, `/etc/blendjam/api.env` on the server):

| Variable | |
| --- | --- |
| `ADMIN_PASSWORD` | Required, 10+ characters. Changing it logs out every session. |
| `SESSION_SECRET` | Signs admin sessions. If it isn't set, every restart logs you out. |
| `DATA_DIR` | Where the catalog lives (default `server/data`, `/var/lib/blendjam` on the server). |
| `PORT` / `HOST` | Default `8787` / `127.0.0.1`. |
| `CORS_ORIGINS` | Other origins allowed to read `GET /api/catalog`, comma separated. |

Site: `VITE_API_BASE` points the public pages at an API on another origin. The
admin panel and uploaded images expect the API on the same origin, which is how
the nginx config sets it up.

## Known issues

- `npm run lint` crashes because `typescript-eslint` 8.47 doesn't support
  ESLint 10, which was already the case before this redesign. The same conflict
  is why `npm install` needs `--legacy-peer-deps`. To fix it, upgrade
  `typescript-eslint` once a release supports ESLint 10, or pin `eslint` to 9.
- ArtStation blocks automated requests, so ArtStation pieces can't be imported.
  Upload the renders or add them by link in **3D Art**.
