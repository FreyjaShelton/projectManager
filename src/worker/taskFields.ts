import { isValidDate } from "../dates";
import { PRIORITIES, TASK_STATUSES, type Priority, type TaskFields, type TaskStatus } from "../shared";

type Result = { fields: Partial<TaskFields>; error?: never } | { error: string; fields?: never };

// Checks the task fields sent in a request, for both creating and updating.
// Fields that were not sent are left out.
export function parseTaskFields(body: unknown): Result {
  const sent = (body ?? {}) as Partial<Record<keyof TaskFields, unknown>>;
  const fields: Partial<TaskFields> = {};

  if (sent.title !== undefined) {
    const title = typeof sent.title === "string" ? sent.title.trim() : "";
    if (!title) return { error: "Title is required" };
    fields.title = title;
  }
  if (sent.status !== undefined) {
    if (!TASK_STATUSES.includes(sent.status as TaskStatus)) {
      return { error: `Status must be one of: ${TASK_STATUSES.join(", ")}` };
    }
    fields.status = sent.status as TaskStatus;
  }
  if (sent.description !== undefined) {
    if (typeof sent.description !== "string") return { error: "Description must be text" };
    fields.description = sent.description.trim();
  }
  if (sent.priority !== undefined) {
    if (!PRIORITIES.includes(sent.priority as Priority)) {
      return { error: `Priority must be one of: ${PRIORITIES.join(", ")}` };
    }
    fields.priority = sent.priority as Priority;
  }
  if (sent.dueDate !== undefined) {
    // null or an empty string means no due date.
    if (sent.dueDate === null || sent.dueDate === "") {
      fields.dueDate = null;
    } else if (typeof sent.dueDate === "string" && isValidDate(sent.dueDate)) {
      fields.dueDate = sent.dueDate;
    } else {
      return { error: "Due date must be a real date written as YYYY-MM-DD" };
    }
  }

  return { fields };
}
