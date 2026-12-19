import { useEffect, useState } from "react";
import type { TaskTemplate } from "../shared";
import { request } from "./api";

type Props = {
  applied?: string; // the name of the template added and not yet saved
  onApply: (template: TaskTemplate) => void;
};

// The row for adding a template to a task that already exists.
export default function ApplyTemplate({ applied, onApply }: Props) {
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    request<TaskTemplate[]>("GET", "/api/templates")
      .then(setTemplates)
      .catch(() => setError("Could not load templates."));
  }, []);

  function choose(id: number) {
    const template = templates.find((t) => t.id === id);
    if (template) onApply(template);
  }

  if (error) return <p className="text-sm text-red-400">{error}</p>;
  if (templates.length === 0) return null;

  return (
    <div className="space-y-1 text-sm">
      <label className="flex items-center gap-2 font-medium">
        Apply template
        {/* Shows the template that was added, until the task is saved. */}
        <select
          className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 font-normal"
          value={templates.find((t) => t.name === applied)?.id ?? ""}
          onChange={(e) => choose(Number(e.target.value))}
        >
          <option value="" disabled>
            Choose...
          </option>
          {templates.map((template) => (
            <option key={template.id} value={template.id}>
              {template.name}
            </option>
          ))}
        </select>
      </label>
      {applied && (
        <p role="status" className="text-gray-500">
          Added "{applied}". Press Save to keep the changes.
        </p>
      )}
    </div>
  );
}
