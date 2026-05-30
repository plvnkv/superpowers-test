import { describe, expect, it } from "vitest";
import { buildServer } from "../../src/server";

describe("api routes", () => {
  it("returns albums array response", async () => {
    const app = buildServer();
    const res = await app.inject({ method: "GET", url: "/albums" });

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.json())).toBe(true);
  });

  it("starts an import job with 202 and job id", async () => {
    const app = buildServer();
    const first = await app.inject({
      method: "POST",
      url: "/imports",
      payload: { sourcePaths: [] }
    });
    const second = await app.inject({
      method: "POST",
      url: "/imports",
      payload: { sourcePaths: [] }
    });

    expect(first.statusCode).toBe(202);
    expect(second.statusCode).toBe(202);

    const firstBody = first.json() as { jobId: string };
    const secondBody = second.json() as { jobId: string };

    expect(firstBody.jobId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    expect(secondBody.jobId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    expect(firstBody.jobId).not.toBe(secondBody.jobId);
  });
});
