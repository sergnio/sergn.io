# Summary: issue #36, evaluate Biome, oxlint and dprint

## What I did

- Read issue #36. It has no comments. Its acceptance criteria are: rule coverage retained or lost,
  timings, formatting diff size, a comparison of all three tools, a go/no-go, and a demo branch that
  leaves the default toolchain alone.
- Measured everything on this repository. Biome 2.6.12, oxlint 1.100.0 with oxlint-tsgolint
  7.1.2000, oxfmt 0.85.0 and dprint 0.67.2 were installed in a scratch directory under `/tmp` and run
  against a scratch copy of the tree.
- Wrote `docs/lint-format-evaluation.md`. It covers:
  - speed, locally and from real CI step timings;
  - rule coverage, from each tool's migration command and an 11-rule probe file;
  - formatter diffs against Prettier;
  - autofix;
  - the `const name = () =>` question;
  - editor and CI integration;
  - migration cost, the recommendation, and a migration plan.
- Added `docs/lint-format-spike/`:
  - the spike configs (named `*.spike.json` so no tool picks them up);
  - the probe fixtures (`.txt`, so ESLint, Prettier and tsc ignore them);
  - `run.sh`, which wires each candidate in as the equivalent of `npm run lint` and
    `npm run check:format` in a temp copy and reproduces every number.
- Added a one-line outcome pointer to the #36 entry in `docs/backlog.md`.
- Two commits. The first carries `Fixes #36`.

## Recommendation, in short

No-go for now; keep ESLint + Prettier.

- **oxlint + oxfmt** is the one to revisit. It caught 10 of 11 probe rules, including the type-aware
  ones. It runs `eslint-plugin-prefer-arrow-functions` as a JS plugin, with autofix output identical
  to ESLint's. oxfmt differs from Prettier on 4 files. Against that, it loses
  `naming-convention`, and type-aware linting and JS plugins are alpha.
- **Biome** caught 4 of 11. Its type rules missed cases and gave a false positive, and it cannot
  autofix function declarations into arrows.
- **dprint** reformats 62 files.
- **CI savings** would be about 10 s of a 143 to 243 s job.

## What I did not do

- **The default toolchain is unchanged**, as the task asked: no `package.json`, lockfile, CI or
  `.idea` changes.
- **No GitHub branch with the candidate wired into `package.json`.** The issue asks for "a branch"
  that demonstrates this. `run.sh` does the same wiring in a scratch copy instead, because the task
  said not to switch the toolchain and not to push.
- **CI timings for the candidates are estimates.** I could not run them in GitHub Actions. The
  "4 cores" column pins processes with `taskset` to approximate the runner.
- **Editor integrations are untested.** The sandbox has no IDE. JetBrains support for oxfmt on save
  is unconfirmed, and the doc says so.
- **Alpha status is as announced.** I did not confirm whether oxlint's type-aware linting or JS
  plugins have left alpha since the announcements (December 2025, March 2026).
- No PR opened, nothing pushed or merged.

## Test results

- `npm run lint`: pass. `npm run check:format`: pass. `npm run typecheck`: pass.
- `npm test`: 21 files, 253 tests pass.
- `shellcheck docs/lint-format-spike/run.sh`: clean.
- `bash docs/lint-format-spike/run.sh`, re-run from the committed tree:
  - every lint and format equivalent passes on current code;
  - probe counts are ESLint 12 diagnostics (11 rules), Biome 4, oxlint 10;
  - the formatter diffs and the arrow-function results match the doc.
- I did not run e2e tests. This is a docs-only change.

## What the reviewer should look at first

1. **The recommendation and the "What the current setup actually enforces" section** of
   `docs/lint-format-evaluation.md`. The issue assumes React/hooks, TanStack and Sanity rules exist
   today. `eslint --print-config` shows none do, so there is nothing of that kind to lose.
2. **The arrow-function section.** It answers the question the parallel PR raises. Only ESLint and
   oxlint (via JS plugin) autofix `function name()` into `const name = () =>`.
3. **Whether `run.sh` and the spike configs satisfy the "branch demonstrates" criterion.** If not, a
   follow-up branch could add `lint:oxlint` and `check:format:oxfmt` scripts next to the existing ones
   (step 3 of the migration plan).
