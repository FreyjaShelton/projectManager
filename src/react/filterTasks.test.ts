import { describe, expect, it } from "vitest";
import type { Task } from "../shared";
import { filterTasks, isFiltering, NO_FILTERS, type Filters } from "./filterTasks";

const TODAY = "2026-12-28";

function task(title: string, changes: Partial<Task> = {}): Task {
  return {
    id: 0,
    projectId: 1,
    number: 0,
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
  task("late", { dueDate: "2026-12-27", priority: "high" }),
  task("late but finished", { dueDate: "2026-12-27", status: "done" }),
  task("today", { dueDate: "2026-12-28", status: "in_progress" }),
  task("in a week", { dueDate: "2027-01-04", description: "Call the Plumber" }),
  task("in eight days", { dueDate: "2027-01-05" }),
  task("undated"),
];

function titles(filters: Partial<Filters>) {
  return filterTasks(tasks, { ...NO_FILTERS, ...filters }, TODAY, "JAP").map((t) => t.title);
}

describe("filterTasks", () => {
  it("keeps everything when no filter is set", () => {
    expect(titles({})).toHaveLength(tasks.length);
  });

  it("searches titles and descriptions, ignoring case and outer spaces", () => {
    expect(titles({ search: "  LATE " })).toEqual(["late", "late but finished"]);
    expect(titles({ search: "plumber" })).toEqual(["in a week"]);
  });

  it("searches by identifier", () => {
    const numbered = [task("first", { number: 1 }), task("second", { number: 2 })];
    const found = filterTasks(numbered, { ...NO_FILTERS, search: "jap-2" }, TODAY, "JAP");
    expect(found.map((t) => t.title)).toEqual(["second"]);
  });

  it("filters by status, including everything not yet done", () => {
    expect(titles({ status: "done" })).toEqual(["late but finished"]);
    expect(titles({ status: "unfinished" })).not.toContain("late but finished");
    expect(titles({ status: "unfinished" })).toHaveLength(tasks.length - 1);
  });

  it("filters by priority", () => {
    expect(titles({ priority: "high" })).toEqual(["late"]);
  });

  it("finds overdue, upcoming and undated tasks, across a year end", () => {
    expect(titles({ due: "overdue" })).toEqual(["late"]);
    expect(titles({ due: "week" })).toEqual(["today", "in a week"]);
    expect(titles({ due: "none" })).toEqual(["undated"]);
  });

  it("requires every filter to match", () => {
    expect(titles({ due: "week", status: "in_progress" })).toEqual(["today"]);
    expect(titles({ search: "undated", priority: "high" })).toEqual([]);
  });
});

describe("isFiltering", () => {
  it("is false only when nothing is set", () => {
    expect(isFiltering(NO_FILTERS)).toBe(false);
    expect(isFiltering({ ...NO_FILTERS, search: "  " })).toBe(false);
    expect(isFiltering({ ...NO_FILTERS, due: "none" })).toBe(true);
  });
});
