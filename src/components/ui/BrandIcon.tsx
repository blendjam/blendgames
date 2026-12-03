import { EnvelopeSimpleIcon, GameControllerIcon, GlobeIcon, LinkIcon, WindowsLogoIcon } from "@phosphor-icons/react";
import type { PrimaryAction } from "@/lib/catalog";
import {
  siAppstore,
  siArtstation,
  siBlender,
  siGodotengine,
  siGoogleplay,
  siInstagram,
  siItchdotio,
  siSteam,
  siX,
  siYoutube,
} from "simple-icons";

type SimpleIcon = { path: string; hex: string; title: string };

const SIMPLE: Record<string, SimpleIcon> = {
  android: siGoogleplay,
  playstore: siGoogleplay,
  ios: siAppstore,
  itch: siItchdotio,
  artstation: siArtstation,
  instagram: siInstagram,
  youtube: siYoutube,
  steam: siSteam,
  x: siX,
  blender: siBlender,
  godot: siGodotengine,
};

/** Brand colours tuned to read well on the royal-blue background. */
export const BRAND_COLOR: Record<string, string> = {
  android: "#01875f",
  playstore: "#01875f",
  ios: "#0d96f6",
  itch: "#fa5c5c",
  artstation: "#13aff0",
  instagram: "#e1306c",
  youtube: "#ff0000",
  steam: "#1b2838",
  x: "#111111",
  poki: "#2f7dff",
  web: "#14b8a6",
  website: "#14b8a6",
  email: "#a855f7",
  blender: "#e87d0d",
  godot: "#478cbf",
  defold: "#ff6b00",
  windows: "#0078d4",
  other: "#5b82f7",
};

export function BrandIcon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  const key = name.toLowerCase().replace(/[^a-z]/g, "").replace("godotengine", "godot");
  const si = SIMPLE[key];
  if (si) {
    return (
      <svg role="img" aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor">
        <path d={si.path} />
      </svg>
    );
  }
  const props = { size, className, weight: "fill" as const, "aria-hidden": true };
  switch (key) {
    case "poki":
      return <GameControllerIcon {...props} />;
    case "web":
    case "website":
      return <GlobeIcon {...props} />;
    case "email":
      return <EnvelopeSimpleIcon {...props} />;
    case "windows":
      return <WindowsLogoIcon {...props} />;
    case "defold":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor">
          <path d="M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 2.3 6.8 3.8L12 11.9 5.2 8.1 12 4.3ZM5 9.8l6 3.4v6.6l-6-3.4V9.8Zm8 10V13.2l6-3.4v6.6l-6 3.4Z" />
        </svg>
      );
    default:
      return <LinkIcon {...props} />;
  }
}

/** Full-colour Google Play mark, for buttons where the one-colour icon looks flat. */
export function GooglePlayLogo({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} className={className}>
      <path d="M4 2.5 13 12 4 21.5Z" fill="#4285F4" />
      <path d="M4 2.5 15.77 9.08 13 12Z" fill="#34A853" />
      <path d="M15.77 9.08 21 12l-5.23 2.92L13 12Z" fill="#FBBC04" />
      <path d="M13 12l2.77 2.92L4 21.5Z" fill="#EA4335" />
    </svg>
  );
}

/** The logo on a game's main button: Google Play in a white chip, a store logo, or a controller. */
export function ActionIcon({ action, size = 18 }: { action: PrimaryAction; size?: number }) {
  if (action.platform === "android") {
    return (
      <span className="-my-1 -ml-2 grid shrink-0 place-items-center rounded-xl bg-white shadow-[0_2px_0_0_rgb(0_0_0/0.12)]" style={{ padding: size * 0.28 }}>
        <GooglePlayLogo size={size} />
      </span>
    );
  }
  if (action.kind !== "play" && action.platform) return <BrandIcon name={action.platform} size={size} />;
  return <GameControllerIcon weight="fill" size={size} aria-hidden />;
}
