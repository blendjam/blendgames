import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { normalizeCatalog, publicCatalog } from "./schema.mjs";

const MAX_BACKUPS = 30;

async function writeAtomic(file, data) {
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, data);
  await rename(tmp, file);
}

/**
 * catalog.json is the source of truth. Every save also writes
 * public-catalog.json (hidden items removed), which nginx can serve as a
 * static fallback when the API is down, and a timestamped backup.
 */
export async function createStore({ dataDir, seedFiles = [] }) {
  const file = path.join(dataDir, "catalog.json");
  const publicFile = path.join(dataDir, "public-catalog.json");
  const backupDir = path.join(dataDir, "backups");
  const uploadsDir = path.join(dataDir, "uploads");
  await mkdir(backupDir, { recursive: true });
  await mkdir(uploadsDir, { recursive: true });

  let catalog;
  if (existsSync(file)) {
    catalog = normalizeCatalog(JSON.parse(await readFile(file, "utf8")));
  } else {
    const seed = seedFiles.find((f) => existsSync(f));
    catalog = normalizeCatalog(seed ? JSON.parse(await readFile(seed, "utf8")) : {});
    console.log(seed ? `Seeded catalog from ${seed}` : "Starting with an empty catalog");
    await writeAtomic(file, JSON.stringify(catalog, null, 2));
  }
  await writeAtomic(publicFile, JSON.stringify(publicCatalog(catalog)));

  let queue = Promise.resolve();

  async function persist(next) {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    if (existsSync(file)) await rename(file, path.join(backupDir, `catalog-${stamp}.json`));
    await writeAtomic(file, JSON.stringify(next, null, 2));
    await writeAtomic(publicFile, JSON.stringify(publicCatalog(next)));
    const backups = (await readdir(backupDir)).filter((f) => f.startsWith("catalog-")).sort();
    for (const old of backups.slice(0, Math.max(0, backups.length - MAX_BACKUPS))) {
      await unlink(path.join(backupDir, old)).catch(() => {});
    }
  }

  return {
    uploadsDir,
    get: () => catalog,
    getPublic: () => publicCatalog(catalog),
    /** Serialised read-modify-write. `fn` gets a deep copy and returns the next catalog. */
    update(fn) {
      const run = queue.then(async () => {
        const draft = structuredClone(catalog);
        const next = normalizeCatalog({ ...(await fn(draft)), updatedAt: new Date().toISOString() });
        await persist(next);
        catalog = next;
        return catalog;
      });
      queue = run.catch(() => {});
      return run;
    },
  };
}
