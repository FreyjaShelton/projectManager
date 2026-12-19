import type { Task, TaskFields } from "../shared";

// The parts of a task that the pop-up can change.
export function toFields({ title, status, description, priority, dueDate }: Task): TaskFields {
  return { title, status, description, priority, dueDate };
}

// Pressing Save without changing anything should not count as an update.
export function isUnchanged(task: TaskFields, fields: TaskFields): boolean {
  return (Object.keys(fields) as (keyof TaskFields)[]).every((name) => fields[name] === task[name]);
}
