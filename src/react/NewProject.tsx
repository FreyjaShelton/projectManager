import { useState, type FormEvent } from "react";
import { suggestKey } from "../projectKey";

type Props = {
  takenKeys: string[];
  onAdd: (name: string, key: string) => Promise<string | null>; // an error message, or null once added
};

const input = "w-full rounded-md border border-gray-300 px-3 py-2";

// The "New project" button under the project list, and the form it opens.
export default function NewProject({ takenKeys, onAdd }: Props) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [typedKey, setTypedKey] = useState(""); // empty until you type your own
  const [error, setError] = useState("");

  // The key follows the name as you type it, unless you enter one yourself.
  const key = typedKey || (name.trim() ? suggestKey(name, takenKeys) : "");

  function close() {
    setOpen(false);
    setName("");
    setTypedKey("");
    setError("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    const problem = await onAdd(name, key);
    if (problem === null) close();
    else setError(problem);
  }

  if (!open) {
    return (
      <button
        type="button"
        className="mt-1 w-full rounded-md px-3 py-1.5 text-left text-accent-400 hover:bg-gray-100"
        onClick={() => setOpen(true)}
      >
        + New project
      </button>
    );
  }

  return (
    <form
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
      className="mt-2 space-y-2"
    >
      <input
        className={input}
        aria-label="Project name"
        placeholder="Project name"
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input
        className={`${input} font-mono uppercase`}
        aria-label="Project key"
        placeholder="Key"
        title="Starts each task's identifier, as in KEY-1"
        maxLength={10}
        value={key}
        onChange={(e) => setTypedKey(e.target.value.toUpperCase())}
      />
      {error && <p className="text-sm text-red-400">{error}</p>}
      <div className="flex gap-2">
        <button className="rounded-md bg-accent-400 px-3 py-1 text-gray-50 hover:bg-accent-300">Add project</button>
        <button type="button" className="rounded-md px-3 py-1 hover:bg-gray-100" onClick={close}>
          Cancel
        </button>
      </div>
    </form>
  );
}
