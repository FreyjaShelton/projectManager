import { useEffect, useRef, useState, type FormEvent } from "react";
import { isValidKey, KEY_RULE, normalizeKey } from "../projectKey";

type Props = {
  projectName: string;
  projectKey: string;
  onSaveKey: (key: string) => Promise<string | null>; // an error message, or null once saved
  onRename: (name: string) => Promise<boolean>; // false if it failed
  onDelete: () => Promise<void>;
};

const item = "block w-full rounded-md px-3 py-2 text-left hover:bg-gray-100";
const primary = "rounded-md bg-accent-400 px-3 py-1 text-gray-50 hover:bg-accent-300 disabled:opacity-50";
const secondary = "rounded-md px-3 py-1 hover:bg-gray-100";

// The three-dot button on a project in the list, and what it opens. It shows when you
// hover over the project, so the project's row must have the "group" and "relative" classes.
export default function ProjectMenu({ projectName, projectKey, onSaveKey, onRename, onDelete }: Props) {
  const [open, setOpen] = useState<"menu" | "name" | "key" | "delete" | null>(null);
  const [name, setName] = useState(projectName);
  const [draft, setDraft] = useState(projectKey);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const container = useRef<HTMLDivElement>(null);

  // Clicking anywhere else closes it.
  useEffect(() => {
    if (!open) return;
    function closeIfOutside(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(null);
    }
    document.addEventListener("pointerdown", closeIfOutside);
    return () => document.removeEventListener("pointerdown", closeIfOutside);
  }, [open]);

  function editKey() {
    setDraft(projectKey);
    setError("");
    setOpen("key");
  }

  function editName() {
    setName(projectName);
    setError("");
    setOpen("name");
  }

  async function saveName(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setError("Name is required");
    if (trimmed === projectName) return setOpen(null);
    setSaving(true);
    const renamed = await onRename(trimmed);
    setSaving(false);
    if (renamed) setOpen(null);
    else setError("Could not rename the project.");
  }

  async function remove() {
    setSaving(true);
    await onDelete();
    setSaving(false);
    setOpen(null);
  }

  async function saveKey(event: FormEvent) {
    event.preventDefault();
    const key = normalizeKey(draft);
    if (!isValidKey(key)) return setError(KEY_RULE);
    setSaving(true);
    const problem = await onSaveKey(key);
    setSaving(false);
    if (problem) setError(problem);
    else setOpen(null);
  }

  return (
    <div
      ref={container}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(null);
      }}
    >
      <button
        type="button"
        // Always showing on touch screens, which have no hover.
        className={`absolute top-1/2 right-1 -translate-y-1/2 rounded-md px-2 py-1 leading-none text-gray-600 group-hover:opacity-100 hover:bg-gray-200 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 ${
          open ? "opacity-100" : "opacity-0"
        }`}
        aria-label={`Options for ${projectName}`}
        aria-expanded={open !== null}
        onClick={() => setOpen(open ? null : "menu")}
      >
        ⋯
      </button>

      {open && (
        <div className="absolute top-full right-0 z-10 mt-1 w-56 rounded-md border border-gray-200 bg-gray-50 p-1 text-sm shadow-lg">
          {open === "menu" && (
            <>
              <button type="button" autoFocus className={item} onClick={editName}>
                Rename
              </button>
              <button type="button" className={item} onClick={editKey}>
                Change key
              </button>
              <button type="button" className={`${item} text-red-400`} onClick={() => setOpen("delete")}>
                Delete
              </button>
            </>
          )}

          {open === "name" && (
            <form onSubmit={saveName} className="space-y-2 p-2">
              <input
                autoFocus
                className="w-full rounded-md border border-gray-300 px-2 py-1"
                aria-label={`New name for ${projectName}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {error && <p className="text-red-400">{error}</p>}
              <div className="flex gap-2">
                <button className={primary} disabled={saving}>
                  Save name
                </button>
                <button type="button" className={secondary} onClick={() => setOpen(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          {open === "key" && (
            <form onSubmit={saveKey} className="space-y-2 p-2">
              <input
                autoFocus
                className="w-full rounded-md border border-gray-300 px-2 py-1 font-mono uppercase"
                aria-label={`Project key for ${projectName}`}
                maxLength={10}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <p className="text-gray-500">Changing the key changes the identifier of every task in this project.</p>
              {error && <p className="text-red-400">{error}</p>}
              <div className="flex gap-2">
                <button className={primary} disabled={saving}>
                  Save key
                </button>
                <button type="button" className={secondary} onClick={() => setOpen(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          {open === "delete" && (
            <div className="space-y-2 p-2">
              <p className="break-words text-red-400">Delete "{projectName}" and all its tasks? This cannot be undone.</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="rounded-md bg-red-600 px-3 py-1 text-white hover:bg-red-700 disabled:opacity-50"
                  disabled={saving}
                  onClick={remove}
                >
                  Delete project
                </button>
                <button type="button" autoFocus className={secondary} onClick={() => setOpen(null)}>
                  Keep it
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
