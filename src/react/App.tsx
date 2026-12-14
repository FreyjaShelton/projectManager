import { useEffect, useState } from "react";
import { taskKey } from "../projectKey";
import type { Project, Task, TaskFields } from "../shared";
import { request } from "./api";
import NewProject from "./NewProject";
import ProjectMenu from "./ProjectMenu";
import ProjectTasks from "./ProjectTasks";
import TaskDialog from "./TaskDialog";
import { isUnchanged, toFields } from "./taskEdits";
import TaskSearch from "./TaskSearch";
import TemplatesPage from "./TemplatesPage";

const NEW_TASK: TaskFields = { title: "", status: "todo", description: "", priority: "medium", dueDate: null };

const PAGES = { projects: "Projects", templates: "Templates" } as const;
type Page = keyof typeof PAGES;

// The page is kept in the address (#templates), so reloading and the back button work.
const pageFromAddress = (): Page => (location.hash === "#templates" ? "templates" : "projects");

export default function App() {
  const [page, setPage] = useState(pageFromAddress);
  const [templateToEdit, setTemplateToEdit] = useState<{ id: number } | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false); // is the "new task" pop-up open?
  const [newTaskProjectId, setNewTaskProjectId] = useState(0);
  const [createdId, setCreatedId] = useState<number | null>(null); // the task added last
  const [found, setFound] = useState<Task | null>(null); // the search result being viewed
  const [reloadCount, setReloadCount] = useState(0);
  const [error, setError] = useState("");

  const selected = projects.find((project) => project.id === selectedId);
  const foundProject = found && projects.find((project) => project.id === found.projectId);

  useEffect(() => {
    request<Project[]>("GET", "/api/projects")
      .then(setProjects)
      .catch(() => setError("Could not load projects."));
  }, []);

  useEffect(() => {
    const showPage = () => {
      const next = pageFromAddress();
      setPage(next);
      if (next !== "templates") setTemplateToEdit(null);
    };
    window.addEventListener("hashchange", showPage);
    return () => window.removeEventListener("hashchange", showPage);
  }, []);

  async function addProject(name: string, key: string) {
    try {
      const created = await request<Project>("POST", "/api/projects", { name, key });
      setProjects((current) => [...current, created]);
      selectProject(created.id);
      setError("");
      return null;
    } catch (problem) {
      return `Could not add the project. ${problem instanceof Error ? problem.message : ""}`;
    }
  }

  function selectProject(id: number) {
    setSelectedId(id);
    setCreatedId(null);
  }

  function openNewTask() {
    setNewTaskProjectId(selected?.id ?? projects[0].id);
    setCreating(true);
  }

  // Leaves the "new task" pop-up for the Templates page, with that template open.
  function editTemplate(id: number) {
    setCreating(false);
    setTemplateToEdit({ id });
    location.hash = "templates";
  }

  async function addTask(fields: TaskFields) {
    try {
      const created = await request<Task>("POST", `/api/projects/${newTaskProjectId}/tasks`, fields);
      // Show the project the task went into.
      location.hash = "projects";
      setSelectedId(created.projectId);
      setCreatedId(created.id);
      setReloadCount((count) => count + 1);
      return true;
    } catch {
      return false;
    }
  }

  // For a task opened from the search results.
  async function saveFound(task: Task, fields: TaskFields) {
    if (isUnchanged(task, fields)) return true;
    try {
      await request("PATCH", `/api/tasks/${task.id}`, fields);
      setReloadCount((count) => count + 1);
      return true;
    } catch {
      return false;
    }
  }

  async function deleteFound(task: Task) {
    try {
      await request("DELETE", `/api/tasks/${task.id}`);
      setReloadCount((count) => count + 1);
      return true;
    } catch {
      return false;
    }
  }

  async function renameProject(id: number, newName: string) {
    try {
      const updated = await request<Project>("PATCH", `/api/projects/${id}`, { name: newName });
      setProjects((current) => current.map((p) => (p.id === id ? updated : p)));
      setError("");
      return true;
    } catch {
      setError("Could not rename the project.");
      return false;
    }
  }

  async function changeKey(id: number, key: string) {
    try {
      const updated = await request<Project>("PATCH", `/api/projects/${id}`, { key });
      setProjects((current) => current.map((p) => (p.id === id ? updated : p)));
      return null;
    } catch (problem) {
      return problem instanceof Error ? problem.message : "Could not change the key.";
    }
  }

  async function deleteProject(id: number) {
    try {
      await request("DELETE", `/api/projects/${id}`);
      setProjects((current) => current.filter((p) => p.id !== id));
      setSelectedId((current) => (current === id ? null : current));
      setError("");
    } catch {
      setError("Could not delete the project.");
    }
  }

  return (
    <main className="mx-auto max-w-7xl p-8">
      <nav className="mb-6 flex gap-6">
        {(Object.keys(PAGES) as Page[]).map((option) => (
          <a
            key={option}
            href={`#${option}`}
            className={`text-2xl font-semibold ${page === option ? "" : "text-gray-400 hover:text-gray-600"}`}
            aria-current={page === option ? "page" : undefined}
          >
            {PAGES[option]}
          </a>
        ))}
      </nav>

      <div className="mb-6 flex gap-2">
        <TaskSearch projects={projects} onOpen={setFound} />
        <button
          type="button"
          className="rounded bg-blue-600 px-4 py-2 whitespace-nowrap text-white hover:bg-blue-700 disabled:opacity-50"
          disabled={projects.length === 0}
          title={projects.length === 0 ? "Add a project first" : undefined}
          onClick={openNewTask}
        >
          Create task
        </button>
      </div>

      {error && <p className="mb-4 text-red-600">{error}</p>}

      {page === "templates" ? (
        <TemplatesPage openRequest={templateToEdit} />
      ) : (
        <div className="grid gap-8 md:grid-cols-[14rem_1fr]">
          <div>
            <ul className="space-y-1">
              {projects.map((project) => (
                <li key={project.id} className="group relative">
                  <button
                    className={`w-full rounded py-2 pr-10 pl-3 text-left ${
                      project.id === selectedId ? "bg-blue-100 font-medium" : "hover:bg-gray-100"
                    }`}
                    aria-current={project.id === selectedId}
                    onClick={() => selectProject(project.id)}
                  >
                    {project.name}
                  </button>
                  <ProjectMenu
                    projectName={project.name}
                    projectKey={project.key}
                    onSaveKey={(key) => changeKey(project.id, key)}
                    onRename={(newName) => renameProject(project.id, newName)}
                    onDelete={() => deleteProject(project.id)}
                  />
                </li>
              ))}
            </ul>
            <NewProject takenKeys={projects.map((project) => project.key)} onAdd={addProject} />
          </div>

          {selected ? (
            // The key gives each project its own fresh task list and form.
            <ProjectTasks
              key={selected.id}
              project={selected}
              createdId={createdId}
              reloadCount={reloadCount}
            />
          ) : (
            projects.length > 0 && <p className="text-gray-500">Select a project to see its tasks.</p>
          )}
        </div>
      )}

      {creating && (
        <TaskDialog
          heading="New task"
          submitLabel="Create task"
          initial={NEW_TASK}
          onSubmit={addTask}
          onClose={() => setCreating(false)}
          allowAnother
          onEditTemplate={editTemplate}
          extraField={
            <label className="block text-sm font-medium">
              Project
              <select
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2"
                value={newTaskProjectId}
                onChange={(e) => setNewTaskProjectId(Number(e.target.value))}
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
          }
        />
      )}

      {found && foundProject && (
        <TaskDialog
          key={found.id}
          heading={taskKey(foundProject.key, found.number)}
          submitLabel="Save"
          initial={toFields(found)}
          onSubmit={(fields) => saveFound(found, fields)}
          onDelete={() => deleteFound(found)}
          onClose={() => setFound(null)}
        />
      )}
    </main>
  );
}
