import { describe, expect, it } from "vitest";
import app from "./index";

// These requests are rejected before the database is touched, so none is needed.
function send(method: string, path: string, body: unknown) {
  return app.request(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/projects", () => {
  it("rejects a blank name", async () => {
    const res = await send("POST", "/api/projects", { name: "   " });
    expect(res.status).toBe(400);
  });
});

describe("POST /api/projects/:projectId/tasks", () => {
  it("rejects a blank title", async () => {
    const res = await send("POST", "/api/projects/1/tasks", { title: "   " });
    expect(res.status).toBe(400);
  });

  it("requires a title even when other fields are sent", async () => {
    const res = await send("POST", "/api/projects/1/tasks", { priority: "high" });
    expect(res.status).toBe(400);
  });

  it("checks the other fields too", async () => {
    for (const extra of [{ status: "blocked" }, { priority: "urgent" }, { dueDate: "2026-02-30" }]) {
      const res = await send("POST", "/api/projects/1/tasks", { title: "A task", ...extra });
      expect(res.status, JSON.stringify(extra)).toBe(400);
    }
  });
});

describe("PATCH /api/tasks/:taskId", () => {
  it("rejects an unknown status", async () => {
    const res = await send("PATCH", "/api/tasks/1", { status: "blocked" });
    expect(res.status).toBe(400);
  });

  it("returns 404 for an ID that is not a number", async () => {
    const res = await send("PATCH", "/api/tasks/abc", { status: "done" });
    expect(res.status).toBe(404);
  });
});

describe("renaming", () => {
  it("rejects a blank project name", async () => {
    const res = await send("PATCH", "/api/projects/1", { name: " " });
    expect(res.status).toBe(400);
  });

  it("rejects a blank task title", async () => {
    const res = await send("PATCH", "/api/tasks/1", { title: " " });
    expect(res.status).toBe(400);
  });

  it("rejects a task update with nothing to change", async () => {
    const res = await send("PATCH", "/api/tasks/1", {});
    expect(res.status).toBe(400);
  });
});

describe("deleting", () => {
  it("returns 404 for an ID that is not a number", async () => {
    expect((await app.request("/api/projects/abc", { method: "DELETE" })).status).toBe(404);
    expect((await app.request("/api/tasks/abc", { method: "DELETE" })).status).toBe(404);
  });
});

describe("task details", () => {
  it("rejects a priority, due date or description that is not valid", async () => {
    for (const body of [{ priority: "urgent" }, { dueDate: "2026-02-30" }, { dueDate: 5 }, { description: null }]) {
      const res = await send("PATCH", "/api/tasks/1", body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
  });
});

describe("project keys", () => {
  it("rejects a key that does not follow the rule", async () => {
    expect((await send("POST", "/api/projects", { name: "Trip", key: "J" })).status).toBe(400);
    expect((await send("PATCH", "/api/projects/1", { key: "JA-P" })).status).toBe(400);
  });

  it("rejects a project update with nothing to change", async () => {
    expect((await send("PATCH", "/api/projects/1", {})).status).toBe(400);
  });
});
