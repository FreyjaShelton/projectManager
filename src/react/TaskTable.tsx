import { formatTimestamp } from "../dates";
import { taskKey } from "../projectKey";
import { TASK_STATUSES, type Task, type TaskStatus } from "../shared";
import { clickToOpen } from "./clickToOpen";
import EditableName from "./EditableName";
import { STATUS_LABELS } from "./labels";
import { COLUMN_SORTS, columnDirection, nextSort, type Column, type SortKey } from "./sortTasks";
import { DueDate, PriorityBadge } from "./TaskMeta";

type Props = {
  tasks: Task[];
  projectKey: string;
  sort: SortKey; // the order the tasks are already in
  onSortChange: (sort: SortKey) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onRename: (taskId: number, title: string) => Promise<boolean>;
  onDelete: (taskId: number) => Promise<void>;
  onDetails: (taskId: number) => void;
};

const COLUMNS = Object.keys(COLUMN_SORTS) as Column[];
const cell = "px-2 py-3 align-top";

// The date with its year, and the time.
function Timestamp({ value }: { value: string }) {
  return <time className="whitespace-nowrap text-gray-600">{formatTimestamp(value)}</time>;
}

// The list view: one row for each task. Clicking a row opens the task.
export default function TaskTable(props: Props) {
  const { tasks, projectKey, sort, onSortChange, onStatusChange, onRename, onDelete, onDetails } = props;
  if (tasks.length === 0) return null;

  return (
    // Scrolls sideways if the window is too narrow for every column.
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-gray-300 text-xs text-gray-500">
            {COLUMNS.map((column) => {
              const direction = columnDirection(column, sort);
              return (
                <th key={column} scope="col" aria-sort={direction ?? undefined} className="font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    className={`w-full px-2 py-2 text-left hover:bg-gray-100 ${direction ? "text-gray-900" : ""}`}
                    title={`Sort by ${column.toLowerCase()}`}
                    onClick={() => onSortChange(nextSort(column, sort))}
                  >
                    {column}
                    {/* Keeps its width when empty, so the columns do not shift. */}
                    <span aria-hidden="true" className="inline-block w-3 pl-1">
                      {direction === "ascending" ? "↑" : direction === "descending" ? "↓" : ""}
                    </span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr
              key={task.id}
              className="cursor-pointer border-b border-gray-200 hover:bg-gray-50"
              onClick={clickToOpen(() => onDetails(task.id))}
            >
              <td className={`${cell} w-full min-w-48`}>
                <EditableName
                  stacked
                  kind="task"
                  name={task.title}
                  deleteWarning={`Delete "${task.title}"? This cannot be undone.`}
                  onRename={(title) => onRename(task.id, title)}
                  onDelete={() => onDelete(task.id)}
                  onDetails={() => onDetails(task.id)}
                >
                  <span className="mr-2 font-mono text-xs whitespace-nowrap text-gray-500">
                    {taskKey(projectKey, task.number)}
                  </span>
                  <span className={`break-words ${task.status === "done" ? "text-gray-400 line-through" : ""}`}>
                    {task.title}
                  </span>                </EditableName>
              </td>
              <td className={cell}>
                <PriorityBadge priority={task.priority} />
              </td>
              <td className={`${cell} whitespace-nowrap`}>
                {task.dueDate ? <DueDate task={task} /> : <span className="text-gray-400">None</span>}
              </td>
              <td className={cell}>
                <select
                  className="rounded border border-gray-300 px-1 py-1"
                  aria-label={`Status of ${task.title}`}
                  value={task.status}
                  onChange={(e) => onStatusChange(task, e.target.value as TaskStatus)}
                >
                  {TASK_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </td>
              <td className={cell}>
                <Timestamp value={task.createdAt} />
              </td>
              <td className={cell}>
                <Timestamp value={task.updatedAt} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
