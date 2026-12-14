-- Sample projects and tasks for trying out the app. Load with: npm run db:seed
--
-- It only adds. A project is created if no project has that name or key, and its tasks are
-- added only while it has none, so running this twice does not create duplicates.
--
-- The "days" column is the due date counted from the day you run this:
-- negative is in the past, 0 is today, NULL means no due date.
-- Task numbers (the 3 in JAP-3) are assigned by the database.

INSERT INTO projects (name, key)
SELECT 'Website redesign', 'WEB'
WHERE NOT EXISTS (SELECT 1 FROM projects WHERE name = 'Website redesign' OR key = 'WEB');

WITH v(title, status, priority, days, description) AS (VALUES
  ('Audit the current pages', 'done', 'medium', -20, 'List every page and note which ones to keep, merge or drop.'),
  ('Pick a colour palette', 'done', 'low', -14, ''),
  ('Sketch the new home page', 'done', 'high', -9, ''),
  ('Write copy for the About page', 'in_progress', 'medium', -2, 'Keep it short. One paragraph on background, one on current work.'),
  ('Build the navigation menu', 'in_progress', 'high', 1, 'Needs to collapse on small screens.'),
  ('Compress the images', 'todo', 'low', NULL, ''),
  ('Fix broken links', 'todo', 'high', -4, 'The footer links to two pages that no longer exist.'),
  ('Add a contact form', 'todo', 'medium', 6, ''),
  ('Test on a phone', 'todo', 'medium', 9, ''),
  ('Decide whether to keep the blog, move it somewhere else, or retire it and redirect the old posts', 'todo', 'low', 30, '')
)
INSERT INTO tasks (project_id, title, status, priority, due_date, description)
SELECT p.id, v.title, v.status, v.priority, date('now', v.days || ' days'), v.description
FROM projects p, v
WHERE p.name = 'Website redesign' AND NOT EXISTS (SELECT 1 FROM tasks t WHERE t.project_id = p.id);

INSERT INTO projects (name, key)
SELECT 'Kitchen renovation', 'KIT'
WHERE NOT EXISTS (SELECT 1 FROM projects WHERE name = 'Kitchen renovation' OR key = 'KIT');

WITH v(title, status, priority, days, description) AS (VALUES
  ('Set a budget', 'done', 'high', -30, ''),
  ('Measure the room', 'done', 'medium', -25, 'Include window and door positions, and where the outlets are.'),
  ('Get three quotes', 'in_progress', 'high', -1, 'Two received so far. Chase the third.'),
  ('Choose cabinet fronts', 'in_progress', 'medium', 5, ''),
  ('Order the countertop', 'todo', 'high', 12, 'Cannot be measured until the cabinets are in.'),
  ('Pick a backsplash tile', 'todo', 'low', 21, ''),
  ('Clear out the cupboards', 'todo', 'medium', 0, ''),
  ('Set up a temporary kitchen', 'todo', 'medium', 14, 'Kettle, microwave and toaster in the dining room.'),
  ('Book the electrician', 'todo', 'high', 3, '')
)
INSERT INTO tasks (project_id, title, status, priority, due_date, description)
SELECT p.id, v.title, v.status, v.priority, date('now', v.days || ' days'), v.description
FROM projects p, v
WHERE p.name = 'Kitchen renovation' AND NOT EXISTS (SELECT 1 FROM tasks t WHERE t.project_id = p.id);

INSERT INTO projects (name, key)
SELECT 'Trip to Japan', 'JAP'
WHERE NOT EXISTS (SELECT 1 FROM projects WHERE name = 'Trip to Japan' OR key = 'JAP');

WITH v(title, status, priority, days, description) AS (VALUES
  ('Check passport expiry date', 'done', 'high', -10, ''),
  ('Book flights', 'done', 'high', -6, ''),
  ('Reserve a hotel in Kyoto', 'in_progress', 'high', 2, 'Somewhere within walking distance of a train station.'),
  ('Plan day trips', 'todo', 'low', 45, 'Nara and Hakone are the front runners.'),
  ('Look into a rail pass', 'todo', 'medium', 20, 'Compare the pass price with buying single tickets.'),
  ('Buy travel insurance', 'todo', 'medium', 25, ''),
  ('Learn a few phrases', 'todo', 'low', NULL, ''),
  ('Tell the bank about the trip', 'todo', 'low', 50, '')
)
INSERT INTO tasks (project_id, title, status, priority, due_date, description)
SELECT p.id, v.title, v.status, v.priority, date('now', v.days || ' days'), v.description
FROM projects p, v
WHERE p.name = 'Trip to Japan' AND NOT EXISTS (SELECT 1 FROM tasks t WHERE t.project_id = p.id);

-- Left empty on purpose, to show how a project with no tasks looks.
INSERT INTO projects (name, key)
SELECT 'Someday ideas', 'SOM'
WHERE NOT EXISTS (SELECT 1 FROM projects WHERE name = 'Someday ideas' OR key = 'SOM');

-- Example task templates. A template whose name is already taken is left alone.
INSERT OR IGNORE INTO task_templates (name, title, priority, description) VALUES
('Bug report', 'Bug: ', 'high', 'Summary:
What is broken, in a sentence or two.

Steps to reproduce:
1.
2.
3.

Expected result:

Actual result:

How often it happens (always, sometimes, once):

Environment (device, operating system, browser, app version):

Screenshots or error messages:

Workaround, if any:'),
('New feature', 'Feature: ', 'medium', 'Problem:
What is hard or impossible to do today?

Who needs it and why:

Proposed solution:

Done when:
-
-

Out of scope:

Alternatives considered:

Design notes, mockups or links:

Dependencies and risks:'),
('Research', 'Research: ', 'medium', 'Question to answer:

Why it matters:

What is known already:

Time limit:

Findings:

Decision or next step:'),
('Release checklist', 'Release: ', 'medium', 'Version:

Changes included:

Before releasing:
- Tests pass
- Data backed up
- README updated

After releasing:
- Check the main screens work
- Note how to roll back');
