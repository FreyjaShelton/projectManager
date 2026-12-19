import { formatDueDate, isOverdue, toDateString } from "../dates";
import { taskKey } from "../projectKey";
import type { Priority, Task } from "../shared";
import { PRIORITY_LABELS } from "./labels";

const PRIORITY_STYLES: Record<Priority, string> = {
  low: "bg-gray-100 text-gray-600",
  medium: "bg-amber-100 text-amber-800",
  high: "bg-red-100 text-red-800",
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`rounded-md px-1.5 py-0.5 text-xs ${PRIORITY_STYLES[priority]}`}>{PRIORITY_LABELS[priority]}</span>;
}

// The task's due date, in red if it has passed and the task is not done.
export function DueDate({ task }: { task: Task }) {
  if (!task.dueDate) return null;
  const overdue = task.status !== "done" && isOverdue(task.dueDate, toDateString(new Date()));

  return (
    <span className={overdue ? "font-semibold text-red-400" : "text-gray-600"} title={overdue ? "Overdue" : undefined}>
      {formatDueDate(task.dueDate)}
    </span>
  );
}

// The identifier, priority and due date, shown under a card's title.
export default function TaskMeta({ task, projectKey }: { task: Task; projectKey: string }) {
  return (
    <div className="text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-gray-500">{taskKey(projectKey, task.number)}</span>
        <PriorityBadge priority={task.priority} />
        {task.dueDate && (
          <span className="text-gray-600">
            Due <DueDate task={task} />
          </span>
        )}
      </div>
    </div>
  );
}

// Says which task a subtask belongs to. Shows nothing for other tasks.
export function ParentNote({ task, allTasks, projectKey }: { task: Task; allTasks: Task[]; projectKey: string }) {
  const parent = allTasks.find((t) => t.id === task.parentId);
  if (!parent) return null;
  return <span className="ml-2 text-xs whitespace-nowrap text-gray-500">↳ {taskKey(projectKey, parent.number)}</span>;
}
