import type { Task, TaskFields, TemplateFields } from "../shared";

// A template that has been added to a task but not saved, with what the task held before it.
export type AppliedTemplate = { template: TemplateFields; before: TaskFields };

// A line across the description, such as the one between a template's text and the task's own.
const RULE = /^(?:---|\*\*\*|___)[ \t]*$/gm;

// The task's title and description without the template that was added to them,
// keeping any changes made to the task's own text since.
function removeTemplate(task: TaskFields, { template, before }: AppliedTemplate) {
  const prefix = template.title.trim();
  let { title, description } = task;

  if (prefix.endsWith(":")) {
    if (title.startsWith(prefix) && !before.title.startsWith(prefix)) title = title.slice(prefix.length).trim();
  } else if (title === template.title) title = before.title;

  const added = template.description.trim();
  if (added) {
    // The divider comes after any lines the template has of its own.
    const divider = [...description.matchAll(RULE)][[...added.matchAll(RULE)].length];
    description = !before.description.trim()
      ? ""
      : divider
        ? description.slice(divider.index + divider[0].length).trim()
        : before.description;
  }

  return { title, description };
}

// Adds a template to a task, in place of one added earlier and not yet saved. The
// template's description goes above the task's own, with a line between, a title
// ending in a colon, such as "Bug:", goes in front, and its priority is used.
export function addTemplate(task: TaskFields, template: TemplateFields, previous: AppliedTemplate | null): TaskFields {
  const own = previous ? removeTemplate(task, previous) : task;

  const prefix = template.title.trim();
  const needsPrefix = prefix.endsWith(":") && !own.title.startsWith(prefix);
  const title = !own.title.trim() ? template.title : needsPrefix ? `${prefix} ${own.title}` : own.title;

  const description = [template.description.trim(), own.description.trim()].filter(Boolean).join("\n\n---\n\n");

  return { ...task, title, description, priority: template.priority };
}

// The parts of a task that the pop-up can change.
export function toFields({ title, status, description, priority, dueDate }: Task): TaskFields {
  return { title, status, description, priority, dueDate };
}

// Pressing Save without changing anything should not count as an update.
export function isUnchanged(task: TaskFields, fields: TaskFields): boolean {
  return (Object.keys(fields) as (keyof TaskFields)[]).every((name) => fields[name] === task[name]);
}
