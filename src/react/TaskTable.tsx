import { formatDueDate, formatTimestamp, parseTimestamp, toDateString } from "../dates";
import { taskKey } from "../projectKey";
import { TASK_STATUSES, type Task, type TaskStatus } from "../shared";
import { clickToOpen } from "./clickToOpen";
import EditableName from "./EditableName";
import { STATUS_LABELS } from "./labels";
import { COLUMN_SORTS, columnDirection, nextSort, type Column, type SortKey } from "./sortTasks";
import { DueDate, ParentNote, PriorityBadge } from "./TaskMeta";

type Props = {
  tasks: Task[];
  allTasks: Task[]; // including any filtered out, to name a subtask's parent
  projectKey: string;
  sort: SortKey; // the order the tasks are already in
  onSortChange: (sort: SortKey) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onRename: (taskId: number, title: string) => Promise<boolean>;
  onDelete: (taskId: number) => Promise<void>;
  onDetails: (taskId: number) => void;
};

const COLUMNS = Object.keys(COLUMN_SORTS) as Column[];
const cell = "px-3 py-2 align-middle max-md:px-1 max-md:py-1";

// The date with its year. Hovering over it shows the time as well.
function Timestamp({ value }: { value: string }) {
  return (
    <time className="whitespace-nowrap text-gray-600" title={formatTimestamp(value)}>
      {formatDueDate(toDateString(parseTimestamp(value)))}
    </time>
  );
}

// The list view: one row for each task. Clicking a row opens the task.
export default function TaskTable(props: Props) {
  const { tasks, allTasks, projectKey, sort, onSortChange, onStatusChange, onRename, onDelete, onDetails } = props;
  if (tasks.length === 0) return null;

  return (
    // On a phone each row is stacked, and sorting is done with "Sort by" instead of the headings.
    // Wider than that, it scrolls sideways if the window is too narrow for every column.
    <div className="overflow-x-auto md:rounded-lg md:border md:border-gray-200">
      <table className="w-full text-left text-sm max-md:block">
        <thead className="max-md:hidden">
          <tr className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500">
            {COLUMNS.map((column) => {
              const direction = columnDirection(column, sort);
              return (
                <th key={column} scope="col" aria-sort={direction ?? undefined} className="font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    className={`w-full px-3 py-2 text-left hover:bg-gray-100 ${direction ? "text-gray-900" : ""}`}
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
        <tbody className="max-md:block">
          {tasks.map((task) => (
            <tr
              key={task.id}
              className="group cursor-pointer border-b border-gray-200 last:border-b-0 hover:bg-gray-50 max-md:flex max-md:flex-wrap max-md:items-center max-md:py-2"
              onClick={clickToOpen(() => onDetails(task.id))}
            >
              <td className={`${cell} w-full md:min-w-48`}>
                <EditableName
                  stacked
                  kind="task"
                  name={task.title}
                  deleteWarning={`Delete "${task.title}" and any subtasks? This cannot be undone.`}
                  onRename={(title) => onRename(task.id, title)}
                  onDelete={() => onDelete(task.id)}
                  onDetails={() => onDetails(task.id)}
                >
                  <span className="mr-2 font-mono text-xs whitespace-nowrap text-gray-500">
                    {taskKey(projectKey, task.number)}
                  </span>
                  <span className={`break-words ${task.status === "done" ? "text-gray-400 line-through" : ""}`}>
                    {task.title}
                  </span>
                  <ParentNote task={task} allTasks={allTasks} projectKey={projectKey} />                </EditableName>
              </td>
              <td className={cell}>
                <PriorityBadge priority={task.priority} />
              </td>
              <td className={`${cell} whitespace-nowrap`}>
                <span className="text-gray-500 md:hidden">Due </span>
                {task.dueDate ? <DueDate task={task} /> : <span className="text-gray-400">None</span>}
              </td>
              <td className={cell}>
                <select
                  className="rounded-md border border-gray-200 px-2 py-1"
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
              <td className={`${cell} max-md:text-xs`}>
                <span className="text-gray-500 md:hidden">Created </span>
                <Timestamp value={task.createdAt} />
              </td>
              <td className={`${cell} max-md:text-xs`}>
                <span className="text-gray-500 md:hidden">Updated </span>
                <Timestamp value={task.updatedAt} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
