import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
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
  (table) => [uniqueIndex("tasks_project_number_unique").on(table.projectId, table.number)],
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
