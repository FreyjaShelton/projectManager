import type { MouseEvent } from "react";

// A click handler for a whole task row or card, which opens the task unless the click
// was meant for something inside it. A button that should open the task anyway (the
// drag handle on the board) is marked with data-opens-task.
export function clickToOpen(open: () => void) {
  return (event: MouseEvent<HTMLElement>) => {
    const target = event.target as Element;
    if (target.closest("button:not([data-opens-task]), select, input, textarea, a, label")) return;
    // On the drag handle, Space and Enter are for dragging. A click made by the keyboard
    // has a detail of 0, so only a mouse click or tap opens the task from there.
    if (event.detail === 0 && target.closest("[data-opens-task]")) return;
    // Leave the row alone while it is being renamed or is asking to be deleted.
    if (event.currentTarget.querySelector("[data-editing]")) return;
    // Selecting text in the row also ends with a click.
    if (window.getSelection()?.toString()) return;
    open();
  };
}
