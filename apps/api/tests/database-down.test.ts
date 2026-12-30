// Port 1 is never listening, so every query fails to connect.
process.env.DATABASE_URL = "postgresql://nobody@127.0.0.1:1/none";
process.env.JWT_SECRET = "test-only-secret";

import request from "supertest";
import { isDatabaseDown } from "../src/middleware/errorHandler";

it("answers 503 with a clear message when the database is unreachable", async () => {
  const app = (await import("../src/app")).default;
  const res = await request(app).post("/api/auth/login").send({ email: "a@test.dev", password: "whatever" });
  expect(res.status).toBe(503);
  expect(res.body.error.code).toBe("DATABASE_UNAVAILABLE");
});

it("recognises a missing Supabase project but not ordinary errors", () => {
  expect(isDatabaseDown(new Error("(ENOTFOUND) tenant/user postgres.x not found"))).toBe(true);
  expect(isDatabaseDown(new Error("Unique constraint failed"))).toBe(false);
});
