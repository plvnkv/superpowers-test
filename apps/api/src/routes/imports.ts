import { FastifyInstance } from "fastify";
import { randomUUID } from "node:crypto";

export async function registerImportRoutes(app: FastifyInstance) {
  app.post("/imports", async (_request, reply) => {
    return reply.code(202).send({ jobId: randomUUID() });
  });
}
