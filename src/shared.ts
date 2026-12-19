// Types and constants used by both the API and the React page.

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const PRIORITIES = ["low", "medium", "high"] as const;

export type Priority = (typeof PRIORITIES)[number];

export type Project = { id: number; name: string; key: string; createdAt: string };

export type Task = {
  id: number;
  projectId: number;
  parentId: number | null; // set on a subtask
  number: number; // counts up within the project: the 3 in "JAP-3"
  title: string;
  status: TaskStatus;
  description: string;
  priority: Priority;
  dueDate: string | null; // "YYYY-MM-DD"
  createdAt: string; // UTC, "YYYY-MM-DD HH:MM:SS"
  updatedAt: string; // the same format
};

// The parts of a task that you fill in.
export type TaskFields = Pick<Task, "title" | "status" | "description" | "priority" | "dueDate">;

export type TaskTemplate = {
  id: number;
  name: string;
  title: string; // may be empty
  description: string;
  priority: Priority;
  createdAt: string;
};

// The parts of a new task that a template fills in.
export type TemplateFields = Pick<TaskTemplate, "title" | "description" | "priority">;

export type Comment = {
  id: number;
  taskId: number;
  body: string;
  createdAt: string; // UTC, "YYYY-MM-DD HH:MM:SS"
};

// SVG is left out, as it can carry scripts.
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];

// D1 holds at most 2 MB in a row.
export const MAX_IMAGE_BYTES = 1_500_000;
