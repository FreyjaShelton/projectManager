import { and, asc, eq, ne } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { Hono } from "hono";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "../shared";
import { isValidKey, KEY_RULE, normalizeKey, suggestKey } from "../projectKey";
import { comments, projects, tasks, taskTemplates } from "./schema";
import { parseTaskFields } from "./taskFields";

const app = new Hono<{ Bindings: Env }>().basePath("/api");

// Returns the ID as a positive whole number, or null if the URL holds anything else.
function parseId(value: string): number | null {
  return /^[1-9]\d*$/.test(value) ? Number(value) : null;
}

async function projectExists(db: D1Database, id: number) {
  const [row] = await drizzle(db).select({ id: projects.id }).from(projects).where(eq(projects.id, id));
  return Boolean(row);
}

app.get("/projects", async (c) => {
  const rows = await drizzle(c.env.DB).select().from(projects).orderBy(asc(projects.id));
  return c.json(rows);
});

app.post("/projects", async (c) => {
  const body = await c.req.json<{ name?: unknown; key?: unknown } | null>().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) return c.json({ error: "Name is required" }, 400);

  // The key is optional: one is made from the name if none is sent.
  const chosen = typeof body?.key === "string" ? normalizeKey(body.key) : "";
  if (chosen && !isValidKey(chosen)) return c.json({ error: KEY_RULE }, 400);

  const db = drizzle(c.env.DB);
  const taken = (await db.select({ key: projects.key }).from(projects)).map((row) => row.key);
  if (chosen && taken.includes(chosen)) return c.json({ error: `The key ${chosen} is already used` }, 409);

  const [created] = await db
    .insert(projects)
    .values({ name, key: chosen || suggestKey(name, taken) })
    .returning();
  return c.json(created, 201);
});

// Changes a project's name, key or both.
app.patch("/projects/:projectId", async (c) => {
  const body = await c.req.json<{ name?: unknown; key?: unknown } | null>().catch(() => null);
  const changes: { name?: string; key?: string } = {};

  if (body?.name !== undefined) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) return c.json({ error: "Name is required" }, 400);
    changes.name = name;
  }
  if (body?.key !== undefined) {
    const key = typeof body.key === "string" ? normalizeKey(body.key) : "";
    if (!isValidKey(key)) return c.json({ error: KEY_RULE }, 400);
    changes.key = key;
  }
  if (Object.keys(changes).length === 0) return c.json({ error: "Nothing to change" }, 400);

  const projectId = parseId(c.req.param("projectId"));
  if (!projectId) return c.json({ error: "Project not found" }, 404);

  const db = drizzle(c.env.DB);
  if (changes.key) {
    const [other] = await db
      .select({ id: projects.id })
      .from(projects)
      .where(and(eq(projects.key, changes.key), ne(projects.id, projectId)));
    if (other) return c.json({ error: `The key ${changes.key} is already used` }, 409);
  }

  const [updated] = await db.update(projects).set(changes).where(eq(projects.id, projectId)).returning();
  if (!updated) return c.json({ error: "Project not found" }, 404);
  return c.json(updated);
});

// The database deletes the project's tasks along with it (see schema.ts).
app.delete("/projects/:projectId", async (c) => {
  const projectId = parseId(c.req.param("projectId"));
  if (!projectId) return c.json({ error: "Project not found" }, 404);

  const [deleted] = await drizzle(c.env.DB).delete(projects).where(eq(projects.id, projectId)).returning();
  if (!deleted) return c.json({ error: "Project not found" }, 404);
  return c.body(null, 204);
});

// Every project's tasks, for searching across all of them.
app.get("/tasks", async (c) => {
  const rows = await drizzle(c.env.DB).select().from(tasks).orderBy(asc(tasks.id));
  return c.json(rows);
});

app.get("/projects/:projectId/tasks", async (c) => {
  const projectId = parseId(c.req.param("projectId"));
  if (!projectId || !(await projectExists(c.env.DB, projectId))) {
    return c.json({ error: "Project not found" }, 404);
  }

  const rows = await drizzle(c.env.DB)
    .select()
    .from(tasks)
    .where(eq(tasks.projectId, projectId))
    .orderBy(asc(tasks.id));
  return c.json(rows);
});

app.post("/projects/:projectId/tasks", async (c) => {
  const body = await c.req.json<{ parentId?: unknown } | null>().catch(() => null);
  const { fields, error } = parseTaskFields(body);
  if (error !== undefined) return c.json({ error }, 400);
  const { title, ...rest } = fields;
  if (!title) return c.json({ error: "Title is required" }, 400);

  const projectId = parseId(c.req.param("projectId"));
  if (!projectId || !(await projectExists(c.env.DB, projectId))) {
    return c.json({ error: "Project not found" }, 404);
  }

  // Anything not sent gets the default set in schema.ts.
  const db = drizzle(c.env.DB);
  // A subtask's parent must be in the same project, and not a subtask itself.
  const parentId = body?.parentId ?? null;
  if (parentId !== null) {
    const [parent] =
      typeof parentId === "number"
        ? await db.select().from(tasks).where(and(eq(tasks.id, parentId), eq(tasks.projectId, projectId)))
        : [];
    if (!parent || parent.parentId !== null) return c.json({ error: "That task cannot have this subtask" }, 400);
  }

  const [{ id }] = await db
    .insert(tasks)
    .values({ ...rest, title, projectId, parentId: parentId as number | null })
    .returning({ id: tasks.id });
  // Read it back, as the trigger gives the task its number just after it is inserted.
  const [created] = await db.select().from(tasks).where(eq(tasks.id, id));
  return c.json(created, 201);
});

app.patch("/tasks/:taskId", async (c) => {
  const { fields, error } = parseTaskFields(await c.req.json().catch(() => null));
  if (error !== undefined) return c.json({ error }, 400);
  if (Object.keys(fields).length === 0) return c.json({ error: "Nothing to change" }, 400);

  const taskId = parseId(c.req.param("taskId"));
  if (!taskId) return c.json({ error: "Task not found" }, 404);

  const [updated] = await drizzle(c.env.DB).update(tasks).set(fields).where(eq(tasks.id, taskId)).returning();
  if (!updated) return c.json({ error: "Task not found" }, 404);
  return c.json(updated);
});

app.delete("/tasks/:taskId", async (c) => {
  const taskId = parseId(c.req.param("taskId"));
  if (!taskId) return c.json({ error: "Task not found" }, 404);

  const [deleted] = await drizzle(c.env.DB).delete(tasks).where(eq(tasks.id, taskId)).returning();
  if (!deleted) return c.json({ error: "Task not found" }, 404);
  return c.body(null, 204);
});

// A task's comments, oldest first. They are deleted along with their task (see schema.ts).
app.get("/tasks/:taskId/comments", async (c) => {
  const taskId = parseId(c.req.param("taskId"));
  if (!taskId) return c.json({ error: "Task not found" }, 404);

  const rows = await drizzle(c.env.DB).select().from(comments).where(eq(comments.taskId, taskId)).orderBy(asc(comments.id));
  return c.json(rows);
});

app.post("/tasks/:taskId/comments", async (c) => {
  const body = await c.req.json<{ body?: unknown } | null>().catch(() => null);
  const text = typeof body?.body === "string" ? body.body.trim() : "";
  if (!text) return c.json({ error: "Comment is required" }, 400);

  const db = drizzle(c.env.DB);
  const taskId = parseId(c.req.param("taskId"));
  const [task] = taskId ? await db.select({ id: tasks.id }).from(tasks).where(eq(tasks.id, taskId)) : [];
  if (!task) return c.json({ error: "Task not found" }, 404);

  const [created] = await db.insert(comments).values({ taskId: task.id, body: text }).returning();
  return c.json(created, 201);
});

app.delete("/comments/:commentId", async (c) => {
  const commentId = parseId(c.req.param("commentId"));
  if (!commentId) return c.json({ error: "Comment not found" }, 404);

  const [deleted] = await drizzle(c.env.DB).delete(comments).where(eq(comments.id, commentId)).returning();
  if (!deleted) return c.json({ error: "Comment not found" }, 404);
  return c.body(null, 204);
});

// The request body is the image itself. These two use D1 directly, as Drizzle's
// binary columns need Node's Buffer, which Workers do not have by default.
app.post("/images", async (c) => {
  const type = c.req.header("Content-Type") ?? "";
  if (!IMAGE_TYPES.includes(type)) return c.json({ error: "That kind of image is not supported" }, 415);

  const data = await c.req.arrayBuffer();
  if (data.byteLength === 0) return c.json({ error: "The image is empty" }, 400);
  if (data.byteLength > MAX_IMAGE_BYTES) return c.json({ error: "The image is too large" }, 413);

  const row = await c.env.DB.prepare("INSERT INTO images (type, data) VALUES (?, ?) RETURNING id")
    .bind(type, data)
    .first<{ id: number }>();
  return c.json({ url: `/api/images/${row!.id}` }, 201);
});

app.get("/images/:imageId", async (c) => {
  const imageId = parseId(c.req.param("imageId"));
  const row = imageId
    ? await c.env.DB.prepare("SELECT type, data FROM images WHERE id = ?")
        .bind(imageId)
        .first<{ type: string; data: number[] }>()
    : null;
  if (!row) return c.json({ error: "Image not found" }, 404);

  return c.body(new Uint8Array(row.data), 200, {
    "Content-Type": row.type,
    "Cache-Control": "private, max-age=31536000, immutable", // an image never changes
    "X-Content-Type-Options": "nosniff",
  });
});

app.get("/templates", async (c) => {
  const rows = await drizzle(c.env.DB).select().from(taskTemplates).orderBy(asc(taskTemplates.name));
  return c.json(rows);
});

// Checks a template sent in a request.
function parseTemplate(body: Record<string, unknown> | null) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) return { error: "Name is required" };

  // Unlike a task, a template may have no title.
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const { fields, error } = parseTaskFields({ description: body?.description, priority: body?.priority });
  if (error !== undefined) return { error };

  const values = { title, description: fields.description ?? "", priority: fields.priority ?? ("medium" as const) };
  return { name, values };
}

// Saving under a name that is already used replaces that template.
app.post("/templates", async (c) => {
  const { name, values, error } = parseTemplate(await c.req.json<Record<string, unknown> | null>().catch(() => null));
  if (error !== undefined) return c.json({ error }, 400);

  const [saved] = await drizzle(c.env.DB)
    .insert(taskTemplates)
    .values({ name, ...values })
    .onConflictDoUpdate({ target: taskTemplates.name, set: values })
    .returning();
  return c.json(saved, 201);
});

// Changes one template, which may include renaming it.
app.patch("/templates/:templateId", async (c) => {
  const { name, values, error } = parseTemplate(await c.req.json<Record<string, unknown> | null>().catch(() => null));
  if (error !== undefined) return c.json({ error }, 400);

  const templateId = parseId(c.req.param("templateId"));
  if (!templateId) return c.json({ error: "Template not found" }, 404);

  const db = drizzle(c.env.DB);
  const [other] = await db
    .select({ id: taskTemplates.id })
    .from(taskTemplates)
    .where(and(eq(taskTemplates.name, name), ne(taskTemplates.id, templateId)));
  if (other) return c.json({ error: `There is already a template called ${name}` }, 409);

  const [updated] = await db
    .update(taskTemplates)
    .set({ name, ...values })
    .where(eq(taskTemplates.id, templateId))
    .returning();
  if (!updated) return c.json({ error: "Template not found" }, 404);
  return c.json(updated);
});

app.delete("/templates/:templateId", async (c) => {
  const templateId = parseId(c.req.param("templateId"));
  if (!templateId) return c.json({ error: "Template not found" }, 404);

  const [deleted] = await drizzle(c.env.DB).delete(taskTemplates).where(eq(taskTemplates.id, templateId)).returning();
  if (!deleted) return c.json({ error: "Template not found" }, 404);
  return c.body(null, 204);
});

export default app;
