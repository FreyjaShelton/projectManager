import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  PRIORITIES,
  TASK_STATUSES,
  type Priority,
  type TaskFields,
  type TaskStatus,
  type TemplateFields,
} from "../shared";
import { PRIORITY_LABELS, STATUS_LABELS } from "./labels";
import TemplatePicker from "./TemplatePicker";

type Props = {
  heading: string;
  submitLabel: string;
  initial: TaskFields;
  onSubmit: (fields: TaskFields) => Promise<boolean>; // false if saving failed
  onClose: () => void;
  onDelete?: () => Promise<boolean>; // adds a Delete button; false if deleting failed
  extraField?: ReactNode; // shown under the title
  allowAnother?: boolean; // adds a "Create another" checkbox
  onEditTemplate?: (templateId: number) => void; // adds the row for using and saving templates
};

const field = "mt-1 w-full rounded border border-gray-300 px-3 py-2";

// A pop-up window with everything about a task, used both to create one and to edit one.
export default function TaskDialog(props: Props) {
  const { heading, submitLabel, initial, onSubmit, onClose, onDelete, extraField, allowAnother, onEditTemplate } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const [fields, setFields] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [another, setAnother] = useState(false); // stay open for the next task?
  const [createdTitle, setCreatedTitle] = useState(""); // the task just added, when staying open
  const titleInput = useRef<HTMLInputElement>(null);
  const [template, setTemplate] = useState<TemplateFields | null>(null); // the one in use

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    titleInput.current?.focus(); // start typing the title, not choosing a template
  }, []);

  function set(changes: Partial<TaskFields>) {
    setFields((current) => ({ ...current, ...changes }));
  }

  function applyTemplate(values: TemplateFields | null) {
    setTemplate(values);
    if (values) set(values);
  }

  // Closing this way (rather than just removing it) returns focus to where you were.
  function close() {
    dialog.current?.close();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!fields.title.trim()) return;
    setSaving(true);
    setFailure("");
    setCreatedTitle("");
    const saved = await onSubmit(fields);
    setSaving(false);
    if (!saved) setFailure("Could not save the task.");
    else if (another) {
      // Start again with an empty form (or the template's), ready for the next task.
      setCreatedTitle(fields.title.trim());
      setFields({ ...initial, ...template });
      titleInput.current?.focus();
    } else close();
  }

  async function remove() {
    if (!onDelete) return;
    setSaving(true);
    setFailure("");
    const deleted = await onDelete();
    setSaving(false);
    if (deleted) close();
    else setFailure("Could not delete the task.");
  }

  return (
    // onClose also runs when Escape is pressed.
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="task-dialog-heading"
      className="m-auto w-[min(48rem,calc(100vw-2rem))] rounded-lg p-6 shadow-xl backdrop:bg-black/40"
    >
      <form onSubmit={submit} className="space-y-4">
        <h2 id="task-dialog-heading" className="pr-10 text-lg font-semibold">
          {heading}
        </h2>

        {onEditTemplate && <TemplatePicker fields={fields} onApply={applyTemplate} onEdit={onEditTemplate} />}

        <label className="block text-sm font-medium">
          Title
          <input ref={titleInput} className={field} required value={fields.title} onChange={(e) => set({ title: e.target.value })} />
        </label>

        {extraField}

        <label className="block text-sm font-medium">
          Description
          <textarea
            className={field}
            rows={12}
            value={fields.description}
            onChange={(e) => set({ description: e.target.value })}
          />
        </label>

        <div className="flex flex-wrap gap-4">
          <label className="block flex-1 text-sm font-medium">
            Status
            <select className={field} value={fields.status} onChange={(e) => set({ status: e.target.value as TaskStatus })}>
              {TASK_STATUSES.map((option) => (
                <option key={option} value={option}>
                  {STATUS_LABELS[option]}
                </option>
              ))}
            </select>
          </label>

          <label className="block flex-1 text-sm font-medium">
            Priority
            <select
              className={field}
              value={fields.priority}
              onChange={(e) => set({ priority: e.target.value as Priority })}
            >
              {PRIORITIES.map((option) => (
                <option key={option} value={option}>
                  {PRIORITY_LABELS[option]}
                </option>
              ))}
            </select>
          </label>

          <label className="block flex-1 text-sm font-medium">
            Due date
            <input
              type="date"
              className={field}
              value={fields.dueDate ?? ""}
              onChange={(e) => set({ dueDate: e.target.value || null })}
            />
          </label>
        </div>

        {failure && <p className="text-sm text-red-600">{failure}</p>}
        {createdTitle && (
          <p role="status" className="text-sm break-words text-green-700">
            Created "{createdTitle}".
          </p>
        )}

        {confirmingDelete ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <p className="flex-1 text-sm text-red-700">Delete this task? This cannot be undone.</p>
            <button
              type="button"
              className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
              disabled={saving}
              onClick={remove}
            >
              Delete task
            </button>
            <button
              type="button"
              autoFocus
              className="rounded px-4 py-2 hover:bg-gray-100"
              onClick={() => setConfirmingDelete(false)}
            >
              Keep task
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {onDelete && (
              <button
                type="button"
                className="rounded px-4 py-2 text-red-700 hover:bg-red-50"
                onClick={() => setConfirmingDelete(true)}
              >
                Delete
              </button>
            )}
            <div className="ml-auto flex items-center gap-4">
              {allowAnother && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={another} onChange={(e) => setAnother(e.target.checked)} />
                  Create another
                </label>
              )}
              <button
                className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                disabled={saving || !fields.title.trim()}
              >
                {submitLabel}
              </button>
            </div>
          </div>
        )}

        {/* Sits in the top corner, but comes last so that the title gets the cursor when the dialog opens. */}
        <button
          type="button"
          aria-label="Close"
          title="Close"
          className="absolute top-4 right-4 rounded px-2 text-2xl leading-8 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
          onClick={close}
        >
          ×
        </button>
      </form>
    </dialog>
  );
}
