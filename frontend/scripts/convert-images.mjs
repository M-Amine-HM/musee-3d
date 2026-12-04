// npm run images
// Prepares invention images in public/images/inventions/:
//  - every .png / .jpg / .jpeg → WebP, max 800×800 (aspect kept), named "year-short-name.webp"
//    (lowercase, dashes, no accents); the original is moved to images-src/ (not served)
//  - every .webp larger than 800×800 → resized in place
// Safe to run again: images that are already fine are left untouched.
import { mkdir, readFile, readdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))); // frontend/
const DIR = path.join(ROOT, "public", "images", "inventions");
const SRC_BACKUP = path.join(ROOT, "images-src");
sharp.cache(false); // on Windows, cached files stay locked and cannot be moved/deleted
const MAX = 800;
const QUALITY = 82;

/** "2012 CRISPR Éclair.PNG" → "2012-crispr-eclair" */
export function slug(name) {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "") // accents (é → e)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// the file is read into memory first, so the original is never locked
const toWebp = async (file) =>
  sharp(await readFile(file)).resize(MAX, MAX, { fit: "inside", withoutEnlargement: true }).webp({ quality: QUALITY });

async function main() {
  const files = await readdir(DIR).catch(() => []);
  let converted = 0;
  let resized = 0;
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const full = path.join(DIR, file);
    const base = slug(path.basename(file, path.extname(file)));
    if (!/^\d{4}-/.test(base)) console.warn(`⚠ ${file}: le nom devrait commencer par l'année (ex. 2012-crispr)`);

    if ([".png", ".jpg", ".jpeg"].includes(ext)) {
      const out = path.join(DIR, `${base}.webp`);
      await (await toWebp(full)).toFile(out);
      await mkdir(SRC_BACKUP, { recursive: true });
      await rename(full, path.join(SRC_BACKUP, file));
      console.log(`✓ ${file} → ${path.basename(out)} (original déplacé dans images-src/)`);
      converted++;
    } else if (ext === ".webp") {
      const { width, height } = await sharp(await readFile(full)).metadata();
      const target = path.join(DIR, `${base}.webp`);
      if (width > MAX || height > MAX) {
        const tmp = `${full}.tmp`;
        await (await toWebp(full)).toFile(tmp);
        await rm(full);
        await rename(tmp, target);
        console.log(`✓ ${file} ${width}×${height} → ${path.basename(target)} (redimensionné)`);
        resized++;
      } else if (target !== full) {
        await rename(full, target);
        console.log(`✓ ${file} renommé → ${path.basename(target)}`);
      }
    }
  }
  console.log(`Terminé : ${converted} converti(s), ${resized} redimensionné(s), dossier ${path.relative(ROOT, DIR)}`);
}

// run only from the command line (importing slug() doesn't convert anything)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
