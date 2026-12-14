import { addDays, isOverdue } from "../dates";
import { taskKey } from "../projectKey";
import type { Priority, Task, TaskStatus } from "../shared";

export type Filters = {
  search: string;
  status: TaskStatus | "unfinished" | "all";
  priority: Priority | "all";
  due: "overdue" | "week" | "none" | "all";
};

export const NO_FILTERS: Filters = { search: "", status: "all", priority: "all", due: "all" };

export function isFiltering(filters: Filters): boolean {
  return (
    filters.search.trim() !== "" || filters.status !== "all" || filters.priority !== "all" || filters.due !== "all"
  );
}

function matchesStatus(task: Task, status: Filters["status"]): boolean {
  if (status === "all") return true;
  if (status === "unfinished") return task.status !== "done";
  return task.status === status;
}

// "Overdue" and "next 7 days" are about work still to do, so finished tasks are left out.
function matchesDue(task: Task, due: Filters["due"], today: string): boolean {
  if (due === "all") return true;
  if (due === "none") return task.dueDate === null;
  if (task.dueDate === null || task.status === "done") return false;
  if (due === "overdue") return isOverdue(task.dueDate, today);
  return task.dueDate >= today && task.dueDate <= addDays(today, 7);
}

// Looks in the identifier, title and description. The search must already be in lower case.
export function matchesSearch(task: Task, search: string, projectKey: string): boolean {
  return `${taskKey(projectKey, task.number)}\n${task.title}\n${task.description}`.toLowerCase().includes(search);
}

// The tasks that pass every filter.
export function filterTasks(tasks: Task[], filters: Filters, today: string, projectKey: string): Task[] {
  const search = filters.search.trim().toLowerCase();
  return tasks.filter(
    (task) =>
      matchesSearch(task, search, projectKey) &&
      matchesStatus(task, filters.status) &&
      (filters.priority === "all" || task.priority === filters.priority) &&
      matchesDue(task, filters.due, today),
  );
}
