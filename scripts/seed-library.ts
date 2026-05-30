import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const TINY_JPEG_BASE64 =
  "/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAkGBxAQEBAPEA8QDw8PDw8QDw8PDw8QFREWFhURFRUYHSggGBolGxUVITEhJSkrLi4uFx8zODMsNygtLisBCgoKDg0OGxAQGy0mICYtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLf/AABEIAAEAAQMBIgACEQEDEQH/xAAXAAADAQAAAAAAAAAAAAAAAAAAAQID/8QAFhEBAQEAAAAAAAAAAAAAAAAAAAER/9oADAMBAAIQAxAAAAHlAAf/xAAVEAEBAAAAAAAAAAAAAAAAAAABEP/aAAgBAQABPwA1/8QAFhEBAQEAAAAAAAAAAAAAAAAAABEh/9oACAEDAQE/AT//xAAVEQEBAAAAAAAAAAAAAAAAAAABEP/aAAgBAgEBPwE5/8QAFBABAAAAAAAAAAAAAAAAAAAAEP/aAAgBAQAGPwJf/8QAFBABAAAAAAAAAAAAAAAAAAAAEP/aAAgBAQABPyFf/9k=";

async function main() {
  const root = path.resolve("tmp/seed-library");
  await mkdir(root, { recursive: true });
  const tinyJpeg = Buffer.from(TINY_JPEG_BASE64, "base64");

  for (let i = 0; i < 5000; i += 1) {
    const file = path.join(root, `photo-${i}.jpg`);
    await writeFile(file, tinyJpeg);
  }

  console.log("seeded 5000 files", root);
}

void main();
