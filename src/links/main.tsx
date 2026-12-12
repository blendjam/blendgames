// links.blendjam.net: its own small entry (links.html), so the page behind the bio link loads fast.
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "../index.css";
import { loadCatalog, type Catalog } from "@/lib/catalog";
import { Mascot } from "@/components/ui/Brand";
import { LinkPageView } from "./LinkPageView";

function LinksApp() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadCatalog().then(setCatalog, (err) => {
      console.error("Unable to load the links", err);
      setFailed(true);
    });
  }, []);

  useEffect(() => {
    if (catalog) document.title = `${catalog.linkPage.title} · links`;
  }, [catalog]);

  if (catalog) return <LinkPageView page={catalog.linkPage} socials={catalog.site.socials} />;
  return (
    <div className="grid min-h-dvh place-items-center bg-royal-600 px-6 text-center">
      <div>
        <Mascot hop className="mx-auto h-28 w-auto" />
        {failed && (
          <p className="font-display mt-6 text-xl font-bold">
            The links are napping. Find everything at{" "}
            <a className="text-sun underline" href="https://blendjam.net/">
              blendjam.net
            </a>
          </p>
        )}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LinksApp />
  </StrictMode>,
);
