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

const linkButton = "rounded-md px-2 py-1 text-sm text-gray-600 hover:bg-gray-100";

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
          className={`min-w-0 flex-1 rounded-md border border-gray-300 px-2 py-1 ${stacked ? "basis-full" : ""}`}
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
        <span className="flex-1 text-sm text-red-400">{deleteWarning}</span>
        <button
          className="rounded-md bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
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

  // In a table on a phone, renaming and deleting are left to the Details pop-up,
  // so that rows stay short and Delete is not tapped by mistake.
  const rowButton = `${linkButton} ${stacked ? "max-md:hidden" : ""}`;

  // On a wider screen a table's buttons lie over the end of the name, so the name
  // keeps the full width. They show while the row is hovered or focused. A touch
  // screen cannot hover, so there they always show, beside the name.
  const buttons = stacked
    ? "flex md:absolute md:top-1/2 md:right-0 md:-translate-y-1/2 md:rounded-md md:bg-gray-50 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 [@media(hover:none)]:static [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100"
    : "flex gap-2";

  return (
    <div className="relative flex min-w-0 flex-1 items-center gap-2">
      <div className="min-w-0 flex-1">{children}</div>
      <div className={buttons}>
        {onDetails && (
          <button className={linkButton} aria-label={`Details of ${kind} ${name}`} onClick={onDetails}>
            Details
          </button>
        )}
        <button
          className={rowButton}
          aria-label={`Rename ${kind} ${name}`}
          onClick={() => {
            setDraft(name);
            setMode("rename");
          }}
        >
          Rename
        </button>
        <button className={rowButton} aria-label={`Delete ${kind} ${name}`} onClick={() => setMode("confirmDelete")}>
          Delete
        </button>
      </div>
    </div>
  );
}
