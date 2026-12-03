import { useEffect } from "react";

export function usePageTitle(title: string | undefined) {
  useEffect(() => {
    document.title = title ? `${title} · blendjam` : "blendjam · Tiny studio. Mighty games.";
  }, [title]);
}
