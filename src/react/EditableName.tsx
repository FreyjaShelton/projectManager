import { useState, type FormEvent, type ReactNode } from "react";

type Props = {
  kind: "project" | "task";
  name: string;
  deleteWarning: string;
  onRename: (name: string) => Promise<boolean>; // false if saving failed
  onDelete: () => Promise<void>;
  children: ReactNode; // how the name looks when it is not being edited
  onDetails?: () => void; // adds a Details button
  stacked?: boolean; // put the buttons under the name, for a table cell
};

const linkButton = "rounded px-2 py-1 text-sm text-gray-600 hover:bg-gray-100";

// Shows a name with Rename and Delete buttons. Deleting asks for confirmation first.
export default function EditableName({ kind, name, deleteWarning, onRename, onDelete, children, onDetails, stacked }: Props) {
  const [mode, setMode] = useState<"view" | "rename" | "confirmDelete">("view");
  const [draft, setDraft] = useState(name);
  const [busy, setBusy] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    setBusy(true);
    const saved = await onRename(draft.trim());
    setBusy(false);
    if (saved) setMode("view");
  }

  async function confirmDelete() {
    setBusy(true);
    await onDelete();
    setBusy(false);
    setMode("view");
  }

  if (mode === "rename") {
    return (
      <form data-editing onSubmit={save} className={`flex min-w-0 flex-1 gap-2 ${stacked ? "flex-wrap" : ""}`}>
        <input
          autoFocus
          className={`min-w-0 flex-1 rounded border border-gray-300 px-2 py-1 ${stacked ? "basis-full" : ""}`}
          aria-label={`New name for ${kind} ${name}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setMode("view")}
        />
        <button className={linkButton} disabled={busy || !draft.trim()}>
          Save
        </button>
        <button type="button" className={linkButton} onClick={() => setMode("view")}>
          Cancel
        </button>
      </form>
    );
  }

  if (mode === "confirmDelete") {
    return (
      <div data-editing className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <span className="flex-1 text-sm text-red-700">{deleteWarning}</span>
        <button
          className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
          disabled={busy}
          onClick={confirmDelete}
        >
          Delete {kind}
        </button>
        <button autoFocus className={linkButton} onClick={() => setMode("view")}>
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div className={`flex min-w-0 flex-1 items-center ${stacked ? "-mb-1 flex-wrap gap-x-0" : "gap-2"}`}>
      <div className={`min-w-0 flex-1 ${stacked ? "basis-full" : ""}`}>{children}</div>
      {onDetails && (
        <button className={linkButton} aria-label={`Details of ${kind} ${name}`} onClick={onDetails}>
          Details
        </button>
      )}
      <button
        className={linkButton}
        aria-label={`Rename ${kind} ${name}`}
        onClick={() => {
          setDraft(name);
          setMode("rename");
        }}
      >
        Rename
      </button>
      <button className={linkButton} aria-label={`Delete ${kind} ${name}`} onClick={() => setMode("confirmDelete")}>
        Delete
      </button>
    </div>
  );
}
