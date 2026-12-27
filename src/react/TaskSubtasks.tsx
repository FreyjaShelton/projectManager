import { useEffect, useState, type FormEvent } from "react";
import { taskKey } from "../projectKey";
import { TASK_STATUSES, type Task, type TaskStatus } from "../shared";
import { request } from "./api";
import { STATUS_LABELS } from "./labels";

type Props = {
  taskId: number;
  projectId: number;
  projectKey: string;
  onOpenTask: (task: string) => void;
  onChanged?: () => void; // a subtask was added or changed
};

// A task's subtasks, with a box for adding one. On a subtask it links to the parent instead.
export default function TaskSubtasks({ taskId, projectId, projectKey, onOpenTask, onChanged }: Props) {
  const [tasks, setTasks] = useState<Task[] | null>(null); // the project's, null until loaded
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    request<Task[]>("GET", `/api/projects/${projectId}/tasks`)
      .then(setTasks)
      .catch(() => setError("Could not load the subtasks."));
  }, [projectId]);

  const task = tasks?.find((t) => t.id === taskId);
  const parent = tasks?.find((t) => t.id === task?.parentId);
  const subtasks = tasks?.filter((t) => t.parentId === taskId) ?? [];
  const done = subtasks.filter((t) => t.status === "done").length;

  async function add(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    try {
      const created = await request<Task>("POST", `/api/projects/${projectId}/tasks`, { title, parentId: taskId });
      setTasks((current) => [...(current ?? []), created]);
      setTitle("");
      onChanged?.();
    } catch {
      setError("Could not add the subtask.");
    }
    setSaving(false);
  }

  async function changeStatus(id: number, status: TaskStatus) {
    setError("");
    try {
      const updated = await request<Task>("PATCH", `/api/tasks/${id}`, { status });
      setTasks((current) => current?.map((t) => (t.id === id ? updated : t)) ?? null);
      onChanged?.();
    } catch {
      setError("Could not change the status.");
    }
  }

  const link = (other: Task) => (
    <button
      type="button"
      className="min-w-0 text-left break-words hover:underline"
      onClick={() => onOpenTask(taskKey(projectKey, other.number))}
    >
      <span className="mr-2 font-mono text-xs text-gray-500">{taskKey(projectKey, other.number)}</span>
      <span className={other.status === "done" ? "text-gray-400 line-through" : ""}>{other.title}</span>
    </button>
  );

  if (parent) {
    return (
      <p className="mt-6 flex items-baseline gap-2 border-t border-gray-200 pt-4 text-sm">
        <span className="whitespace-nowrap text-gray-600">Subtask of</span>
        {link(parent)}
      </p>
    );
  }

  return (
    <section aria-labelledby="subtasks-heading" className="mt-6 border-t border-gray-200 pt-4 text-sm">
      <h3 id="subtasks-heading" className="mb-3 font-semibold">
        Subtasks
        {subtasks.length > 0 && (
          <span className="ml-2 font-normal text-gray-500">
            {done} of {subtasks.length} done
          </span>
        )}
      </h3>

      {subtasks.length > 0 && (
        <ul className="mb-3 divide-y divide-gray-200 rounded-md border border-gray-200">
          {subtasks.map((subtask) => (
            <li key={subtask.id} className="flex items-center justify-between gap-2 px-3 py-2">
              {link(subtask)}
              <select
                className="rounded-md border border-gray-200 px-2 py-1"
                aria-label={`Status of ${subtask.title}`}
                value={subtask.status}
                onChange={(e) => changeStatus(subtask.id, e.target.value as TaskStatus)}
              >
                {TASK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      )}

      {error && <p className="mb-2 text-red-400">{error}</p>}

      <form onSubmit={add} className="flex gap-2">
        <input
          className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2"
          aria-label="New subtask"
          placeholder="Add a subtask"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button
          className="rounded-md bg-accent-400 px-4 py-2 text-gray-50 hover:bg-accent-300 disabled:opacity-50"
          disabled={saving || !tasks || !title.trim()}
        >
          Add
        </button>
      </form>
    </section>
  );
}
