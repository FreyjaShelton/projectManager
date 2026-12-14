# Project Manager

A project management app in the realm of Asana and Jira, for planning work, tracking tasks and seeing progress.

## Status

Just getting started. The app runs locally. You can add, rename and delete projects and their tasks, and set each task to To do, In progress or Done. Deleting a project also deletes its tasks. Each project has a key, such as JAP (rename or delete a project, or change its key, from the three-dot menu that appears when you hover over it), and its tasks are numbered in the order they are created (JAP-1, JAP-2...). A deleted task's number is not used again. Tasks can be shown as a table (name with its key, priority, due date, status, created and updated) or as a board, where you drag a card by its title to another column. Each task also has a priority (Low, Medium or High), an optional due date and a description. The search box at the top finds tasks in all projects, and **Create task** next to it opens a pop-up where you choose the project and fill these in; tick **Create another** to keep it open for the next task. Templates fill in a title, description and priority: save one with **Save as template** in that pop-up, then pick it from the **Template** list, where **Edit template** opens it on its own page. The **Templates** page, linked at the top, is for creating, editing and deleting them. Clicking a task opens the same pop-up to change or delete it. New projects are added with **+ New project** under the project list. Unfinished tasks past their due date are marked overdue. A project's tasks can be filtered by search text (identifiers, titles and descriptions), status, priority and due date. Click a column header in the table to sort by it, and again to reverse the order. The **Sort by** menu does the same, covering when a task was added or last updated, title, due date, priority or status. The rest of the feature scope is still to be decided.

This is a personal app: no one else is expected to use it.

## Tech stack

Chosen to fit within Cloudflare's free tier.

| Layer | Choice |
|---|---|
| Language | TypeScript |
| Frontend | React with Vite |
| Styling | Tailwind CSS with shadcn/ui |
| Drag and drop | dnd-kit |
| API | Hono on Cloudflare Workers |
| Database | Cloudflare D1 (SQLite) |
| Data access | Drizzle |
| Login | Cloudflare Access, limited to the owner's email |
| Testing | Vitest and Playwright |

Local development uses Wrangler, which runs a local copy of D1, so no Cloudflare account is needed until deployment.

shadcn/ui and Playwright are not installed yet. They will be added when first needed.

`@cloudflare/vite-plugin` is kept on version 1, because version 2 no longer reads `wrangler.jsonc`.

## Running it locally

Requires Node.js.

```powershell
npm install
```

```powershell
npm run db:migrate
```

```powershell
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
|---|---|
| `npm test` | Runs the unit tests |
| `npm run build` | Type-checks and builds for production |
| `npm run db:generate` | Creates a migration after changing `src/worker/schema.ts` |
| `npm run db:migrate` | Applies migrations to the local database |
| `npm run db:seed` | Adds the sample projects, tasks and templates in `seed.sql` to the local database |

## Before deploying

Set up Cloudflare Access first, so that only your email can reach the app. The public `workers.dev` address is turned off in `wrangler.jsonc` until then. You will also need to create the D1 database and put its ID in that file.

## Ideas for core features

These are candidates, not commitments.

- Projects that group related work
- Tasks with a title, description, assignee, due date, priority and status
- Board view (Kanban) and list view
- Subtasks and dependencies
- Comments and activity history

## Project docs

- [LESSONS.md](LESSONS.md): lessons learned about how to work on this project
