import { HeartIcon, SparkleIcon } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { safeUrl } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { Mascot, Wordmark } from "@/components/ui/Brand";
import { BRAND_COLOR, BrandIcon } from "@/components/ui/BrandIcon";
import { Orb, Star3D, Wave } from "@/components/ui/Decor";

export function Footer() {
  const { catalog } = useCatalog();
  const site = catalog?.site;
  const socials = site?.socials ?? [];
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-auto bg-royal-950 text-white">
      <Wave fill="#0a1b55" className="absolute -top-[49px] left-0 md:-top-[89px]" />

      <div className="relative mx-auto max-w-6xl px-6 pt-10 pb-10">
        {/* Big CTA */}
        <div className="relative -mt-4 overflow-hidden rounded-[36px] bg-gradient-to-br from-sun to-tangerine p-8 text-ink sm:p-12">
          <div className="bg-halftone-royal absolute inset-0 opacity-40" />
          <Orb className="-top-6 right-40 hidden h-16 w-16 sm:block" color="#fff3c4" />
          <Star3D className="animate-float right-8 bottom-8 hidden h-14 w-14 sm:block" color="#dc1f35" rotate={12} />
          <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
            <div>
              <p className="font-display text-sm font-semibold tracking-[0.25em] text-sun-ink uppercase">Got an idea?</p>
              <h2 className="mt-2 text-4xl font-bold sm:text-5xl">Let&apos;s jam together!</h2>
              <p className="mt-3 max-w-xl text-lg text-ink/75">
                Game ideas, 3D commissions, or you just want to say hi. Pick your favourite corner of the internet.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {site?.email && (
                  <a className="btn btn-jam" href={`mailto:${site.email}`}>
                    <BrandIcon name="email" size={18} /> Say hello
                  </a>
                )}
                {socials.slice(0, 5).map((s) => {
                  const href = s.platform === "email" ? `mailto:${s.url}` : safeUrl(s.url);
                  if (!href) return null;
                  return (
                    <a
                      key={s.platform + s.url}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-white btn-sm"
                      aria-label={s.label || s.platform}
                    >
                      <span style={{ color: BRAND_COLOR[s.platform] }}>
                        <BrandIcon name={s.platform} size={18} />
                      </span>
                      <span className="hidden sm:inline">{s.label || s.platform}</span>
                    </a>
                  );
                })}
              </div>
            </div>
            <Mascot className="animate-hop mx-auto hidden h-44 w-auto drop-shadow-[0_18px_18px_rgb(10_27_85/0.35)] md:block" />
          </div>
        </div>

        <div className="mt-14 grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link to="/" className="inline-flex items-center gap-2">
              <Mascot className="h-10 w-auto" />
              <Wordmark className="text-3xl" studio={site?.studioName} />
            </Link>
            <p className="mt-3 max-w-sm text-white/60">
              {site?.intro || "Party games, pocket puzzles and 3D art."}
            </p>
            {site?.commissionsOpen && (
              <a href={safeUrl(socials.find((s) => s.platform === "instagram")?.url) || undefined} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full bg-leaf/15 transition hover:bg-leaf/25 px-3 py-1 text-sm font-semibold text-leaf ring-1 ring-leaf/30">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-leaf opacity-70" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-leaf" />
                </span>
                Open for 3D commissions
              </a>
            )}
          </div>

          <nav aria-label="Footer">
            <h3 className="font-display text-sm font-semibold tracking-[0.2em] text-sky uppercase">Explore</h3>
            <ul className="mt-4 grid gap-2 text-white/75">
              <li><Link className="hover:text-sun" to="/games">All games</Link></li>
              <li><Link className="hover:text-sun" to="/games?filter=party">Party games</Link></li>
              <li><Link className="hover:text-sun" to="/games?filter=mobile">Mobile games</Link></li>
              <li><Link className="hover:text-sun" to="/art">3D art</Link></li>
              <li><Link className="hover:text-sun" to="/about">About blendjam</Link></li>
            </ul>
          </nav>

          <div>
            <h3 className="font-display text-sm font-semibold tracking-[0.2em] text-sky uppercase">Follow the jam</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {socials.map((s) => {
                const href = s.platform === "email" ? `mailto:${s.url}` : safeUrl(s.url);
                if (!href) return null;
                return (
                  <li key={s.platform + s.url}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label || s.platform}
                      title={s.label || s.platform}
                      className="grid h-12 w-12 place-items-center rounded-2xl bg-white/8 text-white ring-1 ring-white/10 transition hover:-translate-y-1 hover:bg-white hover:text-[var(--brand)]"
                      style={{ "--brand": BRAND_COLOR[s.platform] } as React.CSSProperties}
                    >
                      <BrandIcon name={s.platform} size={22} />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-sm text-white/50 sm:flex-row">
          <p>
            © {year} {site?.studioName || "blendjam"}
            {site?.ownerName ? ` · ${site.ownerName}` : ""}
          </p>
          <p className="inline-flex items-center gap-1.5">
            Blended with <HeartIcon weight="fill" className="text-jam" aria-label="love" /> and a spoonful of jam
            <SparkleIcon weight="fill" className="text-sun" aria-hidden />
          </p>
        </div>
      </div>
    </footer>
  );
}
