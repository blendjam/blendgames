import { ClockCountdownIcon, DownloadSimpleIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { useRef } from "react";
import { useAdmin } from "./admin-context";
import { api } from "./api";

export default function BackupTab() {
  const { catalog, run, toast } = useAdmin();
  const file = useRef<HTMLInputElement>(null);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(catalog, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `blendjam-catalog-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const restore = async (f: File) => {
    let data: unknown;
    try {
      data = JSON.parse(await f.text());
    } catch {
      return toast("That file isn't valid JSON.", "error");
    }
    const d = data as { games?: unknown[]; artworks?: unknown[] } | unknown[];
    const games = Array.isArray(d) ? d.length : d.games?.length ?? 0;
    const art = Array.isArray(d) ? 0 : d.artworks?.length ?? 0;
    if (!confirm(`Replace everything with this backup (${games} games, ${art} artworks)? The current catalog is kept as a server backup.`)) return;
    await run(() => api.restore(data), "Catalog restored");
  };

  return (
    <div>
      <h1 className="text-4xl font-bold">Backup</h1>
      <p className="mt-1 text-ink/60">Your catalog lives on the server as one JSON file. Every save also keeps an automatic copy (the last 30).</p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="rounded-[24px] bg-white p-6 shadow-[0_6px_0_0_var(--color-royal-100)]">
          <DownloadSimpleIcon weight="duotone" size={40} className="text-royal-500" aria-hidden />
          <h2 className="mt-3 text-2xl font-bold">Download</h2>
          <p className="mt-1 text-ink/60">
            Save the full catalog ({catalog.games.length} games, {catalog.artworks.length} artworks). Copy it to <code className="rounded bg-royal-50 px-1">public/catalog.json</code>{" "}
            in the repo to refresh the offline fallback.
          </p>
          <button className="btn mt-5" onClick={exportJson}>
            <DownloadSimpleIcon weight="bold" aria-hidden /> Download JSON
          </button>
        </section>

        <section className="rounded-[24px] bg-white p-6 shadow-[0_6px_0_0_var(--color-royal-100)]">
          <UploadSimpleIcon weight="duotone" size={40} className="text-jam" aria-hidden />
          <h2 className="mt-3 text-2xl font-bold">Restore</h2>
          <p className="mt-1 text-ink/60">Upload a downloaded backup, or an old games.json, to replace the catalog.</p>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) restore(f);
            }}
          />
          <button className="btn btn-jam mt-5" onClick={() => file.current?.click()}>
            <UploadSimpleIcon weight="bold" aria-hidden /> Restore from file
          </button>
        </section>
      </div>

      <p className="mt-6 flex items-center gap-2 text-sm text-ink/50">
        <ClockCountdownIcon aria-hidden /> Last saved {new Date(catalog.updatedAt).toLocaleString()}
      </p>
    </div>
  );
}
