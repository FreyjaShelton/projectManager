import { useEffect, useState } from "react";
import { taskKey } from "../projectKey";
import type { Project, Task, TaskFields } from "../shared";
import { request } from "./api";
import TaskDialog from "./TaskDialog";
import { isUnchanged, toFields } from "./taskEdits";

type Props = {
  project?: Project; // missing while loading, or if no project has the address's key
  number: number;
  loading: boolean; // are the projects still on their way?
  onBack: (project: Project) => void; // goes to the task's project
};

// One task on a page of its own.
export default function TaskPage({ project, number, loading, onBack }: Props) {
  const [task, setTask] = useState<Task | null | undefined>(undefined); // undefined until loaded
  const [error, setError] = useState("");
  const projectId = project?.id;

  useEffect(() => {
    if (projectId === undefined) return;
    request<Task[]>("GET", `/api/projects/${projectId}/tasks`)
      .then((tasks) => setTask(tasks.find((t) => t.number === number) ?? null))
      .catch(() => setError("Could not load the task."));
  }, [projectId, number]);

  async function save(current: Task, fields: TaskFields) {
    if (isUnchanged(current, fields)) return true;
    try {
      setTask(await request<Task>("PATCH", `/api/tasks/${current.id}`, fields));
      return true;
    } catch {
      return false;
    }
  }

  async function remove(id: number) {
    try {
      await request("DELETE", `/api/tasks/${id}`);
      return true;
    } catch {
      return false;
    }
  }

  if (error) return <p className="text-red-400">{error}</p>;
  if (loading || (project && task === undefined)) return <p className="text-gray-500">Loading...</p>;
  if (!project || !task) return <p className="text-gray-500">There is no such task.</p>;

  return (
    <>
      <button type="button" className="mb-3 -ml-2 rounded-md px-2 py-1 text-accent-400 hover:bg-gray-100" onClick={() => onBack(project)}>
        ← {project.name}
      </button>
      <TaskDialog
        asPage
        taskId={task.id}
        projectId={task.projectId}
        heading={taskKey(project.key, task.number)}
        submitLabel="Save"
        initial={toFields(task)}
        onSubmit={(fields) => save(task, fields)}
        onDelete={() => remove(task.id)}
        onClose={() => onBack(project)}
      />
    </>
  );
}
