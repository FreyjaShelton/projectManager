import { useState, type FormEvent } from "react";
import { PRIORITIES, type Priority, type TaskTemplate, type TemplateFields } from "../shared";
import { request } from "./api";
import { PRIORITY_LABELS } from "./labels";
import RichTextEditor from "./RichTextEditor";

type Draft = TemplateFields & { name: string };

const BLANK: Draft = { name: "", title: "", description: "", priority: "medium" };

const field = "mt-1 w-full rounded-md border border-gray-300 px-3 py-2";

type Props = {
  templates: TaskTemplate[] | null; // null until loaded
  selected: number | "new" | null;
  onSaved: (template: TaskTemplate) => void;
  onDeleted: (id: number) => void;
  onBack: () => void; // returns to the sidebar, on a phone
};

// Creating, changing and deleting task templates. The list of them is in the sidebar.
export default function TemplatesPage({ templates, selected, onSaved, onDeleted, onBack }: Props) {
  const template = templates?.find((t) => t.id === selected);

  if (selected !== "new" && !template) {
    return <p className="text-gray-500">{templates?.length === 0 ? "No templates yet." : "Select a template to edit it."}</p>;
  }

  return (
    <div className="min-w-0">
      <button type="button" className="mb-3 -ml-2 rounded-md px-2 py-1 text-accent-400 hover:bg-gray-100 md:hidden" onClick={onBack}>
        ← Templates
      </button>
      {/* The key gives each template a fresh form. */}
      <TemplateForm
        key={selected}
        template={template}
        takenNames={(templates ?? []).map((t) => t.name)}
        onSaved={onSaved}
        onDeleted={onDeleted}
      />
    </div>
  );
}

type FormProps = {
  template?: TaskTemplate; // missing when making a new one
  takenNames: string[];
  onSaved: (template: TaskTemplate) => void;
  onDeleted: (id: number) => void;
};

function TemplateForm({ template, takenNames, onSaved, onDeleted }: FormProps) {
  const [draft, setDraft] = useState<Draft>(template ?? BLANK);
  const [status, setStatus] = useState<"" | "saving" | "saved">("");
  const [error, setError] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const original = template ?? BLANK;
  const changed = (Object.keys(BLANK) as (keyof Draft)[]).some((name) => draft[name] !== original[name]);

  function set(changes: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...changes }));
    setStatus("");
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) return setError("Give the template a name.");
    // Creating under a used name would replace that template, so stop here.
    if (!template && takenNames.includes(name)) return setError(`There is already a template called ${name}`);

    const { title, description, priority } = draft;
    const values = { name, title, description, priority };
    setStatus("saving");
    setError("");
    try {
      const result = template
        ? await request<TaskTemplate>("PATCH", `/api/templates/${template.id}`, values)
        : await request<TaskTemplate>("POST", "/api/templates", values);
      setDraft(result);
      setStatus("saved");
      onSaved(result);
    } catch (problem) {
      setStatus("");
      setError(`Could not save the template. ${problem instanceof Error ? problem.message : ""}`);
    }
  }

  async function remove() {
    if (!template) return;
    try {
      await request("DELETE", `/api/templates/${template.id}`);
      onDeleted(template.id);
    } catch {
      setError("Could not delete the template.");
    }
  }

  return (
    <form onSubmit={save} className="min-w-0 max-w-3xl space-y-4">
      <label className="block text-sm font-medium">
        Template name
        <input
          className={field}
          required
          autoFocus={!template}
          value={draft.name}
          onChange={(e) => set({ name: e.target.value })}
        />
      </label>

      <label className="block text-sm font-medium">
        Task title
        <input
          className={field}
          placeholder="Optional, such as Bug:"
          value={draft.title}
          onChange={(e) => set({ title: e.target.value })}
        />
      </label>

      <label className="block text-sm font-medium">
        Priority
        <select className={field} value={draft.priority} onChange={(e) => set({ priority: e.target.value as Priority })}>
          {PRIORITIES.map((option) => (
            <option key={option} value={option}>
              {PRIORITY_LABELS[option]}
            </option>
          ))}
        </select>
      </label>

      <RichTextEditor
        label="Description"
        className="h-96"
        value={draft.description}
        onChange={(description) => set({ description })}
      />

      {error && <p className="text-sm text-red-400">{error}</p>}

      {confirmingDelete ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-0 flex-1 break-words text-red-400">Delete the template "{template?.name}"?</p>
          <button type="button" className="rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700" onClick={remove}>
            Delete template
          </button>
          <button
            type="button"
            autoFocus
            className="rounded-md px-4 py-2 hover:bg-gray-100"
            onClick={() => setConfirmingDelete(false)}
          >
            Keep it
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {template && (
            <button
              type="button"
              className="rounded-md px-4 py-2 text-red-400 hover:bg-red-50"
              onClick={() => setConfirmingDelete(true)}
            >
              Delete
            </button>
          )}
          <p role="status" className="ml-auto text-sm text-gray-500">
            {changed ? "Unsaved changes" : status === "saved" ? "Saved" : ""}
          </p>
          <button
            className="rounded-md bg-accent-400 px-4 py-2 text-gray-50 hover:bg-accent-300 disabled:opacity-50"
            disabled={status === "saving" || !changed}
          >
            Save
          </button>
        </div>
      )}
    </form>
  );
}
