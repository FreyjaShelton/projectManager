import { describe, expect, it } from "vitest";
import type { Task } from "../shared";
import { columnDirection, isSortKey, nextSort, sortTasks, type SortKey } from "./sortTasks";

function task(id: number, title: string, changes: Partial<Task> = {}): Task {
  return {
    id,
    projectId: 1,
    number: id,
    title,
    status: "todo",
    description: "",
    priority: "medium",
    dueDate: null,
    createdAt: "",
    updatedAt: "",
    parentId: null,
    ...changes,
  };
}

const tasks = [
  task(1, "Step 10", { priority: "low", dueDate: "2027-01-05", status: "done" }),
  task(2, "step 2", { priority: "high" }),
  task(3, "Apples", { dueDate: "2026-12-20", status: "in_progress" }),
  task(4, "bananas"),
];

function ids(sort: SortKey) {
  return sortTasks(tasks, sort).map((t) => t.id);
}

describe("sortTasks", () => {
  it("sorts by order of creation", () => {
    expect(ids("oldest")).toEqual([1, 2, 3, 4]);
    expect(ids("newest")).toEqual([4, 3, 2, 1]);
  });

  it("sorts by when a task was last updated", () => {
    const changed = [
      task(1, "a", { updatedAt: "2026-12-02 09:00:00" }),
      task(2, "b", { updatedAt: "2026-12-10 09:00:00" }),
      task(3, "c", { updatedAt: "2026-12-01 09:00:00" }),
    ];
    expect(sortTasks(changed, "updated").map((t) => t.id)).toEqual([2, 1, 3]);
    expect(sortTasks(changed, "updatedReverse").map((t) => t.id)).toEqual([3, 1, 2]);
  });

  it("sorts titles ignoring capitals, with 2 before 10", () => {
    expect(ids("title")).toEqual([3, 4, 2, 1]);
    expect(ids("titleReverse")).toEqual([1, 2, 4, 3]);
  });

  it("puts undated tasks last in both date directions", () => {
    expect(ids("due")).toEqual([3, 1, 2, 4]);
    expect(ids("dueReverse")).toEqual([1, 3, 2, 4]);
  });

  it("sorts by priority, keeping ties in creation order", () => {
    expect(ids("priority")).toEqual([2, 3, 4, 1]);
    expect(ids("priorityReverse")).toEqual([1, 3, 4, 2]);
  });

  it("sorts by status from To do to Done", () => {
    expect(ids("status")).toEqual([2, 4, 3, 1]);
    expect(ids("statusReverse")).toEqual([1, 3, 2, 4]);
  });

  it("leaves the original list alone", () => {
    sortTasks(tasks, "title");
    expect(tasks.map((t) => t.id)).toEqual([1, 2, 3, 4]);
  });
});

describe("column headers", () => {
  it("switches between two orders on repeated clicks", () => {
    expect(nextSort("Name", "oldest")).toBe("title");
    expect(nextSort("Name", "title")).toBe("titleReverse");
    expect(nextSort("Name", "titleReverse")).toBe("title");
  });

  it("reports which way the sorted column runs", () => {
    expect(columnDirection("Priority", "priority")).toBe("descending");
    expect(columnDirection("Due date", "due")).toBe("ascending");
    expect(columnDirection("Name", "due")).toBeNull();
    expect(columnDirection("Created", "newest")).toBe("descending");
  });
});

describe("isSortKey", () => {
  it("accepts only known options", () => {
    expect(isSortKey("due")).toBe(true);
    for (const value of ["size", "toString", null]) expect(isSortKey(value)).toBe(false);
  });
});
