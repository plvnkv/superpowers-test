import Fastify from "fastify";
import { registerAlbumRoutes } from "./routes/albums";
import { registerImportRoutes } from "./routes/imports";
import { registerPhotoRoutes } from "./routes/photos";

export function buildServer() {
  const app = Fastify();
  app.get("/health", async () => ({ ok: true }));
  void registerAlbumRoutes(app);
  void registerImportRoutes(app);
  void registerPhotoRoutes(app);
  return app;
}
