import { useEffect, useState } from "react";
import type { TaskTemplate, TemplateFields } from "../shared";
import { request } from "./api";

type Props = {
  fields: TemplateFields; // what is in the pop-up now, for saving as a template
  onApply: (values: TemplateFields | null) => void; // null when no template is chosen
  onEdit: (templateId: number) => void;
};

const button = "rounded-md px-3 py-1 hover:bg-gray-100 disabled:opacity-50";

const valuesOf = ({ title, description, priority }: TemplateFields) => ({ title, description, priority });

// The row in the "new task" pop-up for choosing, saving and editing templates.
export default function TemplatePicker({ fields, onApply, onEdit }: Props) {
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mode, setMode] = useState<"choose" | "save">("choose");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selected = templates.find((template) => template.id === selectedId);
  const replaces = templates.some((template) => template.name === name.trim());

  useEffect(() => {
    request<TaskTemplate[]>("GET", "/api/templates")
      .then(setTemplates)
      .catch(() => setError("Could not load templates."));
  }, []);

  function choose(id: number | null) {
    setSelectedId(id);
    setError("");
    const template = templates.find((t) => t.id === id);
    onApply(template ? valuesOf(template) : null);
  }

  function startSaving() {
    // The chosen template's name is offered, so that saving again updates it.
    setName(selected?.name ?? fields.title.trim());
    setError("");
    setMode("save");
  }

  async function save() {
    if (!name.trim()) return setError("Give the template a name.");
    setBusy(true);
    try {
      const saved = await request<TaskTemplate>("POST", "/api/templates", { name, ...valuesOf(fields) });
      setTemplates((current) =>
        [...current.filter((t) => t.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setSelectedId(saved.id);
      onApply(valuesOf(saved));
      setError("");
      setMode("choose");
    } catch {
      setError("Could not save the template.");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-1 text-sm">
      {mode === "choose" && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 font-medium">
            Template
            <select
              className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 font-normal"
              value={selectedId ?? ""}
              onChange={(e) => choose(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">None</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className={button} onClick={startSaving}>
            Save as template
          </button>
          {selected && (
            <button type="button" className={button} onClick={() => onEdit(selected.id)}>
              Edit template
            </button>
          )}
        </div>
      )}

      {mode === "save" && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            autoFocus
            className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2"
            aria-label="Template name"
            placeholder="Template name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            // These keys act on this box only, not on the whole pop-up.
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== "Escape") return;
              e.preventDefault();
              if (e.key === "Enter") save();
              else setMode("choose");
            }}
          />
          <button type="button" className={button} disabled={busy} onClick={save}>
            {replaces ? "Replace template" : "Save template"}
          </button>
          <button type="button" className={button} onClick={() => setMode("choose")}>
            Cancel
          </button>
          <p className="w-full text-gray-500">Saves the title, description and priority below.</p>
        </div>
      )}

      {error && <p className="text-red-400">{error}</p>}
    </div>
  );
}
