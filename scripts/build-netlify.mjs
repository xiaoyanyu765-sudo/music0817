import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const output = join(root, "netlify-dist");
const source = join(root, "netlify-static");
const publicDir = join(root, "public");

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(source, output, { recursive: true });

for (const asset of ["Kamnh.mp3", "poster.webp", "stage-loop.mp4", "favicon.svg"]) {
  await cp(join(publicDir, asset), join(output, asset));
}
