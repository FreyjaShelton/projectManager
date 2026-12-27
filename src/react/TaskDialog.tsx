import { useEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import {
  PRIORITIES,
  TASK_STATUSES,
  type Priority,
  type TaskFields,
  type TaskStatus,
  type TaskTemplate,
  type TemplateFields,
} from "../shared";
import { PRIORITY_LABELS, STATUS_LABELS } from "./labels";
import ApplyTemplate from "./ApplyTemplate";
import { addTemplate, isUnchanged, type AppliedTemplate } from "./taskEdits";
import TemplatePicker from "./TemplatePicker";
import RichTextEditor from "./RichTextEditor";
import TaskComments from "./TaskComments";
import TaskSubtasks from "./TaskSubtasks";

type Props = {
  heading: string;
  taskId?: number; // shows the task's comments; missing for a new task
  asPage?: boolean;
  projectId?: number; // the project the task is in, or is going into
  onSubtasksChanged?: () => void;
  submitLabel: string;
  initial: TaskFields;
  onSubmit: (fields: TaskFields) => Promise<boolean>; // false if saving failed
  onClose: () => void;
  onDelete?: () => Promise<boolean>; // adds a Delete button; false if deleting failed
  extraField?: ReactNode; // shown under the title
  allowAnother?: boolean; // adds a "Create another" checkbox
  onEditTemplate?: (templateId: number) => void; // adds the row for using and saving templates
};

const field = "mt-1 w-full rounded-md border border-gray-300 px-3 py-2";

// Everything about a task, used to create one and to edit one. It is a pop-up window,
// or with asPage, part of a page.
export default function TaskDialog(props: Props) {
  const { heading, taskId, asPage, projectId, onSubtasksChanged, submitLabel, initial, onSubmit, onClose, onDelete, extraField, allowAnother, onEditTemplate } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const [fields, setFields] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [another, setAnother] = useState(false); // stay open for the next task?
  const [createdTitle, setCreatedTitle] = useState(""); // the task just added, when staying open
  const [savedNote, setSavedNote] = useState(false); // on a page, which stays open
  const titleInput = useRef<HTMLInputElement>(null);
  const [template, setTemplate] = useState<TemplateFields | null>(null); // the one in use
  // Added to an existing task and not saved yet, so another one can take its place.
  const [added, setAdded] = useState<(AppliedTemplate & { name: string }) | null>(null);

  useEffect(() => {
    if (!dialog.current) return; // a page is left as it is
    if (!dialog.current.open) dialog.current.showModal();
    titleInput.current?.focus(); // start typing the title, not choosing a template
  }, []);

  function set(changes: Partial<TaskFields>) {
    setSavedNote(false);
    setFields((current) => ({ ...current, ...changes }));
  }

  function applyTemplate(values: TemplateFields | null) {
    setTemplate(values);
    if (values) set(values);
  }

  function addToTask(chosen: TaskTemplate) {
    set(addTemplate(fields, chosen, added));
    setAdded({ template: chosen, before: added?.before ?? fields, name: chosen.name });
  }

  // Closing this way (rather than just removing it) returns focus to where you were.
  function close() {
    dialog.current?.close();
  }

  // Goes to a task's page, saving any changes first.
  async function openTask(task: string) {
    if (!isUnchanged(initial, fields)) {
      if (!fields.title.trim()) return setFailure("Give the task a title.");
      if (!(await onSubmit(fields))) return setFailure("Could not save the task.");
    }
    close();
    location.hash = `task/${task}`;
  }

  // A plain click on "Open as page". Other clicks, such as Ctrl+click to open a
  // new tab, are left to the browser.
  function openPage(event: MouseEvent) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void openTask(heading);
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
    } else if (asPage) {
      setAdded(null); // what is saved is now the task's own
      setSavedNote(true);
    } else close();
  }

  async function remove() {
    if (!onDelete) return;
    setSaving(true);
    setFailure("");
    const deleted = await onDelete();
    setSaving(false);
    if (deleted && asPage) onClose();
    else if (deleted) close();
    else setFailure("Could not delete the task.");
  }

  const content = (
    <>
      <form onSubmit={submit} className="space-y-4">
        <div className="flex flex-wrap items-baseline gap-3 pr-10">
          <h2 id="task-dialog-heading" className="text-lg font-semibold">
            {heading}
          </h2>
          {taskId !== undefined && !asPage && (
            <a
              href={`#task/${heading}`}
              aria-label="Open as page"
              title="Open as page"
              className="self-center rounded-md border border-gray-200 bg-gray-50 p-1.5 text-gray-900 hover:bg-gray-100"
              onClick={openPage}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" />
              </svg>
            </a>
          )}
        </div>

        {onEditTemplate && <TemplatePicker fields={fields} onApply={applyTemplate} onEdit={onEditTemplate} />}
        {taskId !== undefined && <ApplyTemplate applied={added?.name} onApply={addToTask} />}

        <label className="block text-sm font-medium">
          Title
          <input ref={titleInput} className={field} required value={fields.title} onChange={(e) => set({ title: e.target.value })} />
        </label>

        {extraField}

        <RichTextEditor
          label="Description"
          projectId={projectId}
          onOpenTask={taskId === undefined ? undefined : openTask}
          className="h-40 md:h-72"
          value={fields.description}
          onChange={(description) => set({ description })}
        />

        <div className="grid grid-cols-2 gap-4 sm:flex sm:flex-wrap">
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

          <label className="col-span-2 block flex-1 text-sm font-medium">
            Due date
            <input
              type="date"
              className={field}
              value={fields.dueDate ?? ""}
              onChange={(e) => set({ dueDate: e.target.value || null })}
            />
          </label>
        </div>

        {failure && <p className="text-sm text-red-400">{failure}</p>}
        {savedNote && (
          <p role="status" className="text-sm text-green-400">
            Saved.
          </p>
        )}
        {createdTitle && (
          <p role="status" className="text-sm break-words text-green-400">
            Created "{createdTitle}".
          </p>
        )}

        {confirmingDelete ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <p className="flex-1 text-sm text-red-400">Delete this task and any subtasks? This cannot be undone.</p>
            <button
              type="button"
              className="rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
              disabled={saving}
              onClick={remove}
            >
              Delete task
            </button>
            <button
              type="button"
              autoFocus
              className="rounded-md px-4 py-2 hover:bg-gray-100"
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
                className="rounded-md px-4 py-2 text-red-400 hover:bg-red-50"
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
                className="rounded-md bg-accent-400 px-4 py-2 text-gray-50 hover:bg-accent-300 disabled:opacity-50"
                disabled={saving || !fields.title.trim()}
              >
                {submitLabel}
              </button>
            </div>
          </div>
        )}

        {!asPage && (
          <>
            {/* Sits in the top corner, but comes last so that the title gets the cursor when the dialog opens. */}
            <button
              type="button"
              aria-label="Close"
              title="Close"
              className="absolute top-4 right-4 rounded-md px-2 text-2xl leading-8 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
              onClick={close}
            >
              ×
            </button>
          </>
        )}
      </form>

      {/* Outside the form, as subtasks and comments are saved on their own. */}
      {taskId !== undefined && projectId !== undefined && (
        <TaskSubtasks
          taskId={taskId}
          projectId={projectId}
          projectKey={heading.split("-")[0]}
          onOpenTask={openTask}
          onChanged={onSubtasksChanged}
        />
      )}
      {taskId !== undefined && <TaskComments taskId={taskId} projectId={projectId} onOpenTask={openTask} />}
    </>
  );

  if (asPage) return <div className="max-w-3xl">{content}</div>;

  return (
    // onClose also runs when Escape is pressed.
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="task-dialog-heading"
      className="m-auto w-[min(48rem,calc(100vw-2rem))] rounded-lg p-6 shadow-xl backdrop:bg-black/70"
    >
      {content}
    </dialog>
  );
}
