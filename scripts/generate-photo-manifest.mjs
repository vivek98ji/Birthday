import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDirectory = path.join(projectRoot, "public");
const manifestPath = path.join(projectRoot, "app", "photo-manifest.json");
const imagePattern = /\.(avif|gif|jpe?g|png|webp)$/i;

const imagePaths = (await readdir(publicDirectory, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && imagePattern.test(entry.name))
  .sort((first, second) => first.name.localeCompare(second.name, undefined, { numeric: true }))
  .slice(0, 6)
  .map((entry) => `/${encodeURIComponent(entry.name)}`);

await writeFile(manifestPath, `${JSON.stringify(imagePaths, null, 2)}\n`);
console.log(`Generated photo manifest with ${imagePaths.length} photo(s).`);