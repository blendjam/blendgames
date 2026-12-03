import { PlayIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { cn, youtubeThumb } from "@/lib/catalog";

/** Thumbnail first; the YouTube iframe (and its trackers) only loads on click. */
export function YouTubeLite({
  id,
  title,
  className,
  vertical,
  autoplay = false,
}: {
  id: string;
  title: string;
  className?: string;
  vertical?: boolean;
  autoplay?: boolean;
}) {
  const [active, setActive] = useState(autoplay);
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return null;

  return (
    <div className={cn("relative overflow-hidden bg-ink", vertical ? "aspect-[9/16]" : "aspect-video", className)}>
      {active ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" onClick={() => setActive(true)} className="group absolute inset-0 h-full w-full" aria-label={`Play video: ${title}`}>
          <img src={youtubeThumb(id)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          <span className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid h-20 w-20 place-items-center rounded-full bg-sun text-sun-ink shadow-[0_6px_0_0_var(--color-sun-deep),0_18px_30px_-10px_rgb(0_0_0/0.6)] transition group-hover:scale-110">
              <PlayIcon weight="fill" size={34} aria-hidden />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
