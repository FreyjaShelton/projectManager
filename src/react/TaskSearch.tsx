import { useState } from "react";
import { taskKey } from "../projectKey";
import type { Project, Task } from "../shared";
import { request } from "./api";
import { matchesSearch } from "./filterTasks";
import { STATUS_LABELS } from "./labels";

type Props = {
  projects: Project[];
  onOpen: (task: Task) => void;
};

// The search box at the top, which looks through the tasks of every project.
export default function TaskSearch({ projects, onOpen }: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false); // are the results showing?
  const [tasks, setTasks] = useState<Task[] | null>(null); // null until loaded
  const [failed, setFailed] = useState(false);

  // Fetched again each time you return to the box, so the results are up to date.
  function load() {
    setOpen(true);
    request<Task[]>("GET", "/api/tasks")
      .then((loaded) => {
        setTasks(loaded);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }

  const search = query.trim().toLowerCase();
  const results = (tasks ?? []).flatMap((task) => {
    const project = projects.find((p) => p.id === task.projectId);
    return project && matchesSearch(task, search, project.key) ? [{ task, project }] : [];
  });

  function choose(task: Task) {
    setOpen(false);
    onOpen(task);
  }

  return (
    <div
      // On a phone the results are as wide as the whole row, not just the box.
      className="min-w-0 flex-1 sm:relative"
      // Hides the results once you move somewhere else on the page.
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <input
        type="search"
        className="w-full rounded-md border border-gray-300 px-3 py-2"
        aria-label="Search all tasks"
        placeholder="Search all tasks"
        value={query}
        onFocus={load}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        // Enter opens the first result.
        onKeyDown={(e) => {
          if (e.key === "Enter" && search && results[0]) choose(results[0].task);
        }}
      />

      {open && search !== "" && (
        <div
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-96 overflow-y-auto rounded-md border border-gray-200 bg-gray-50 shadow-lg"
          // Keeps the cursor in the box while a result is being clicked.
          onMouseDown={(e) => e.preventDefault()}
        >
          {failed ? (
            <p className="px-3 py-2 text-sm text-red-400">Could not search the tasks.</p>
          ) : tasks === null ? (
            <p className="px-3 py-2 text-sm text-gray-500">Searching...</p>
          ) : results.length === 0 ? (
            <p className="px-3 py-2 text-sm text-gray-500">No tasks match.</p>
          ) : (
            <ul>
              {results.map(({ task, project }) => (
                <li key={task.id}>
                  <button
                    type="button"
                    className="flex w-full flex-wrap items-baseline gap-x-2 px-3 py-2 text-left text-sm hover:bg-gray-100 sm:flex-nowrap"
                    onClick={() => choose(task)}
                  >
                    <span className="font-mono text-xs whitespace-nowrap text-gray-500">
                      {taskKey(project.key, task.number)}
                    </span>
                    <span
                      className={`order-first min-w-0 basis-full break-words sm:order-none sm:flex-1 sm:truncate ${task.status === "done" ? "text-gray-400 line-through" : ""}`}
                    >
                      {task.title}
                    </span>
                    <span className="max-w-40 truncate text-xs text-gray-500">{project.name}</span>
                    <span className="text-xs whitespace-nowrap text-gray-500">{STATUS_LABELS[task.status]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
