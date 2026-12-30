/**
 * Runs the real API against a throwaway database.
 * Set TEST_DATABASE_URL to run it; it never falls back to DATABASE_URL, so it cannot touch real data.
 */
const testDb = process.env.TEST_DATABASE_URL;
if (testDb) process.env.DATABASE_URL = testDb;
process.env.JWT_SECRET = "test-only-secret";

import request from "supertest";
import type { Express } from "express";
import type { PrismaClient } from "@prisma/client";

(testDb ? describe : describe.skip)("API", () => {
  let app: Express;
  let prisma: PrismaClient;
  let tokenFor: (user: { id: string; role: string }) => string;
  const tag = `t${Date.now()}`;
  const ids: Record<string, string> = {};
  const tokens: Record<string, string> = {};
  const as = (who: string) => ({ Authorization: `Bearer ${tokens[who]}` });
  const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();

  const driveBody = (extra: object = {}) => ({
    companyId: ids.company,
    title: `${tag} Engineer`,
    description: "Build things",
    location: "Pune",
    compensation: "8 LPA",
    jobType: "Full-time",
    openings: 2,
    applicationDeadline: inDays(5),
    allowedBranches: ["Computer Science"],
    allowedGraduationYears: [2027],
    minCgpa: 7,
    requiredSkills: [`${tag} React`],
    ...extra,
  });

  beforeAll(async () => {
    app = (await import("../src/app")).default;
    prisma = (await import("../src/lib/prisma")).default;
    tokenFor = (await import("../src/utils/jwt")).generateToken;

    for (const [name, role] of [["admin", "ADMIN"], ["editor", "EDITOR"]] as const) {
      const user = await prisma.user.create({ data: { email: `${tag}-${name}@test.dev`, passwordHash: "x", role } });
      ids[name] = user.id;
      tokens[name] = tokenFor({ id: user.id, role });
    }
    for (const name of ["asha", "ravi"]) {
      const res = await request(app)
        .post("/api/auth/register")
        .send({ email: `${tag}-${name}@test.dev`, password: "first-pass-1", fullName: name });
      expect(res.status).toBe(201);
      ids[name] = res.body.user.id;
      tokens[name] = res.body.token;
    }
    await prisma.studentProfile.update({
      where: { userId: ids.asha },
      data: {
        branch: "Computer Science",
        cgpa: 8,
        graduationYear: 2027,
        resumes: { create: { fileUrl: "/r.pdf", fileName: "r.pdf" } },
        // Different case from the drive's requirement on purpose
        studentSkills: { create: { skill: { create: { name: `${tag} react` } } } },
      },
    });
    const company = await request(app).post("/api/companies").set(as("admin")).send({ name: `${tag} Co` });
    expect(company.status).toBe(201);
    ids.company = company.body.id;
  });

  afterAll(() => prisma?.$disconnect());

  it("rejects missing tokens and students on staff routes", async () => {
    expect((await request(app).get("/api/drives")).status).toBe(401);
    expect((await request(app).get("/api/students").set(as("asha"))).status).toBe(403);
    expect((await request(app).post("/api/drives").set(as("asha")).send(driveBody())).status).toBe(403);
  });

  it("validates new drives and companies", async () => {
    const past = await request(app).post("/api/drives").set(as("admin")).send(driveBody({ applicationDeadline: inDays(-1) }));
    expect(past.status).toBe(400);
    expect((await request(app).post("/api/companies").set(as("admin")).send({ name: "" })).status).toBe(400);
  });

  it("hides draft drives from students until they are opened", async () => {
    const draft = await request(app).post("/api/drives").set(as("editor")).send(driveBody({ status: "DRAFT" }));
    expect(draft.status).toBe(201);
    ids.drive = draft.body.id;

    expect((await request(app).get(`/api/drives/${ids.drive}`).set(as("asha"))).status).toBe(404);
    expect((await request(app).get(`/api/drives/${ids.drive}/eligibility`).set(as("asha"))).status).toBe(404);

    await request(app).patch(`/api/drives/${ids.drive}/status`).set(as("editor")).send({ status: "OPEN" }).expect(200);
    const find = async (who: string) =>
      (await request(app).get("/api/drives").set(as(who))).body.find((d: any) => d.id === ids.drive);
    expect(await find("asha")).toMatchObject({ isEligible: true, hasApplied: false });
    expect(await find("ravi")).toMatchObject({ isEligible: false });
  });

  it("lets an eligible student apply exactly once", async () => {
    const apply = (who: string) => request(app).post(`/api/applications/drive/${ids.drive}/apply`).set(as(who));
    expect((await apply("ravi")).status).toBe(400);
    const both = await Promise.all([apply("asha"), apply("asha")]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
    ids.application = both.find((r) => r.status === 201)!.body.id;
    expect((await request(app).get(`/api/applications/${ids.application}`).set(as("ravi"))).status).toBe(403);
  });

  it("only lets admins move an application, and notifies once", async () => {
    const move = (who: string) =>
      request(app).patch(`/api/applications/${ids.application}/status`).set(as(who)).send({ status: "SELECTED" });
    expect((await move("editor")).status).toBe(403);
    expect((await move("admin")).status).toBe(200);
    expect((await move("admin")).status).toBe(200);
    expect(await prisma.notification.count({ where: { recipientId: ids.asha, type: "STATUS_CHANGE" } })).toBe(1);

    const dashboard = await request(app).get("/api/dashboard/student").set(as("asha"));
    expect(dashboard.body).toMatchObject({ offers: 1, activeApplications: 0 });
  });

  it("does not let a user read-mark someone else's notification", async () => {
    const note = await prisma.notification.findFirstOrThrow({ where: { recipientId: ids.asha, isRead: false } });
    expect((await request(app).patch(`/api/notifications/${note.id}/read`).set(as("ravi"))).status).toBe(404);
    const before = (await request(app).get("/api/notifications/unread-count").set(as("asha"))).body.count;
    expect((await request(app).patch(`/api/notifications/${note.id}/read`).set(as("asha"))).status).toBe(200);
    expect((await request(app).get("/api/notifications/unread-count").set(as("asha"))).body.count).toBe(before - 1);
  });

  it("changes a password only with the current one", async () => {
    const change = (currentPassword: string) =>
      request(app).post("/api/auth/change-password").set(as("ravi")).send({ currentPassword, newPassword: "second-pass-2" });
    expect((await change("wrong")).status).toBe(400);
    expect((await change("first-pass-1")).status).toBe(200);
    const login = (password: string) =>
      request(app).post("/api/auth/login").send({ email: `${tag}-ravi@test.dev`, password });
    expect((await login("first-pass-1")).status).toBe(401);
    expect((await login("second-pass-2")).status).toBe(200);
  });

  it("answers malformed JSON with 400", async () => {
    const res = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{oops");
    expect(res.status).toBe(400);
  });
});
