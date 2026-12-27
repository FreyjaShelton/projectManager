import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { TASK_STATUSES, type Task, type TaskStatus } from "../shared";
import { clickToOpen } from "./clickToOpen";
import { STATUS_LABELS } from "./labels";
import TaskMeta, { ParentNote } from "./TaskMeta";

type Props = {
  tasks: Task[];
  projectKey: string;
  allTasks: Task[];
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onDetails: (taskId: number) => void;
};

// A task card. Clicking it, or pressing Enter on its title, opens the task. It is dragged
// by its title, with the mouse or with Space and the arrow keys.
// (dnd-kit swallows the click that ends a drag, so dropping a card opens nothing.)
function Card({ task, allTasks, projectKey, onDetails }: Pick<Props, "allTasks" | "projectKey" | "onDetails"> & { task: Task }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id });

  return (
    <li
      ref={setNodeRef}
      style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined}
      className={`cursor-pointer rounded-md border border-gray-300 bg-gray-200 p-2 hover:border-accent-400 ${
        isDragging ? "relative z-10 shadow-lg" : "shadow-sm"
      }`}
      onClick={clickToOpen(() => onDetails(task.id))}
    >
      <button
        type="button"
        data-opens-task
        className="w-full cursor-grab touch-none px-2 py-1 text-left break-words active:cursor-grabbing"
        {...attributes}
        {...listeners}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !isDragging) {
            event.preventDefault();
            onDetails(task.id);
          } else {
            listeners?.onKeyDown?.(event);
          }
        }}
      >
        <span aria-hidden="true" className="mr-2 text-gray-400">
          ⠿
        </span>
        {task.title}
      </button>
      <div className="px-2">
        <TaskMeta task={task} projectKey={projectKey} />
        <ParentNote task={task} allTasks={allTasks} projectKey={projectKey} />
      </div>
    </li>
  );
}

function Column({ status, tasks, ...card }: Pick<Props, "tasks" | "allTasks" | "projectKey" | "onDetails"> & { status: TaskStatus }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <section
      ref={setNodeRef}
      aria-label={STATUS_LABELS[status]}
      className={`min-h-40 min-w-0 rounded-md p-2 ${isOver ? "bg-accent-100" : "bg-gray-100"}`}
    >
      <h3 className="mb-2 px-1 text-sm font-semibold text-gray-600">
        {STATUS_LABELS[status]} ({tasks.length})
      </h3>
      <ul className="space-y-2">
        {tasks.map((task) => (
          <Card key={task.id} task={task} {...card} />
        ))}
      </ul>
    </section>
  );
}

export default function TaskBoard({ tasks, allTasks, projectKey, onStatusChange, onDetails }: Props) {
  const sensors = useSensors(
    // Ignore tiny movements, so a plain click is not treated as a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  function handleDragEnd({ active, over }: DragEndEvent) {
    const task = tasks.find((t) => t.id === active.id);
    const status = TASK_STATUSES.find((s) => s === over?.id);
    if (task && status && status !== task.status) onStatusChange(task, status);
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="grid gap-3 lg:grid-cols-3">
        {TASK_STATUSES.map((status) => (
          <Column
            key={status}
            status={status}
            tasks={tasks.filter((t) => t.status === status)}
            projectKey={projectKey}
            allTasks={allTasks}
            onDetails={onDetails}
          />
        ))}
      </div>
    </DndContext>
  );
}
