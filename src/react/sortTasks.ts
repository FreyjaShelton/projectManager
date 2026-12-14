import { PRIORITIES, TASK_STATUSES, type Task } from "../shared";

export const SORT_OPTIONS = {
  oldest: "Oldest first",
  newest: "Newest first",
  updated: "Recently updated",
  updatedReverse: "Least recently updated",
  title: "Title, A to Z",
  titleReverse: "Title, Z to A",
  due: "Due date, soonest first",
  dueReverse: "Due date, latest first",
  priority: "Priority, high to low",
  priorityReverse: "Priority, low to high",
  status: "Status, To do first",
  statusReverse: "Status, Done first",
} as const;

export type SortKey = keyof typeof SORT_OPTIONS;

export function isSortKey(value: unknown): value is SortKey {
  return typeof value === "string" && Object.hasOwn(SORT_OPTIONS, value);
}

type Compare = (a: Task, b: Task) => number;

const byTitle: Compare = (a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" });

// PRIORITIES runs from low to high.
const byPriority: Compare = (a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority);

const byStatus: Compare = (a, b) => TASK_STATUSES.indexOf(a.status) - TASK_STATUSES.indexOf(b.status);

// Tasks with no due date go last, whichever way the dates run.
function byDueDate(direction: 1 | -1): Compare {
  return (a, b) => {
    if (a.dueDate === b.dueDate) return 0;
    if (a.dueDate === null) return 1;
    if (b.dueDate === null) return -1;
    return a.dueDate < b.dueDate ? -direction : direction;
  };
}

// IDs count up as tasks are created, so they give the order of creation.
const COMPARE: Record<SortKey, Compare> = {
  oldest: (a, b) => a.id - b.id,
  newest: (a, b) => b.id - a.id,
  // Timestamps are written so that text order is time order.
  updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
  updatedReverse: (a, b) => a.updatedAt.localeCompare(b.updatedAt),
  title: byTitle,
  titleReverse: (a, b) => byTitle(b, a),
  due: byDueDate(1),
  dueReverse: byDueDate(-1),
  priority: (a, b) => byPriority(b, a),
  priorityReverse: byPriority,
  status: byStatus,
  statusReverse: (a, b) => byStatus(b, a),
};

// The two orders each table column switches between: the first click gives the first one.
export const COLUMN_SORTS = {
  Name: ["title", "titleReverse"],
  Priority: ["priority", "priorityReverse"],
  "Due date": ["due", "dueReverse"],
  Status: ["status", "statusReverse"],
  Created: ["oldest", "newest"],
  Updated: ["updated", "updatedReverse"],
} as const satisfies Record<string, readonly [SortKey, SortKey]>;

export type Column = keyof typeof COLUMN_SORTS;

// The order to use after a column's header is clicked.
export function nextSort(column: Column, current: SortKey): SortKey {
  const [first, second] = COLUMN_SORTS[column];
  return current === first ? second : first;
}

// Orders that run from the largest, latest or last value down.
const DESCENDING: SortKey[] = ["newest", "updated", "titleReverse", "priority", "dueReverse", "statusReverse"];

// How a column is sorted at the moment, or null if the table is sorted by another one.
export function columnDirection(column: Column, current: SortKey): "ascending" | "descending" | null {
  if (!(COLUMN_SORTS[column] as readonly SortKey[]).includes(current)) return null;
  return DESCENDING.includes(current) ? "descending" : "ascending";
}

// A sorted copy. Tasks that tie stay in the order they were created.
export function sortTasks(tasks: Task[], sort: SortKey): Task[] {
  return [...tasks].sort((a, b) => COMPARE[sort](a, b) || a.id - b.id);
}
