import { useEffect, useState } from "react";
import { toDateString } from "../dates";
import { taskKey } from "../projectKey";
import type { Project, Task, TaskFields, TaskStatus } from "../shared";
import { request } from "./api";
import { filterTasks, isFiltering, NO_FILTERS, type Filters } from "./filterTasks";
import { isSortKey, SORT_OPTIONS, sortTasks, type SortKey } from "./sortTasks";
import TaskBoard from "./TaskBoard";
import TaskDialog from "./TaskDialog";
import { isUnchanged, toFields } from "./taskEdits";
import TaskFilters from "./TaskFilters";
import TaskTable from "./TaskTable";

const VIEWS = { list: "List", board: "Board" } as const;
type View = keyof typeof VIEWS;

type Props = {
  project: Project;
  createdId: number | null; // the task added last, to say so if the filters hide it
  reloadCount: number; // goes up when tasks are changed from the top bar
  onBack: () => void; // returns to the project list, on a phone
};

export default function ProjectTasks(props: Props) {
  const { project, createdId, reloadCount, onBack } = props;
  const [tasks, setTasks] = useState<Task[] | null>(null); // null until loaded
  const [error, setError] = useState("");
  const [view, setView] = useState<View>(() => (localStorage.getItem("taskView") === "board" ? "board" : "list"));

  const [detailsId, setDetailsId] = useState<number | null>(null);
  const detailsTask = tasks?.find((t) => t.id === detailsId);

  const [filters, setFilters] = useState<Filters>(NO_FILTERS);

  // The board has no status filter, as its columns already separate statuses.
  const activeFilters: Filters = view === "board" ? { ...filters, status: "all" } : filters;
  const shownTasks = tasks && filterTasks(tasks, activeFilters, toDateString(new Date()), project.key);
  const hiddenNewTask = tasks?.find((t) => t.id === createdId && !shownTasks?.includes(t));

  // How the list is ordered, remembered in the browser. The board keeps creation order.
  const [sort, setSort] = useState<SortKey>(() => {
    const saved = localStorage.getItem("taskSort");
    return isSortKey(saved) ? saved : "oldest";
  });
  const listTasks = shownTasks && sortTasks(shownTasks, sort);

  function chooseSort(next: SortKey) {
    setSort(next);
    localStorage.setItem("taskSort", next);
  }

  function chooseView(next: View) {
    setView(next);
    localStorage.setItem("taskView", next);
  }

  function loadTasks() {
    request<Task[]>("GET", `/api/projects/${project.id}/tasks`)
      .then(setTasks)
      .catch(() => setError("Could not load tasks."));
  }

  useEffect(loadTasks, [project.id, reloadCount]);

  function updateTask(taskId: number, changes: Partial<Task>) {
    setTasks((current) => current?.map((t) => (t.id === taskId ? { ...t, ...changes } : t)) ?? null);
  }

  async function changeStatus(task: Task, status: TaskStatus) {
    updateTask(task.id, { status }); // update right away, undo if saving fails
    try {
      const updated = await request<Task>("PATCH", `/api/tasks/${task.id}`, { status });
      updateTask(task.id, { updatedAt: updated.updatedAt });
      setError("");
    } catch {
      updateTask(task.id, { status: task.status });
      setError("Could not change the status.");
    }
  }

  async function renameTask(taskId: number, newTitle: string) {
    // Saving the same title again should not count as an update.
    if (tasks?.find((t) => t.id === taskId)?.title === newTitle) return true;
    try {
      const updated = await request<Task>("PATCH", `/api/tasks/${taskId}`, { title: newTitle });
      updateTask(taskId, { title: updated.title, updatedAt: updated.updatedAt });
      setError("");
      return true;
    } catch {
      setError("Could not rename the task.");
      return false;
    }
  }

  async function saveDetails(taskId: number, fields: TaskFields) {
    const task = tasks?.find((t) => t.id === taskId);
    if (task && isUnchanged(task, fields)) return true;
    try {
      const updated = await request<Task>("PATCH", `/api/tasks/${taskId}`, fields);
      updateTask(taskId, updated);
      setError("");
      return true;
    } catch {
      return false;
    }
  }

  async function deleteTask(taskId: number): Promise<boolean> {
    try {
      await request("DELETE", `/api/tasks/${taskId}`);
      setTasks((current) => current?.filter((t) => t.id !== taskId && t.parentId !== taskId) ?? null);
      setError("");
      return true;
    } catch {
      setError("Could not delete the task.");
      return false;
    }
  }

  return (
    <section aria-label={`Tasks in ${project.name}`} className="min-w-0">
      <button type="button" className="mb-3 -ml-2 rounded-md px-2 py-1 text-accent-400 hover:bg-gray-100 md:hidden" onClick={onBack}>
        ← Projects
      </button>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-semibold break-words">{project.name}</h2>
        <span className="rounded-md bg-gray-100 px-1.5 py-0.5 font-mono text-xs text-gray-600" title="Project key">
          {project.key}
        </span>
      </div>

      {error && <p className="mb-4 text-red-400">{error}</p>}

      <div role="group" aria-label="View" className="mb-3 flex items-center gap-1 border-b border-gray-200 pb-3">
        {(Object.keys(VIEWS) as View[]).map((option) => (
          <button
            key={option}
            type="button"
            className={`rounded-md px-3 py-1 text-sm ${view === option ? "bg-accent-100 font-medium" : "hover:bg-gray-100"}`}
            aria-pressed={view === option}
            onClick={() => chooseView(option)}
          >
            {VIEWS[option]}
          </button>
        ))}

        {view === "list" && (
          <label className="ml-auto flex min-w-0 items-center gap-2 text-sm whitespace-nowrap text-gray-600">
            Sort by
            <select
              className="min-w-0 rounded-md border border-gray-300 px-2 py-1 text-sm"
              value={sort}
              onChange={(e) => chooseSort(e.target.value as SortKey)}
            >
              {(Object.keys(SORT_OPTIONS) as SortKey[]).map((option) => (
                <option key={option} value={option}>
                  {SORT_OPTIONS[option]}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {tasks && tasks.length > 0 && (
        <TaskFilters filters={activeFilters} onChange={setFilters} showStatus={view === "list"} />
      )}

      {tasks?.length === 0 && <p className="mb-3 text-gray-500">No tasks yet.</p>}

      {tasks && shownTasks && tasks.length > 0 && isFiltering(activeFilters) && (
        <p role="status" className="mb-3 text-sm text-gray-600">
          {shownTasks.length === 0
            ? "No tasks match these filters."
            : `Showing ${shownTasks.length} of ${tasks.length} tasks.`}
          {hiddenNewTask && ` Your new task ${taskKey(project.key, hiddenNewTask.number)} "${hiddenNewTask.title}" is hidden by the filters.`}
        </p>
      )}

      {view === "board" && shownTasks && (
        <TaskBoard
          tasks={shownTasks}
          allTasks={tasks ?? []}
          projectKey={project.key}
          onStatusChange={changeStatus}
          onDetails={setDetailsId}
        />
      )}

      {view === "list" && listTasks && (
        <TaskTable
          tasks={listTasks}
          allTasks={tasks ?? []}
          projectKey={project.key}
          sort={sort}
          onSortChange={chooseSort}
          onStatusChange={changeStatus}
          onRename={renameTask}
          onDelete={async (taskId) => void (await deleteTask(taskId))}
          onDetails={setDetailsId}
        />
      )}

      {detailsTask && (
        <TaskDialog
          key={detailsTask.id}
          taskId={detailsTask.id}
          projectId={project.id}
          onSubtasksChanged={loadTasks}
          heading={taskKey(project.key, detailsTask.number)}
          submitLabel="Save"
          initial={toFields(detailsTask)}
          onSubmit={(fields) => saveDetails(detailsTask.id, fields)}
          onDelete={() => deleteTask(detailsTask.id)}
          onClose={() => setDetailsId(null)}
        />
      )}
    </section>
  );
}
