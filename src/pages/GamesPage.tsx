import { MagnifyingGlassIcon, SmileyIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { cn, FILTERS, matchesFilter, type GameFilter } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { usePageTitle } from "@/lib/hooks";
import { GameCard, GameCardSkeleton } from "@/components/games/GameCard";
import { Eyebrow, Mascot } from "@/components/ui/Brand";
import { Orb, Plus3D, Star3D } from "@/components/ui/Decor";

export default function GamesPage() {
  usePageTitle("Games");
  const { catalog, status, error } = useCatalog();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");

  const games = catalog?.games ?? [];
  const filter: GameFilter = FILTERS.find((f) => f.key === params.get("filter"))?.key ?? "all";
  const counts = Object.fromEntries(FILTERS.map((f) => [f.key, games.filter((g) => matchesFilter(g, f.key)).length])) as Record<GameFilter, number>;
  const chips = FILTERS.filter((f) => f.key === "all" || counts[f.key] > 0 || f.key === filter);
  const q = query.trim().toLowerCase();
  const list = games
    .filter((g) => matchesFilter(g, filter))
    .filter((g) => !q || [g.name, g.tagline, g.genre, g.engine, ...g.tags].join(" ").toLowerCase().includes(q));

  const pick = (key: GameFilter) => {
    const next = new URLSearchParams(params);
    if (key === "all") next.delete("filter");
    else next.set("filter", key);
    setParams(next, { replace: true });
  };

  return (
    <div className="relative pb-32">
      <section className="relative overflow-hidden pt-32 pb-12 md:pt-40">
        <div className="bg-halftone absolute inset-0" style={{ maskImage: "linear-gradient(to bottom, black, transparent)" }} />
        <Orb className="animate-float top-32 right-[30%] hidden h-14 w-14 md:block" />
        <Star3D className="animate-float top-40 left-[52%] hidden h-10 w-10 lg:block" rotate={14} />
        <Plus3D className="animate-float-slow bottom-6 left-[6%] hidden h-8 w-8 lg:block" color="#ff8fc7" />
        <div className="relative mx-auto flex max-w-6xl items-end justify-between gap-6 px-6">
          <div>
            <Eyebrow>The game shelf</Eyebrow>
            <h1 className="mt-5 text-6xl leading-[0.95] font-bold sm:text-7xl">
              Pick a game,
              <br />
              <span className="text-sun">any game.</span>
            </h1>
            <p className="mt-4 max-w-lg text-lg text-white/75">
              Party games for the group chat, puzzles for the bus ride, and early builds fresh from the oven.
            </p>
          </div>
          <Mascot hop className="hidden h-48 w-auto drop-shadow-[0_18px_16px_rgb(10_27_85/0.45)] md:block" />
        </div>
      </section>

      <div className="sticky top-[84px] z-30 mx-auto max-w-6xl px-6">
        <div className="flex flex-col gap-3 rounded-[24px] bg-royal-700/85 p-3 ring-1 ring-white/10 backdrop-blur-md sm:flex-row sm:items-center">
          <div role="tablist" aria-label="Filter games" className="no-scrollbar -my-2 flex gap-2 overflow-x-auto py-2">
            {chips.map((f) => (
              <button
                key={f.key}
                role="tab"
                aria-selected={filter === f.key}
                onClick={() => pick(f.key)}
                className={cn(
                  "font-display flex shrink-0 items-center gap-2 rounded-full px-4 py-2 font-semibold transition",
                  filter === f.key ? "bg-sun text-sun-ink shadow-[0_4px_0_0_var(--color-sun-deep)]" : "bg-white/10 text-white hover:bg-white/20",
                )}
              >
                {f.label}
                <span className={cn("rounded-full px-2 text-xs", filter === f.key ? "bg-sun-ink/15" : "bg-white/15")}>{counts[f.key]}</span>
              </button>
            ))}
          </div>
          <label className="relative sm:ml-auto sm:w-64">
            <span className="sr-only">Search games</span>
            <MagnifyingGlassIcon className="absolute top-1/2 left-3 -translate-y-1/2 text-royal-300" size={18} weight="bold" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games…"
              className="w-full rounded-full bg-white py-2.5 pr-4 pl-10 text-ink placeholder:text-royal-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-sun"
            />
          </label>
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-6xl px-6">
        {status === "loading" && (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <GameCardSkeleton key={i} />
            ))}
          </div>
        )}
        {status === "error" && <p className="rounded-2xl bg-jam/20 p-6 text-center text-lg">{error}</p>}
        {status === "ready" &&
          (list.length ? (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((g, i) => (
                <div key={g.id} className="animate-pop-in" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
                  <GameCard game={g} className="h-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-md rounded-[28px] bg-white/10 p-10 text-center ring-1 ring-white/15">
              <SmileyIcon size={56} weight="duotone" className="mx-auto text-sun" aria-hidden />
              <p className="font-display mt-3 text-2xl font-bold">No jam in this jar</p>
              <p className="mt-2 text-white/70">Try another filter or search word.</p>
              <button
                className="btn btn-sm mt-5"
                onClick={() => {
                  setQuery("");
                  pick("all");
                }}
              >
                Show everything
              </button>
            </div>
          ))}
      </div>
    </div>
  );
}
