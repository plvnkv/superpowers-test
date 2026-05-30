import { FastifyInstance } from "fastify";

export async function registerImportRoutes(app: FastifyInstance) {
  app.post("/imports", async (_request, reply) => {
    return reply.code(202).send({ jobId: "job-1" });
  });
}
