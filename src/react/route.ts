// What is open is kept in the address, so reloading, bookmarks and the back button work:
// #project/WEB, #task/WEB-6 or #templates.
export type Route = {
  page: "projects" | "templates" | "task";
  key: string; // the project's key, or "" if none is chosen
  number: number; // the task's number on a task page, otherwise 0
};

export function parseRoute(hash: string): Route {
  const task = /^#task\/([A-Z0-9]+)-(\d+)$/i.exec(hash);
  if (task) return { page: "task", key: task[1].toUpperCase(), number: Number(task[2]) };
  if (hash === "#templates") return { page: "templates", key: "", number: 0 };
  const project = /^#project\/([A-Z0-9]+)$/i.exec(hash);
  return { page: "projects", key: project?.[1].toUpperCase() ?? "", number: 0 };
}
