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
    const res = await app.inject({
      method: "POST",
      url: "/imports",
      payload: { sourcePaths: [] }
    });

    expect(res.statusCode).toBe(202);
    expect(res.json()).toHaveProperty("jobId");
  });
});
