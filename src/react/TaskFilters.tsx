import { PRIORITIES, TASK_STATUSES } from "../shared";
import { isFiltering, NO_FILTERS, type Filters } from "./filterTasks";
import { PRIORITY_LABELS, STATUS_LABELS } from "./labels";

type Props = {
  filters: Filters;
  onChange: (filters: Filters) => void;
  showStatus: boolean; // the board already separates tasks by status
};

const control = "rounded-md border border-gray-300 px-2 py-1 text-sm";

export default function TaskFilters({ filters, onChange, showStatus }: Props) {
  function set(changes: Partial<Filters>) {
    onChange({ ...filters, ...changes });
  }

  return (
    <div role="search" aria-label="Filter tasks" className="mb-3 flex flex-wrap items-center gap-2">
      <input
        type="search"
        className={`${control} min-w-40 flex-1`}
        aria-label="Search tasks"
        placeholder="Search tasks"
        value={filters.search}
        onChange={(e) => set({ search: e.target.value })}
      />

      {showStatus && (
        <select
          className={control}
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => set({ status: e.target.value as Filters["status"] })}
        >
          <option value="all">Any status</option>
          <option value="unfinished">Not done</option>
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      )}

      <select
        className={control}
        aria-label="Filter by priority"
        value={filters.priority}
        onChange={(e) => set({ priority: e.target.value as Filters["priority"] })}
      >
        <option value="all">Any priority</option>
        {PRIORITIES.map((priority) => (
          <option key={priority} value={priority}>
            {PRIORITY_LABELS[priority]} priority
          </option>
        ))}
      </select>

      <select
        className={control}
        aria-label="Filter by due date"
        value={filters.due}
        onChange={(e) => set({ due: e.target.value as Filters["due"] })}
      >
        <option value="all">Any due date</option>
        <option value="overdue">Overdue</option>
        <option value="week">Due in the next 7 days</option>
        <option value="none">No due date</option>
      </select>

      {isFiltering(filters) && (
        <button type="button" className="rounded-md px-2 py-1 text-sm text-accent-400 hover:bg-accent-50" onClick={() => onChange(NO_FILTERS)}>
          Clear filters
        </button>
      )}
    </div>
  );
}
