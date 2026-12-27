# Lessons

Lessons learned while working on this project. Add new ones as they come up.

## Don't ask to commit after making changes

After making changes, report what changed and stop. Don't end by asking whether to commit them. Commit only when asked to.

## Only test when asked

Don't test every change. Make the change and report it, saying that it hasn't been tested. Test (in the browser, by running the tests or otherwise) only when asked to.

## Start the dev server in each new chat

At the start of every new chat, start the dev server (the configuration in `.claude/launch.json`).

Check that it actually started before saying so (`preview_logs`, or look at the page). If `vite` is not recognized, the dependencies are not installed: run `npm ci`, then `npm run db:migrate`.
