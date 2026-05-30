import { FastifyInstance } from "fastify";

export async function registerAlbumRoutes(app: FastifyInstance) {
  app.get("/albums", async () => []);
}
