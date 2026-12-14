import { useEffect, useState, type FormEvent } from "react";
import { PRIORITIES, type Priority, type TaskTemplate, type TemplateFields } from "../shared";
import { request } from "./api";
import { PRIORITY_LABELS } from "./labels";

type Draft = TemplateFields & { name: string };

const BLANK: Draft = { name: "", title: "", description: "", priority: "medium" };

const field = "mt-1 w-full rounded border border-gray-300 px-3 py-2";

const byName = (a: TaskTemplate, b: TaskTemplate) => a.name.localeCompare(b.name);

// The page for creating, changing and deleting task templates.
export default function TemplatesPage({ openRequest }: { openRequest: { id: number } | null }) {
  const [templates, setTemplates] = useState<TaskTemplate[] | null>(null); // null until loaded
  const [selected, setSelected] = useState<number | "new" | null>(null);
  const [error, setError] = useState("");

  const template = templates?.find((t) => t.id === selected);

  useEffect(() => {
    request<TaskTemplate[]>("GET", "/api/templates")
      .then(setTemplates)
      .catch(() => setError("Could not load templates."));
  }, []);

  // Opens the template asked for from the "new task" pop-up.
  useEffect(() => {
    if (openRequest) setSelected(openRequest.id);
  }, [openRequest]);

  function saved(result: TaskTemplate) {
    setTemplates((current) => [...(current ?? []).filter((t) => t.id !== result.id), result].sort(byName));
    setSelected(result.id);
  }

  function deleted(id: number) {
    setTemplates((current) => current?.filter((t) => t.id !== id) ?? null);
    setSelected(null);
  }

  return (
    <div className="grid gap-8 md:grid-cols-[14rem_1fr]">
      <div>
        <ul className="space-y-1">
          {templates?.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                className={`w-full rounded px-3 py-2 text-left break-words ${
                  t.id === selected ? "bg-blue-100 font-medium" : "hover:bg-gray-100"
                }`}
                aria-current={t.id === selected}
                onClick={() => setSelected(t.id)}
              >
                {t.name}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="mt-2 w-full rounded px-3 py-2 text-left text-blue-700 hover:bg-gray-100 disabled:opacity-50"
          disabled={templates === null}
          onClick={() => setSelected("new")}
        >
          + New template
        </button>
      </div>

      {error ? (
        <p className="text-red-600">{error}</p>
      ) : selected === "new" || template ? (
        // The key gives each template a fresh form.
        <TemplateForm
          key={selected}
          template={template}
          takenNames={(templates ?? []).map((t) => t.name)}
          onSaved={saved}
          onDeleted={deleted}
        />
      ) : (
        <p className="text-gray-500">{templates?.length === 0 ? "No templates yet." : "Select a template to edit it."}</p>
      )}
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

      <label className="block text-sm font-medium">
        Description
        <textarea
          className={field}
          rows={18}
          value={draft.description}
          onChange={(e) => set({ description: e.target.value })}
        />
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {confirmingDelete ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-0 flex-1 break-words text-red-700">Delete the template "{template?.name}"?</p>
          <button type="button" className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700" onClick={remove}>
            Delete template
          </button>
          <button
            type="button"
            autoFocus
            className="rounded px-4 py-2 hover:bg-gray-100"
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
              className="rounded px-4 py-2 text-red-700 hover:bg-red-50"
              onClick={() => setConfirmingDelete(true)}
            >
              Delete
            </button>
          )}
          <p role="status" className="ml-auto text-sm text-gray-500">
            {changed ? "Unsaved changes" : status === "saved" ? "Saved" : ""}
          </p>
          <button
            className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
            disabled={status === "saving" || !changed}
          >
            Save
          </button>
        </div>
      )}
    </form>
  );
}
