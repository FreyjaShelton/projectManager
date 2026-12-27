import { useEffect, useRef, useState, type FormEvent } from "react";
import { formatTimestamp } from "../dates";
import type { Comment } from "../shared";
import { request } from "./api";
import MentionText from "./MentionText";
import { textareaMention } from "./textareaMention";
import { useMentionPopup, type MentionQuery } from "./useMentionPopup";

// The comments under a task, with a box for adding one.
type Props = { taskId: number; projectId?: number; onOpenTask: (task: string) => void };

export default function TaskComments({ taskId, projectId, onOpenTask }: Props) {
  const [comments, setComments] = useState<Comment[] | null>(null); // null until loaded
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null); // asking to confirm
  const [oldestFirst, setOldestFirst] = useState(() => localStorage.getItem("commentSort") === "oldest");

  const box = useRef<HTMLTextAreaElement>(null);
  const [query, setQuery] = useState<MentionQuery | null>(null); // the mention being typed
  const mentions = useMentionPopup(query, projectId, (ref, from) => {
    const input = box.current;
    if (!input) return;
    input.setRangeText(`#${ref} `, from, input.selectionStart, "end");
    setDraft(input.value);
    setQuery(null);
  });

  // They arrive in the order they were made.
  const shown = oldestFirst ? (comments ?? []) : [...(comments ?? [])].reverse();

  function chooseSort(value: string) {
    setOldestFirst(value === "oldest");
    localStorage.setItem("commentSort", value);
  }

  useEffect(() => {
    request<Comment[]>("GET", `/api/tasks/${taskId}/comments`)
      .then(setComments)
      .catch(() => setError("Could not load the comments."));
  }, [taskId]);

  async function add(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    setSaving(true);
    setError("");
    try {
      const created = await request<Comment>("POST", `/api/tasks/${taskId}/comments`, { body: draft });
      setComments((current) => [...(current ?? []), created]);
      setDraft("");
    } catch {
      setError("Could not add the comment.");
    }
    setSaving(false);
  }

  async function remove(id: number) {
    setError("");
    try {
      await request("DELETE", `/api/comments/${id}`);
      setComments((current) => current?.filter((c) => c.id !== id) ?? null);
    } catch {
      setError("Could not delete the comment.");
    }
  }

  return (
    <section aria-labelledby="comments-heading" className="mt-6 border-t border-gray-200 pt-4 text-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 id="comments-heading" className="font-semibold">
          Comments
        </h3>
        {comments && comments.length > 1 && (
          <label className="flex items-center gap-2 text-gray-600">
            Sort by
            <select
              className="rounded-md border border-gray-300 px-2 py-1"
              value={oldestFirst ? "oldest" : "newest"}
              onChange={(e) => chooseSort(e.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
        )}
      </div>

      {error && <p className="mb-2 text-red-400">{error}</p>}

      <form onSubmit={add} className="mb-4 space-y-2">
        <textarea
          ref={box}
          className="w-full rounded-md border border-gray-300 px-3 py-2"
          rows={3}
          aria-label="New comment"
          placeholder="Add a comment"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setQuery(textareaMention(e.target));
          }}
          onSelect={(e) => setQuery(textareaMention(e.currentTarget))}
          onBlur={() => setQuery(null)}
          onKeyDown={mentions.onKeyDown}
        />
        {mentions.popup}
        <div className="flex justify-end">
          <button
            className="rounded-md bg-accent-400 px-4 py-2 text-gray-50 hover:bg-accent-300 disabled:opacity-50"
            disabled={saving || !draft.trim()}
          >
            Comment
          </button>
        </div>
      </form>
      <ul className="space-y-2">
        {shown.map((comment) => (
          <li key={comment.id} className="rounded-md border border-gray-200 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <time className="mr-auto">{formatTimestamp(comment.createdAt)}</time>
              {deletingId === comment.id ? (
                <>
                  <button type="button" className="rounded-md px-2 py-1 text-red-400 hover:bg-red-50" onClick={() => remove(comment.id)}>
                    Delete comment
                  </button>
                  <button type="button" autoFocus className="rounded-md px-2 py-1 hover:bg-gray-100" onClick={() => setDeletingId(null)}>
                    Keep it
                  </button>
                </>
              ) : (
                <button type="button" className="rounded-md px-2 py-1 hover:bg-gray-100" onClick={() => setDeletingId(comment.id)}>
                  Delete
                </button>
              )}
            </div>
            <p className="break-words whitespace-pre-wrap">
              <MentionText text={comment.body} onOpenTask={onOpenTask} />
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
