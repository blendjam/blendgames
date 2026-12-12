// Channel pages (links.blendjam.net/<slug>, e.g. /infographinx): a link-in-bio page per channel, rendered here as
// one plain HTML document: inline CSS and icons, no scripts, no web fonts. It paints on the first response, so it
// opens fast even on slow phones and slow networks, and every page gets its own title and image when shared.
// The same renderer makes the admin's live preview.

import { brandOf } from "./brand-icons.mjs";

export const LINKS_ORIGIN = process.env.LINKS_ORIGIN || "https://links.blendjam.net";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// ---------------------------------------------------------------- colours (worked out here, so old browsers get them too)

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c) => "#" + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
/** hex mixed toward `other` by t (0 = hex, 1 = other). */
const mix = (hex, other, t) => toHex(rgb(hex).map((v, i) => v + (rgb(other)[i] - v) * t));
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

function theme(accent) {
  const light = luminance(accent) > 0.36;
  return {
    accent,
    bg: mix(accent, "#ffffff", 0.94),
    glow: mix(accent, "#ffffff", 0.72),
    line: mix(accent, "#ffffff", 0.8),
    tint: mix(accent, "#ffffff", 0.9),
    deep: mix(accent, "#000000", 0.28),
    label: mix(accent, "#0f172a", 0.35),
    onAccent: light ? "#0f172a" : "#ffffff",
    onAccentSoft: light ? "rgba(15,23,42,.7)" : "rgba(255,255,255,.82)",
  };
}

// ---------------------------------------------------------------- icons: each one used goes in once, as a <symbol>

function iconSet() {
  const symbols = new Map();
  const use = (key, path, stroke) => {
    if (!symbols.has(key)) {
      const attrs = stroke
        ? 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
        : 'fill="currentColor"';
      symbols.set(key, `<symbol id="i-${key}" viewBox="0 0 24 24" ${attrs}><path d="${esc(path)}"/></symbol>`);
    }
    return `<svg class="ic" aria-hidden="true"><use href="#i-${key}"/></svg>`;
  };
  return { use, defs: () => (symbols.size ? `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[...symbols.values()].join("")}</defs></svg>` : "") };
}

const ARROW = "M7 17 17 7 M8.5 7H17v8.5";
const BAG = "M6 8h12l-1 12H7L6 8Z M9 8V6a3 3 0 0 1 6 0v2";

// ---------------------------------------------------------------- page

const css = (t) => `*{box-sizing:border-box;margin:0}
html{-webkit-text-size-adjust:100%;background:${t.bg}}
body{min-height:100vh;padding:0 16px;font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#0f172a;background:${t.bg} radial-gradient(120% 340px at 50% 0,${t.glow},${t.bg}) no-repeat;-webkit-font-smoothing:antialiased}
main{max-width:520px;margin:0 auto;padding:40px 0 8px}
header{text-align:center}
.av{display:block;width:104px;height:104px;margin:0 auto;border-radius:50%;background:#fff;object-fit:cover;box-shadow:0 0 0 4px #fff,0 12px 24px -10px ${t.deep}}
.av.l{display:grid;place-items:center;font-size:44px;font-weight:800;color:${t.onAccent};background:${t.accent}}
h1{margin-top:16px;font-size:28px;line-height:1.15;font-weight:800;letter-spacing:-.02em;overflow-wrap:anywhere}
.bio{max-width:30em;margin:8px auto 0;color:#475569;white-space:pre-line}
.soc{display:flex;flex-wrap:wrap;justify-content:center;margin:12px -5px 0;padding:0;list-style:none}
.soc li{margin:5px}
.soc a{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px ${t.line},0 3px 0 0 ${t.line};transition:transform .12s}
.soc a:active{transform:translateY(2px)}
.ic{display:block;width:22px;height:22px}
section{margin-top:28px}
h2{margin-bottom:12px;text-align:center;font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:${t.label}}
.ls{display:grid;gap:12px;padding:0;list-style:none}
.btn{display:flex;align-items:center;min-height:66px;padding:10px 16px 10px 10px;border-radius:18px;background:#fff;color:inherit;text-decoration:none;box-shadow:0 0 0 1px ${t.line},0 4px 0 0 ${t.line};transition:transform .12s,box-shadow .12s}
.btn:active{transform:translateY(3px);box-shadow:0 0 0 1px ${t.line},0 1px 0 0 ${t.line}}
.chip{flex:none;display:grid;place-items:center;width:46px;height:46px;margin-right:14px;border-radius:13px}
.tx{flex:1;min-width:0}
.t{display:block;font-size:17px;font-weight:700;line-height:1.25;overflow-wrap:anywhere}
.s{display:block;margin-top:2px;font-size:14px;line-height:1.3;color:#64748b;overflow-wrap:anywhere}
.go{flex:none;margin-left:10px;color:#94a3b8}
.go .ic{width:18px;height:18px}
.btn.f{background:${t.accent};color:${t.onAccent};box-shadow:0 4px 0 0 ${t.deep}}
.btn.f:active{box-shadow:0 1px 0 0 ${t.deep}}
.btn.f .chip{background:#fff!important}
.btn.f .s,.btn.f .go{color:${t.onAccentSoft}}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:0;list-style:none}
@media (min-width:480px){.grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
.card{display:block;height:100%;overflow:hidden;border-radius:16px;background:#fff;color:inherit;text-decoration:none;box-shadow:0 0 0 1px ${t.line},0 4px 0 0 ${t.line};transition:transform .12s}
.card:active{transform:translateY(3px)}
.ph{display:block;position:relative;padding-top:100%;background:${t.tint}}
.ph img,.ph .nb{position:absolute;top:0;left:0;width:100%;height:100%}
.ph img{object-fit:cover}
.ph .nb{display:grid;place-items:center;color:${t.label}}
.ph .nb .ic{width:34px;height:34px}
.cb{display:block;padding:10px 12px 12px}
.ct{display:-webkit-box;overflow:hidden;font-size:15px;font-weight:700;line-height:1.3;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.pr{display:inline-block;margin-top:6px;padding:2px 9px;border-radius:999px;background:${t.tint};color:${t.deep};font-size:13px;font-weight:800}
.empty,.disc{margin-top:24px;text-align:center;color:#64748b}
.disc{font-size:13px}
footer{padding:28px 0 36px;text-align:center;font-size:13px}
footer a{color:#94a3b8;text-decoration:none}
a:focus-visible{outline:3px solid ${t.accent};outline-offset:3px}
@media (hover:hover){.btn:hover,.card:hover,.soc a:hover{transform:translateY(-2px)}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}`;

function head({ title, description, url, image, icon, color, preview, t }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="${esc(color)}">
${url ? `<link rel="canonical" href="${esc(url)}">\n<meta property="og:url" content="${esc(url)}">` : ""}
${icon ? `<link rel="icon" href="${esc(icon)}">` : ""}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${image ? `<meta property="og:image" content="${esc(image)}">` : ""}
<meta name="twitter:card" content="summary">
${preview ? '<base target="_blank">' : ""}
<style>${css(t)}</style>
</head>`;
}

/** The whole HTML document for a channel page. `preview`: links open in a new tab (the admin's preview frame). */
export function renderChannelPage(page, { preview = false } = {}) {
  const t = theme(page.accent);
  const icons = iconSet();
  const abs = (u) => (u && u.startsWith("/") ? LINKS_ORIGIN + u : u);
  const url = `${LINKS_ORIGIN}/${page.slug}`;
  const links = page.links.filter((l) => !l.hidden);
  const products = page.products.filter((p) => !p.hidden);
  const description = page.bio || `${page.name}: every link in one place.`;

  const avatar = page.avatar
    ? `<img class="av" src="${esc(page.avatar)}" width="104" height="104" alt="" fetchpriority="high" decoding="async">`
    : `<span class="av l" aria-hidden="true">${esc([...page.name][0]?.toUpperCase() || "?")}</span>`;

  const socials = page.socials.length
    ? `<ul class="soc">${page.socials
        .map((s) => {
          const b = brandOf(s.url);
          return `<li><a href="${esc(s.url)}" aria-label="${esc(b.name)}" title="${esc(b.name)}" rel="noopener" style="color:${b.color}">${icons.use(b.key, b.path, b.stroke)}</a></li>`;
        })
        .join("")}</ul>`
    : "";

  const linkList = links.length
    ? `<section>${page.linksTitle ? `<h2>${esc(page.linksTitle)}</h2>` : ""}<ul class="ls">${links
        .map((l) => {
          const b = brandOf(l.url);
          return `<li><a class="btn${l.featured ? " f" : ""}" href="${esc(l.url)}" rel="noopener"><span class="chip" style="color:${b.color};background:${mix(b.color, "#ffffff", 0.88)}">${icons.use(
            b.key,
            b.path,
            b.stroke,
          )}</span><span class="tx"><span class="t">${esc(l.title)}</span>${l.subtitle ? `<span class="s">${esc(l.subtitle)}</span>` : ""}</span><span class="go">${icons.use("arrow", ARROW, true)}</span></a></li>`;
        })
        .join("")}</ul></section>`
    : "";

  const productList = products.length
    ? `<section>${page.productsTitle ? `<h2>${esc(page.productsTitle)}</h2>` : ""}<ul class="grid">${products
        .map(
          (p) =>
            `<li><a class="card" href="${esc(p.url)}" rel="sponsored noopener"><span class="ph">${
              p.image
                ? `<img src="${esc(p.image)}" width="300" height="300" alt="" loading="lazy" decoding="async">`
                : `<span class="nb">${icons.use("bag", BAG, true)}</span>`
            }</span><span class="cb"><span class="ct">${esc(p.title)}</span>${p.price ? `<span class="pr">${esc(p.price)}</span>` : ""}</span></a></li>`,
        )
        .join("")}</ul></section>`
    : "";

  const body = `<main>
<header>${avatar}<h1>${esc(page.name)}</h1>${page.bio ? `<p class="bio">${esc(page.bio)}</p>` : ""}${socials}</header>
${linkList}${productList}${!linkList && !productList && !socials ? `<p class="empty">${preview ? "Add a link and it shows up here." : "Nothing here yet. Come back soon!"}</p>` : ""}
${page.disclosure ? `<p class="disc">${esc(page.disclosure)}</p>` : ""}
</main>
<footer><a href="https://blendjam.net/" rel="noopener">made with blendjam</a></footer>`;

  return `${head({ title: page.name, description, url: preview ? "" : url, image: abs(page.avatar), icon: page.avatar, color: page.accent, preview, t })}
<body>${icons.defs()}
${body}
</body>
</html>`;
}

/** links.blendjam.net/<anything that isn't a page>. */
export function renderNotFound() {
  const t = theme("#3a6df0");
  return `${head({ title: "No page here", description: "This link page doesn't exist.", url: "", image: "", icon: "", color: t.accent, preview: false, t })}
<body><main><header><span class="av l" aria-hidden="true">?</span><h1>No page here</h1><p class="bio">This link page doesn't exist, or it moved.</p></header>
<section><ul class="ls"><li><a class="btn f" href="${esc(LINKS_ORIGIN)}/"><span class="tx" style="text-align:center"><span class="t">All blendjam links</span></span></a></li></ul></section></main>
<footer><a href="https://blendjam.net/" rel="noopener">made with blendjam</a></footer></body></html>`;
}
