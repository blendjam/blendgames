import { GameControllerIcon, ListIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/catalog";
import { Mascot, Wordmark } from "@/components/ui/Brand";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/games", label: "Games" },
  { to: "/art", label: "3D Art" },
  { to: "/about", label: "About" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6">
      <nav
        aria-label="Main"
        className={cn(
          "mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-[26px] px-3 py-2 transition-all duration-300 sm:px-4",
          scrolled || open ? "bg-royal-700/85 shadow-[0_10px_30px_-12px_rgb(10_27_85/0.7)] ring-1 ring-white/10 backdrop-blur-md" : "bg-transparent",
        )}
      >
        <Link to="/" className="group flex items-center gap-2" aria-label="blendjam home">
          <Mascot className="h-11 w-auto transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110" />
          <Wordmark className="text-2xl sm:text-[28px]" />
        </Link>

        <ul className="hidden items-center gap-1 rounded-full bg-white/8 p-1.5 ring-1 ring-white/15 md:flex">
          {LINKS.map((l) => (
            <li key={l.to}>
              <NavLink
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  cn(
                    "font-display block rounded-full px-5 py-2 text-[15px] font-semibold transition",
                    isActive ? "bg-sun text-sun-ink shadow-[0_3px_0_0_var(--color-sun-deep)]" : "text-white/85 hover:bg-white/10 hover:text-white",
                  )
                }
              >
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Link to="/games" className="btn btn-sm hidden sm:inline-flex">
            <GameControllerIcon weight="fill" size={18} aria-hidden />
            Play
          </Link>
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <XIcon size={22} weight="bold" /> : <ListIcon size={22} weight="bold" />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-menu" className="animate-pop-in mx-auto mt-2 max-w-6xl rounded-[26px] bg-royal-700/95 p-3 ring-1 ring-white/10 backdrop-blur-md md:hidden">
          <ul className="grid gap-2">
            {LINKS.map((l, i) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    cn(
                      "font-display flex items-center justify-between rounded-2xl px-5 py-4 text-xl font-semibold",
                      isActive ? "bg-sun text-sun-ink" : "bg-white/8 text-white",
                    )
                  }
                >
                  {l.label}
                  <span className="text-sm opacity-60">0{i + 1}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}
