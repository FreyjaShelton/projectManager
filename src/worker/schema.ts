import { sql } from "drizzle-orm";
import { blob, index, integer, sqliteTable, text, uniqueIndex, type AnySQLiteColumn } from "drizzle-orm/sqlite-core";
import { PRIORITIES, TASK_STATUSES } from "../shared";

export const projects = sqliteTable(
  "projects",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    // The short code that starts each task's identifier, such as "JAP" in "JAP-3".
    key: text("key").notNull().default(""),
    // The highest task number handed out so far. It never goes down, so the number
    // of a deleted task is not used again.
    lastTaskNumber: integer("last_task_number").notNull().default(0),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [uniqueIndex("projects_key_unique").on(table.key)],
);

export const tasks = sqliteTable(
  "tasks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    // 1, 2, 3... within a project. Set by a database trigger when a task is added
    // (see migrations/0003), so never set it yourself.
    number: integer("number").notNull().default(0),
    // The task this is a subtask of. Subtasks are one level deep and are deleted with their parent.
    parentId: integer("parent_id").references((): AnySQLiteColumn => tasks.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    status: text("status", { enum: TASK_STATUSES }).notNull().default("todo"),
    description: text("description").notNull().default(""),
    priority: text("priority", { enum: PRIORITIES }).notNull().default("medium"),
    dueDate: text("due_date"), // "YYYY-MM-DD", or empty if there is none
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    // When the task last changed. A database trigger copies created_at into it for a new
    // task (see migrations/0004), and $onUpdate sets it on every change made through Drizzle.
    updatedAt: text("updated_at")
      .notNull()
      .default("")
      .$onUpdate(() => sql`CURRENT_TIMESTAMP`),
  },
  // Also lets one project's tasks be listed without scanning every task, as D1 counts rows read.
  (table) => [
    uniqueIndex("tasks_project_number_unique").on(table.projectId, table.number),
    index("tasks_parent_index").on(table.parentId),
  ],
);

// Saved starting points for new tasks. They are shared by all projects.
export const taskTemplates = sqliteTable(
  "task_templates",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(), // what you pick it by
    title: text("title").notNull().default(""),
    description: text("description").notNull().default(""),
    priority: text("priority", { enum: PRIORITIES }).notNull().default("medium"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [uniqueIndex("task_templates_name_unique").on(table.name)],
);

export const comments = sqliteTable(
  "comments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    taskId: integer("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("comments_task_index").on(table.taskId)],
);

// Pictures pasted into descriptions, which refer to them by address: /api/images/1.
export const images = sqliteTable("images", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  type: text("type").notNull(), // such as "image/png"
  data: blob("data").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
