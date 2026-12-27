import { useEffect, useState } from "react";
import { taskKey } from "../projectKey";
import type { Project, Task, TaskFields, TaskTemplate } from "../shared";
import { request } from "./api";
import Logo from "./Logo";
import NewProject from "./NewProject";
import ProjectMenu from "./ProjectMenu";
import ProjectTasks from "./ProjectTasks";
import { parseRoute } from "./route";
import SidebarSection from "./SidebarSection";
import TaskDialog from "./TaskDialog";
import TaskPage from "./TaskPage";
import { isUnchanged, toFields } from "./taskEdits";
import TaskSearch from "./TaskSearch";
import TemplatesPage from "./TemplatesPage";
import UserMenu from "./UserMenu";

const NEW_TASK: TaskFields = { title: "", status: "todo", description: "", priority: "medium", dueDate: null };

// Below this width the sidebar and the page are separate screens.
const onPhone = () => matchMedia("(max-width: 767px)").matches;

export default function App() {
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  const { page } = route;
  const [templates, setTemplates] = useState<TaskTemplate[] | null>(null); // null until loaded
  const [templateId, setTemplateId] = useState<number | "new" | null>(null); // the one being edited
  // A phone starts on the lists. Wider screens remember whether the sidebar was closed.
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    onPhone() ? !route.key : localStorage.getItem("sidebar") !== "closed",
  );
  const [projects, setProjects] = useState<Project[]>([]);
  const [creating, setCreating] = useState(false); // is the "new task" pop-up open?
  const [newTaskProjectId, setNewTaskProjectId] = useState(0);
  const [createdId, setCreatedId] = useState<number | null>(null); // the task added last
  const [found, setFound] = useState<Task | null>(null); // the search result being viewed
  const [reloadCount, setReloadCount] = useState(0);
  const [error, setError] = useState("");

  const addressed = projects.find((project) => project.key === route.key); // the project in the address
  const selected = page === "projects" ? addressed : undefined;
  const foundProject = found && projects.find((project) => project.id === found.projectId);

  useEffect(() => {
    request<Project[]>("GET", "/api/projects")
      .then(setProjects)
      .catch(() => setError("Could not load projects."));
  }, []);

  useEffect(() => {
    const showPage = () => {
      const next = parseRoute(location.hash);
      setRoute(next);
      if (next.key) {
        if (onPhone()) setSidebarOpen(false);
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener("hashchange", showPage);
    return () => window.removeEventListener("hashchange", showPage);
  }, []);

  // Loaded again when a task pop-up closes, as templates can be saved from there.
  const dialogOpen = creating || found !== null;
  useEffect(() => {
    if (dialogOpen) return;
    request<TaskTemplate[]>("GET", "/api/templates")
      .then(setTemplates)
      .catch(() => setError("Could not load templates."));
  }, [dialogOpen]);

  function toggleSidebar() {
    setSidebarOpen(!sidebarOpen);
    if (!onPhone()) localStorage.setItem("sidebar", sidebarOpen ? "closed" : "open");
  }

  // Corrects the address without adding to the browser's history.
  function replaceAddress(hash: string) {
    history.replaceState(null, "", hash);
    setRoute(parseRoute(hash));
  }

  // On a phone, moves from the sidebar to the page.
  function showContent() {
    if (onPhone()) setSidebarOpen(false);
    window.scrollTo(0, 0);
  }

  function selectTemplate(id: number | "new") {
    setTemplateId(id);
    location.hash = "templates";
    showContent();
  }

  function templateSaved(result: TaskTemplate) {
    setTemplates((current) =>
      [...(current ?? []).filter((t) => t.id !== result.id), result].sort((a, b) => a.name.localeCompare(b.name)),
    );
    setTemplateId(result.id);
  }

  function templateDeleted(id: number) {
    setTemplates((current) => current?.filter((t) => t.id !== id) ?? null);
    setTemplateId(null);
    if (onPhone()) setSidebarOpen(true);
  }

  async function addProject(name: string, key: string) {
    try {
      const created = await request<Project>("POST", "/api/projects", { name, key });
      setProjects((current) => [...current, created]);
      selectProject(created);
      setError("");
      return null;
    } catch (problem) {
      return `Could not add the project. ${problem instanceof Error ? problem.message : ""}`;
    }
  }

  function selectProject(project: Project) {
    setCreatedId(null);
    location.hash = `project/${project.key}`;
    showContent();
  }

  function openNewTask() {
    setNewTaskProjectId(addressed?.id ?? projects[0].id);
    setCreating(true);
  }

  // Leaves the "new task" pop-up to edit that template.
  function editTemplate(id: number) {
    setCreating(false);
    selectTemplate(id);
  }

  async function addTask(fields: TaskFields) {
    try {
      const created = await request<Task>("POST", `/api/projects/${newTaskProjectId}/tasks`, fields);
      // Show the project the task went into.
      const project = projects.find((p) => p.id === created.projectId);
      if (project) location.hash = `project/${project.key}`;
      setCreatedId(created.id);
      showContent();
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
      if (addressed?.id === id) {
        replaceAddress(page === "task" ? `#task/${taskKey(updated.key, route.number)}` : `#project/${updated.key}`);
      }
      return null;
    } catch (problem) {
      return problem instanceof Error ? problem.message : "Could not change the key.";
    }
  }

  async function deleteProject(id: number) {
    try {
      await request("DELETE", `/api/projects/${id}`);
      setProjects((current) => current.filter((p) => p.id !== id));
      if (addressed?.id === id) replaceAddress("#projects");
      setError("");
    } catch {
      setError("Could not delete the project.");
    }
  }

  return (
    <main className="flex min-h-screen flex-col">
      <header className="relative flex items-center gap-2 border-b border-gray-200 bg-gray-50 px-3 py-2 text-sm">
        <button
          type="button"
          className="rounded-md px-3 py-2 text-xl leading-6 hover:bg-gray-100"
          aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
          aria-expanded={sidebarOpen}
          aria-controls="sidebar"
          onClick={toggleSidebar}
        >
          ☰
        </button>
        <a href="#projects" className="flex items-center gap-2 text-base font-semibold whitespace-nowrap md:mr-4 md:w-40" aria-label="Hive">
          <Logo />
          <span className="max-md:hidden">Hive</span>
        </a>
        <div className="flex min-w-0 flex-1">
          <div className="flex w-full max-w-xl min-w-0">
            <TaskSearch projects={projects} onOpen={setFound} />
          </div>
        </div>
        <button
          type="button"
          className="rounded-md bg-accent-400 px-4 py-2 whitespace-nowrap text-gray-50 hover:bg-accent-300 disabled:opacity-50"
          disabled={projects.length === 0}
          title={projects.length === 0 ? "Add a project first" : undefined}
          onClick={openNewTask}
        >
          Create task
        </button>
        <UserMenu />
      </header>

      {error && <p className="px-6 pt-4 text-red-400">{error}</p>}

      <div className="flex flex-1">
        {/* Hidden rather than removed when closed, so a half-typed new project is kept. */}
        <aside id="sidebar" className={sidebarOpen ? "w-full shrink-0 space-y-6 border-r border-gray-200 bg-gray-50 p-3 text-sm md:w-60" : "hidden"}>
          <SidebarSection title="Projects">
            <ul className="space-y-1">
              {projects.map((project) => {
                const current = project.id === selected?.id;
                return (
                  <li key={project.id} className="group relative">
                    <button
                      className={`w-full rounded-md py-1.5 pr-10 pl-3 text-left break-words ${
                        current ? "bg-accent-100 font-medium" : "hover:bg-gray-100"
                      }`}
                      aria-current={current}
                      onClick={() => selectProject(project)}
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
                );
              })}
            </ul>
            <NewProject takenKeys={projects.map((project) => project.key)} onAdd={addProject} />
          </SidebarSection>

          <SidebarSection title="Templates">
            <ul className="space-y-1">
              {templates?.map((t) => {
                const current = page === "templates" && t.id === templateId;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      className={`w-full rounded-md px-3 py-1.5 text-left break-words ${
                        current ? "bg-accent-100 font-medium" : "hover:bg-gray-100"
                      }`}
                      aria-current={current}
                      onClick={() => selectTemplate(t.id)}
                    >
                      {t.name}
                    </button>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              className="mt-1 w-full rounded-md px-3 py-1.5 text-left text-accent-400 hover:bg-gray-100 disabled:opacity-50"
              disabled={templates === null}
              onClick={() => selectTemplate("new")}
            >
              + New template
            </button>
          </SidebarSection>
        </aside>

        <div className={`min-w-0 max-w-6xl flex-1 p-4 md:p-6 ${sidebarOpen ? "max-md:hidden" : ""}`}>
          {page === "task" ? (
            <TaskPage
              key={`${addressed?.id}-${route.number}-${reloadCount}`}
              project={addressed}
              number={route.number}
              loading={projects.length === 0}
              onBack={selectProject}
            />
          ) : page === "templates" ? (
            <TemplatesPage
              templates={templates}
              selected={templateId}
              onSaved={templateSaved}
              onDeleted={templateDeleted}
              onBack={() => setSidebarOpen(true)}
            />
          ) : selected ? (
            // The key gives each project its own fresh task list and form.
            <ProjectTasks
              key={selected.id}
              project={selected}
              createdId={createdId}
              reloadCount={reloadCount}
              onBack={() => setSidebarOpen(true)}
            />
          ) : (
            projects.length > 0 && <p className="text-gray-500">Select a project to see its tasks.</p>
          )}
        </div>
      </div>

      {creating && (
        <TaskDialog
          heading="New task"
          projectId={newTaskProjectId}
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
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2"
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
          taskId={found.id}
          projectId={found.projectId}
          onSubtasksChanged={() => setReloadCount((count) => count + 1)}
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
