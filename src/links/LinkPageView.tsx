import { ArrowUpRightIcon, GameControllerIcon } from "@phosphor-icons/react";
import type { CSSProperties } from "react";
import { cn, safeUrl, type LinkItem, type LinkPage, type Social } from "@/lib/catalog";
import { Mascot, Wordmark } from "@/components/ui/Brand";
import { BRAND_COLOR, BrandIcon } from "@/components/ui/BrandIcon";
import { Orb, Plus3D, Ring3D, Star3D } from "@/components/ui/Decor";
import { brandOf, LinkBrandIcon, linkHref } from "./brands";

/**
 * links.blendjam.net: the mascot, a title, a line of bio, the social icons and one chunky button per link.
 * `preview` renders it inside the admin panel (fills its frame, opens links in a new tab).
 */
export function LinkPageView({ page, socials, preview = false }: { page: LinkPage; socials: Social[]; preview?: boolean }) {
  const links = page.links.filter((l) => !l.hidden && l.title.trim() && linkHref(l.url));
  const shownSocials = page.showSocials ? socials.filter((s) => (s.platform === "email" ? s.url : safeUrl(s.url))) : [];
  const target = preview ? { target: "_blank", rel: "noopener noreferrer" } : { rel: "noopener" };

  return (
    <div className={cn("relative isolate overflow-hidden bg-royal-600 text-white", preview ? "min-h-full" : "min-h-dvh")}>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div
          className="bg-sunburst animate-spin-slow absolute top-40 left-1/2 h-[1600px] w-[1600px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ maskImage: "radial-gradient(circle, black 6%, transparent 40%)" }}
        />
        <div className="bg-halftone absolute inset-0" style={{ maskImage: "linear-gradient(170deg, black, transparent 55%)" }} />
        <div className="absolute top-64 -left-24 h-28 w-[170%] -rotate-[14deg] bg-royal-700/50" />
      </div>
      <Orb className="animate-float top-14 left-[7%] h-10 w-10 opacity-90" />
      <Star3D className="animate-float top-32 right-[9%] h-10 w-10" rotate={12} />
      <Plus3D className="animate-float-slow bottom-40 left-[6%] h-7 w-7" color="#8bd450" rotate={18} />
      <Ring3D className="animate-float-slow -right-8 bottom-24 h-20 w-20 opacity-60" />

      {/* relative: the content paints above the floating shapes */}
      <main className="relative mx-auto flex w-full max-w-md flex-col items-center px-5 pt-10 pb-12">
        <div className="animate-pop-in relative">
          <span aria-hidden className="absolute inset-x-3 -bottom-1 h-5 rounded-full bg-royal-950/35 blur-md" />
          <Mascot hop className="relative h-28 w-auto" alt="" />
        </div>

        <h1 className="animate-pop-in mt-5 text-center text-[clamp(2.4rem,11vw,3.4rem)] leading-none font-bold tracking-tight break-words [animation-delay:60ms]">
          <Wordmark studio={page.title} />
        </h1>
        {page.bio && (
          <p className="animate-pop-in mt-3 max-w-sm text-center text-lg leading-snug whitespace-pre-line text-white/80 [animation-delay:120ms]">{page.bio}</p>
        )}

        {!!shownSocials.length && (
          <ul className="animate-pop-in mt-6 flex flex-wrap justify-center gap-3 [animation-delay:180ms]">
            {shownSocials.map((s) => (
              <li key={s.platform + s.url}>
                <a
                  href={s.platform === "email" ? `mailto:${s.url}` : safeUrl(s.url)}
                  {...target}
                  title={s.label || s.platform}
                  aria-label={s.label || s.platform}
                  className="grid h-11 w-11 place-items-center rounded-xl bg-white text-[var(--c)] shadow-[0_4px_0_0_rgb(10_27_85/0.35)] transition hover:-translate-y-1 hover:rotate-6"
                  style={{ "--c": BRAND_COLOR[s.platform] ?? BRAND_COLOR.other } as CSSProperties}
                >
                  <BrandIcon name={s.platform} size={20} />
                </a>
              </li>
            ))}
          </ul>
        )}

        <ul className="mt-9 w-full space-y-4">
          {links.map((l, i) => (
            <li key={l.id} className="animate-pop-in" style={{ animationDelay: `${240 + i * 70}ms` }}>
              <LinkButton link={l} target={target} />
            </li>
          ))}
        </ul>
        {!links.length && (
          <p className="mt-2 rounded-2xl bg-white/10 px-5 py-4 text-center text-white/80 ring-1 ring-white/15">
            {preview ? "Add a link and it shows up here." : "No links here yet. Come back soon!"}
          </p>
        )}

        <a
          href="https://blendjam.net/"
          {...target}
          className="font-display mt-12 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20"
        >
          <GameControllerIcon weight="fill" className="text-sun" aria-hidden /> Play our games at blendjam.net
        </a>
      </main>
    </div>
  );
}

function LinkButton({ link, target }: { link: LinkItem; target: { target?: string; rel: string } }) {
  const brand = brandOf(link.url);
  return (
    <a
      href={linkHref(link.url)}
      {...target}
      className={cn(
        "btn group w-full justify-start gap-4 rounded-3xl px-4 py-3.5 text-left whitespace-normal",
        link.featured ? "" : "btn-white",
      )}
      style={{ "--c": brand.color } as CSSProperties}
    >
      <span
        className={cn(
          "grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-[var(--c)] transition group-hover:-rotate-6",
          link.featured ? "bg-white shadow-[0_3px_0_0_var(--color-sun-deep)]" : "bg-[color-mix(in_oklab,var(--c)_13%,white)]",
        )}
      >
        <LinkBrandIcon name={brand.key} size={24} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-lg leading-tight font-bold", link.featured ? "text-ink" : "text-royal-800")}>{link.title}</span>
        {link.subtitle && (
          <span className={cn("font-sans mt-0.5 block text-sm leading-snug font-semibold tracking-normal", link.featured ? "text-sun-ink/80" : "text-ink/55")}>
            {link.subtitle}
          </span>
        )}
      </span>
      <span
        aria-hidden
        className={cn(
          "grid h-8 w-8 shrink-0 place-items-center rounded-full transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5",
          link.featured ? "bg-white/60 text-sun-ink" : "bg-royal-50 text-royal-600",
        )}
      >
        <ArrowUpRightIcon weight="bold" size={14} />
      </span>
    </a>
  );
}
