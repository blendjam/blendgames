import type { CSSProperties } from "react";
import { cn } from "@/lib/catalog";

type ShapeProps = { className?: string; color?: string; style?: CSSProperties; rotate?: number };

/** Purely decorative 3D-ish shapes. Position them with className (absolute …). */
export function Orb({ className, color = "#ffffff", style }: ShapeProps) {
  return <span aria-hidden className={cn("orb pointer-events-none absolute block", className)} style={{ "--orb": color, ...style } as CSSProperties} />;
}

export function Star3D({ className, color, style, rotate = 0 }: ShapeProps) {
  return (
    <span
      aria-hidden
      className={cn("star-3d pointer-events-none absolute block", className)}
      style={{ ...(color ? { "--star": color } : {}), "--r": `${rotate}deg`, ...style } as CSSProperties}
    />
  );
}

export function Plus3D({ className, color, style, rotate = 0 }: ShapeProps) {
  return (
    <span
      aria-hidden
      className={cn("plus-3d pointer-events-none absolute block", className)}
      style={{ ...(color ? { "--plus": color } : {}), "--r": `${rotate}deg`, ...style } as CSSProperties}
    />
  );
}

export function Ring3D({ className, color, style }: ShapeProps) {
  return <span aria-hidden className={cn("ring-3d pointer-events-none absolute block", className)} style={{ ...(color ? { "--ring": color } : {}), ...style } as CSSProperties} />;
}

/** A real CSS 3D cube that slowly tumbles. size in px. */
export function Cube3D({ size = 120, className, faces }: { size?: number; className?: string; faces?: string[] }) {
  const colors = faces ?? ["#ffc83d", "#dc1f35", "#8bd450", "#a855f7", "#5ecbf5", "#ff7a3d"];
  const half = size / 2;
  const transforms = [
    `rotateY(0deg) translateZ(${half}px)`,
    `rotateY(90deg) translateZ(${half}px)`,
    `rotateY(180deg) translateZ(${half}px)`,
    `rotateY(-90deg) translateZ(${half}px)`,
    `rotateX(90deg) translateZ(${half}px)`,
    `rotateX(-90deg) translateZ(${half}px)`,
  ];
  return (
    <div aria-hidden className={cn("pointer-events-none", className)} style={{ width: size, height: size, perspective: size * 6 }}>
      <div className="cube-spin relative h-full w-full" style={{ transformStyle: "preserve-3d" }}>
        {transforms.map((t, i) => (
          <span
            key={i}
            className="absolute inset-0 rounded-[18%] border-4 border-white/40"
            style={{
              transform: t,
              background: `linear-gradient(135deg, color-mix(in oklab, ${colors[i]}, white 25%), ${colors[i]} 55%, color-mix(in oklab, ${colors[i]}, #0a1b55 25%))`,
              boxShadow: "inset 0 0 0 2px rgb(255 255 255 / 0.25)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

/** Wavy section divider. `fill` is the colour of the section below. */
export function Wave({ fill = "#f2f5ff", className, flip }: { fill?: string; className?: string; flip?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 90"
      preserveAspectRatio="none"
      className={cn("pointer-events-none block h-[50px] w-full md:h-[90px]", flip && "rotate-180", className)}
    >
      <path
        fill={fill}
        d="M0 46c120-30 240-42 360-30s240 54 360 54 240-42 360-54 240 0 360 30v44H0z"
      />
    </svg>
  );
}
