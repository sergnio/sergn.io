# Project instructions

- Every feature starts in its own git worktree on a branch off `main`. Never commit to `main` directly, and never reuse a branch or worktree another agent already has checked out - run `git worktree list` first to see what is taken.
- Before committing or pushing, run `github-account personal` for this `sergnio` repository. It pins the matching Git identity and SSH host. Verify with `github-account status`.
- Never add an agent name as a commit co-author.
- Open PRs ready for review, not as drafts; this overrides any global draft-first rule. Merging still needs the user's OK, since every merge to `main` deploys.
- Work is tracked in GitHub issues (`gh issue list`), not in this repo's Markdown. `docs/backlog.md` only indexes the exploration issues; a PR that finishes one says `Fixes #<issue-number>`.
- The public application is a statically prerendered TanStack Start site. See `README.md` for Sanity and Netlify configuration.
- Every collection but the blog publishes as a ranking, best first. `src/lib/content-types.ts` names them and `src/lib/content-contract.ts` fails the build for a recommendation with no rank; the Studio's drag-and-drop list is what assigns one. A non-recommendation sits outside the ranking, so it carries no rank and owes only a title, a slug and the notes saying why.
- Old slugs live on in each document's `previousSlugs`, which the build turns into 301s. Studio's Publish records them; a slug changed any other way (CLI, script) must append the old one itself.
- Wing rules live in `docs/wings-constitution.md`, the source of truth. Any wings issue, PR, review, or content change must follow it and link it; flag conflicts rather than working around them.
- Every test MUST follow `TESTING.md`.

## Maintaining this file

Keep this file for knowledge useful to almost every future agent session in this project.
Do not repeat what the codebase already shows; point to the authoritative file or command instead.
Prefer rewriting or pruning existing entries over appending new ones.
When updating this file, preserve this bar for all agents and keep entries concise.
