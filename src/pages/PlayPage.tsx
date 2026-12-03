import { ArrowLeftIcon, ArrowsInIcon, ArrowsOutIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { safeUrl } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { usePageTitle } from "@/lib/hooks";
import { Mascot } from "@/components/ui/Brand";

/** Full-screen player for games whose play mode is "iframe". */
export default function PlayPage() {
  const { gameId } = useParams();
  const { catalog, status } = useCatalog();
  const game = catalog?.games.find((g) => g.id === gameId);
  const frameWrap = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const [loaded, setLoaded] = useState(false);
  usePageTitle(game ? `Play ${game.name}` : "Play");

  useEffect(() => {
    const onChange = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  if (status === "loading") return <Loading />;
  const src = game && game.play.mode === "iframe" ? safeUrl(game.play.url) : undefined;
  if (!game || !src) return <Navigate to={game ? `/games/${game.id}` : "/games"} replace />;

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else frameWrap.current?.requestFullscreen?.();
  };

  return (
    <div ref={frameWrap} className="fixed inset-0 z-[70] bg-ink">
      {!loaded && <Loading name={game.name} />}
      <iframe
        title={game.name}
        src={src}
        onLoad={() => setLoaded(true)}
        className="h-full w-full border-0"
        allow="autoplay; fullscreen *; gamepad; gyroscope; accelerometer; clipboard-write; web-share"
        sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals"
        allowFullScreen
      />
      <div className="absolute top-3 left-3 flex gap-2">
        <Link
          to={`/games/${game.id}`}
          className="grid h-11 w-11 place-items-center rounded-2xl bg-ink/60 text-white ring-1 ring-white/20 backdrop-blur hover:bg-ink/80"
          aria-label="Back to game page"
        >
          <ArrowLeftIcon weight="bold" size={18} />
        </Link>
        <button
          type="button"
          onClick={toggleFull}
          className="grid h-11 w-11 place-items-center rounded-2xl bg-ink/60 text-white ring-1 ring-white/20 backdrop-blur hover:bg-ink/80"
          aria-label={full ? "Exit full screen" : "Full screen"}
        >
          {full ? <ArrowsInIcon weight="bold" size={18} /> : <ArrowsOutIcon weight="bold" size={18} />}
        </button>
      </div>
    </div>
  );
}

function Loading({ name }: { name?: string }) {
  return (
    <div className="fixed inset-0 z-[71] grid place-items-center bg-royal-600 text-center" aria-live="polite">
      <div>
        <Mascot hop className="mx-auto h-32 w-auto" />
        <p className="font-display mt-6 text-2xl font-bold">{name ? `Loading ${name}…` : "Loading…"}</p>
      </div>
    </div>
  );
}
