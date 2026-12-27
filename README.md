# Hive

A project management app in the realm of Asana and Jira, for planning work, tracking tasks and seeing progress.

## Status

Live at https://project-manager.freyjashelton.workers.dev and invite only: you need to be on the list to sign in (see [Signing in with Google](#signing-in-with-google)).

Everyone invited sees and can change the same projects, tasks and templates.

### Projects

- Add, rename and delete projects. Deleting a project also deletes its tasks.
- Each project has a key, such as `JAP`. Rename or delete a project, or change its key, from the three-dot menu that appears when you hover over it.
- New projects are added with **+ New project** under the list of projects.

### Tasks

- Each task has a status (To do, In progress or Done), a priority (Low, Medium or High), an optional due date and a description.
- Tasks are numbered in the order they are created (`JAP-1`, `JAP-2`...). A deleted task's number is not used again.
- **Create task**, next to the search box, opens a pop-up where you choose the project and fill in the task. Tick **Create another** to keep it open for the next one.
- Clicking a task opens the same pop-up to change or delete it. **Open as page** shows the task on a page of its own.
- A task can have subtasks, added from its pop-up or page. They are tasks with their own identifiers, and are deleted with their parent.
- Unfinished tasks past their due date are marked overdue.

### Views, search and sorting

- Tasks can be shown as a table (name with its key, priority, due date, status, created and updated) or as a board, where you drag a card by its title to another column.
- The search box at the top finds tasks in all projects.
- A project's tasks can be filtered by search text (identifiers, titles and descriptions), status, priority and due date.
- Click a column header in the table to sort by it, and again to reverse the order. The **Sort by** menu does the same, covering when a task was added or last updated, title, due date, priority or status.

### Descriptions and comments

- Descriptions, in tasks and templates, have a formatting toolbar and are saved as Markdown.
- You can paste or drop images into descriptions. These are kept in the database, and large ones are shrunk.
- Opening a task shows its comments underneath, newest first or oldest first, where you can add and delete them.
- In a description or comment, `#` before a task's identifier, such as `#WEB-6`, links to that task. Typing `#` offers a list of tasks in the same project to pick from (in a template, which has no project, tasks from all of them).

### Templates

- Templates fill in a title, description and priority.
- Save one with **Save as template** in the task pop-up, then pick it from the **Template** list, where **Edit template** opens it on its own page.
- To use a template on a task that already exists, open the task, pick it from **Apply template**, then save. A title ending in a colon goes in front of the task's title, the description goes above the task's own with a line between, and the priority is replaced. Picking another before saving takes the first one out.
- In the sidebar, pick a template to edit or delete it, or **+ New template** to create one.

### Sidebar and addresses

- Projects and templates are listed in a sidebar, which the **☰** button hides or shows. Click the **Projects** or **Templates** heading to collapse that list.
- The address shows what is open, such as `#project/WEB` or `#task/WEB-6`.

## Tech stack

Chosen to fit within Cloudflare's free tier.

| Layer | Choice |
|---|---|
| Language | TypeScript |
| Frontend | React with Vite |
| Styling | Tailwind CSS with shadcn/ui |
| Drag and drop | dnd-kit |
| Rich text | Tiptap |
| API | Hono on Cloudflare Workers |
| Database | Cloudflare D1 (SQLite) |
| Data access | Drizzle |
| Login | Cloudflare Access with Google, limited to invited emails |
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

## Deploying

Deployed at https://project-manager.freyjashelton.workers.dev. The app has no login of its own: **Cloudflare Access protects it**, so don't turn Access off while the address is on, or anyone with the address could read and delete the data. To deploy changes, run `npm run build`, then `npx wrangler deploy`. If there are new migrations, first run `npx wrangler d1 migrations apply DB --remote`.

The steps below are how it was first set up.

### First

1. Run `npm run build` and `npm test`.
2. Commit and push any fixes to `main`.
3. Create a free Cloudflare account, if you don't have one.

### Then, from the computer

1. Sign in, which opens a browser: `npx wrangler login`
2. Create the database: `npx wrangler d1 create project-manager`
3. Put the ID it prints in `wrangler.jsonc`, in place of the placeholder `database_id`.
4. Create the tables: `npx wrangler d1 migrations apply DB --remote`
5. Build and deploy: `npm run build`, then `npx wrangler deploy`. The app has no public address yet.
6. In the Cloudflare dashboard, open the Worker's **Security** tab, choose **Enable access**, then **All traffic** and the **Cloudflare account members** policy.
7. In `wrangler.jsonc`, set `workers_dev` to `true` (leave `preview_urls` as `false`), then build and deploy again.
8. Open the address in a private window and check that it asks you to sign in.

The live database starts empty. Projects and tasks in the local database are not copied to it.

### Or, without using the computer

Cloudflare can deploy from the GitHub repo instead. Create the D1 database (`project-manager`) in the dashboard and put its ID in `wrangler.jsonc`, then push. Under Workers & Pages, import the repo with the build command `npm run build` and the deploy command `npx wrangler d1 migrations apply DB --remote && npx wrangler deploy`. If the deploy is not allowed to update the database, change its permissions. Then continue from step 6 above, pushing the change in step 7.

## Signing in with Google

Cloudflare Access handles the sign-in, so the app has no code for it. All of this is done in dashboards. Your team name is under **Zero Trust > Settings**.

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project. Under **APIs & Services > Credentials**, configure the consent screen with the **External** audience. While it is in testing, add each person as a test user, or publish it.
2. Create an OAuth client of type **Web application**, with:
   - Authorized JavaScript origin: `https://<team-name>.cloudflareaccess.com`
   - Authorized redirect URI: `https://<team-name>.cloudflareaccess.com/cdn-cgi/access/callback`
3. In the Cloudflare dashboard, under **Zero Trust > Integrations > Identity providers**, add **Google** with that client's ID and secret, then press **Test**.
4. Open the Access application for this Worker. Change its policy to **Allow**, with an **Include** rule using the **Emails** selector, and list your own address and each person you invite. Don't include **Everyone**.
5. Open the app in a private window and check that Google sign-in works, and that an address not on the list is refused.

The round button at the right of the header shows who is signed in and has **Sign out**. It only works on the deployed site. Signing out ends the Cloudflare session, not the Google one.

To invite or remove someone later, edit that list. Anyone on it can change and delete everything.

## Ideas for core features

These are candidates, not commitments.

- Projects that group related work
- Tasks with a title, description, assignee, due date, priority and status
- Board view (Kanban) and list view
- Subtasks and dependencies
- Comments and activity history

## Project docs

- [LESSONS.md](LESSONS.md): lessons learned about how to work on this project
