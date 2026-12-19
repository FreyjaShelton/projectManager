import { useState, type ReactNode } from "react";

// A part of the sidebar whose heading hides or shows it. Which parts are closed is remembered.
export default function SidebarSection({ title, children }: { title: string; children: ReactNode }) {
  const storageKey = `sidebar${title}`;
  const [open, setOpen] = useState(() => localStorage.getItem(storageKey) !== "closed");

  function toggle() {
    setOpen(!open);
    localStorage.setItem(storageKey, open ? "closed" : "open");
  }

  return (
    <nav aria-label={title}>
      <h2 className="mb-1">
        <button
          type="button"
          className="flex w-full items-center gap-2 rounded-md px-3 py-1 text-xs font-semibold tracking-wide text-gray-500 uppercase hover:bg-gray-100"
          aria-expanded={open}
          onClick={toggle}
        >
          <span aria-hidden="true" className="w-3">
            {open ? "▾" : "▸"}
          </span>
          {title}
        </button>
      </h2>
      {/* Hidden rather than removed, so a half-typed new project is kept. */}
      <div hidden={!open}>{children}</div>
    </nav>
  );
}
