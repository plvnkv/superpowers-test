import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

async function main() {
  const root = path.resolve("tmp/seed-library");
  await mkdir(root, { recursive: true });

  for (let i = 0; i < 5000; i += 1) {
    const file = path.join(root, `photo-${i}.jpg`);
    await writeFile(file, "seed");
  }

  console.log("seeded 5000 files", root);
}

void main();
