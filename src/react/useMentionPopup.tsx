import { useEffect, useState } from "react";
import { taskKey } from "../projectKey";
import type { Project, Task } from "../shared";
import { request } from "./api";

// A # being typed, and what follows it up to the cursor.
export const TYPED_MENTION = /(?<![\w#/])#([A-Za-z0-9-]*)$/;

export type MentionQuery = {
  text: string; // what follows the #
  from: number; // where the # is
  left: number; // where on the screen the list goes: under the #
  top: number;
};

type Option = { ref: string; title: string };

// The list of tasks offered while a mention is typed. pick replaces the typed text.
// With a projectId, only that project's tasks are offered.
export function useMentionPopup(query: MentionQuery | null, projectId: number | undefined, pick: (ref: string, from: number) => void) {
  const [tasks, setTasks] = useState<Option[] | null>(null); // null until first needed
  const [index, setIndex] = useState(0); // the highlighted one
  const [dismissed, setDismissed] = useState<number | null>(null); // closed with Escape
  const typing = query !== null;

  // Loaded again for each mention, so that new tasks are offered.
  useEffect(() => {
    if (!typing) return setDismissed(null);
    Promise.all([request<Project[]>("GET", "/api/projects"), request<Task[]>("GET", projectId === undefined ? "/api/tasks" : `/api/projects/${projectId}/tasks`)])
      .then(([projects, all]) =>
        setTasks(
          all.flatMap((task) => {
            const project = projects.find((p) => p.id === task.projectId);
            return project ? [{ ref: taskKey(project.key, task.number), title: task.title }] : [];
          }),
        ),
      )
      .catch(() => setTasks([])); // without the list, mentions can still be typed
  }, [typing, projectId]);

  useEffect(() => setIndex(0), [query?.text]);

  const wanted = query?.text.toLowerCase() ?? "";
  const options =
    query && query.from !== dismissed
      ? (tasks ?? []).filter((task) => `${task.ref} ${task.title}`.toLowerCase().includes(wanted)).slice(0, 8)
      : [];

  // True if the key was for the list, so it should do nothing else.
  function onKeyDown(event: { key: string; preventDefault: () => void }) {
    if (!query || options.length === 0) return false;
    if (event.key === "ArrowDown") setIndex((index + 1) % options.length);
    else if (event.key === "ArrowUp") setIndex((index + options.length - 1) % options.length);
    else if (event.key === "Enter" || event.key === "Tab") pick(options[index]?.ref ?? options[0].ref, query.from);
    else if (event.key === "Escape") setDismissed(query.from);
    else return false;
    event.preventDefault(); // also keeps Escape from closing the task pop-up
    return true;
  }

  const popup = query && options.length > 0 && (
    <ul
      role="listbox"
      aria-label="Tasks to mention"
      className="fixed z-20 w-80 max-w-[calc(100vw-1rem)] rounded-md border border-gray-300 bg-gray-50 p-1 text-sm shadow-lg"
      style={{ left: Math.max(8, Math.min(query.left, window.innerWidth - 328)), top: query.top + 4 }}
    >
      {options.map((option, i) => (
        <li
          key={option.ref}
          role="option"
          aria-selected={i === index}
          className={`flex cursor-pointer items-baseline gap-2 rounded-md px-2 py-1 ${i === index ? "bg-accent-100" : ""}`}
          onMouseEnter={() => setIndex(i)}
          onMouseDown={(event) => {
            event.preventDefault(); // keeps the cursor in the text
            pick(option.ref, query.from);
          }}
        >
          <span className="font-mono text-xs whitespace-nowrap text-gray-500">{option.ref}</span>
          <span className="truncate">{option.title}</span>
        </li>
      ))}
    </ul>
  );

  return { popup, onKeyDown };
}
