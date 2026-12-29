# Lint and format toolchain evaluation: Biome, oxlint, dprint

Decision record for [#36](https://github.com/sergnio/sergn.io/issues/36). Measured on this repository on
2026-12-29, at commit `bd9fe7c`. Nothing here changes `npm run lint` or `npm run check:format`.

## Recommendation

**No-go for now: keep ESLint + Prettier.** None of the candidates keeps every protection the current
setup gives. CI would save about 10 seconds a run, about 5% of the job. That is not enough to give up
rules or to depend on alpha features.

- **Biome: no-go.** It is the fastest (lint and format together in about 70 ms against about 6 s
  today), and its formatter is close to Prettier (5 files differ). But it catches 4 of the 11 probe
  rules, where ESLint catches all 11. Its type-based rules missed real cases and reported a false
  positive. It cannot autofix `function name() {}` into `const name = () =>`, and it cannot run
  ESLint plugins, so there is no way to fill the gaps.
- **oxlint + oxfmt: not yet, and the candidate to revisit.** oxlint catches 10 of the 11 probe rules,
  including the three type-aware ones. Through its ESLint-compatible JS plugin support, it runs the
  same `eslint-plugin-prefer-arrow-functions` the arrow-function PR adds, and the autofix output
  matches ESLint's. oxfmt matches Prettier on all but 4 files. It loses
  `@typescript-eslint/naming-convention`. Type-aware linting and JS plugins were both announced as
  alpha (December 2025 and March 2026), and this repository would rely on both.
- **dprint: no-go.** It is a formatter only, and it is not Prettier-compatible: 62 files change
  (+1364/-1051 lines) even with import sorting turned off.

Revisit when oxlint's type-aware linting and JS plugins leave alpha, or sooner if lint time starts to
matter (for example if the codebase grows several times larger). The migration plan below is written for
that day.

## What the current setup actually enforces

`eslint .` lints 100 files (62 `.ts`, 38 `.tsx`). `eslint --print-config` on a route file resolves 69
enabled rules from `@tanstack/eslint-config` 0.4.0 after the overrides in `eslint.config.js`:

| Group                             | Rules | Notes                                                                                                                             |
| --------------------------------- | ----: | --------------------------------------------------------------------------------------------------------------------------------- |
| ESLint core                       |    44 | Mostly `eslint:recommended`, plus `no-var`, `prefer-const`, `no-shadow` (warn)                                                    |
| `@typescript-eslint`              |    18 | Three are type-aware: `no-unnecessary-condition`, `no-unnecessary-type-assertion`, `no-for-in-array`                              |
| `import` (eslint-plugin-import-x) |     5 | `consistent-type-specifier-style`, `first`, `newline-after-import`, `no-commonjs`, `no-duplicates`. Ordering rules are turned off |
| `node` (eslint-plugin-n)          |     1 | `prefer-node-protocol`                                                                                                            |
| `@stylistic`                      |     1 | `spaced-comment`                                                                                                                  |

The issue lists React/hooks, TanStack and Sanity coverage as things to keep. **None of those is enforced
today.** The TanStack config ships no React, React hooks, TanStack Router/Query or Sanity rules, and
`eslint.config.js` adds none. So no candidate can lose them. Both Biome and oxlint ship React hooks rules
natively, so adopting either would make adding them cheap. That is a possible gain, not a parity
requirement.

Prettier checks 140 files: TypeScript, `.mjs`, `.js`, JSON, CSS, Markdown, YAML and the web manifest.

## Speed

All runs use [hyperfine](https://github.com/sharkdp/hyperfine) with 1 warmup and 5 runs, on a cold
cache unless stated. The sandbox is an 18-core arm64 Linux VM. The "4 cores" column pins each process
to 4 cores with `taskset` to approximate the 4-vCPU `ubuntu-latest` runner. It is not a CI measurement.

| Command                                                | 18 cores (mean) | 4 cores (mean) |
| ------------------------------------------------------ | --------------: | -------------: |
| `eslint .` (today)                                     |          4.59 s |         4.39 s |
| `eslint --cache .`, warm cache (not used today)        |          0.60 s |              - |
| `prettier --check .` (today)                           |          1.36 s |         1.61 s |
| `biome lint .`                                         |           50 ms |              - |
| `biome format .` (check only)                          |           42 ms |              - |
| `biome ci .` (lint and format together)                |           65 ms |          75 ms |
| `oxlint .`, syntax rules only                          |           38 ms |          29 ms |
| `oxlint .`, type-aware, no JS plugin                   |          820 ms |              - |
| `oxlint .`, type-aware with the `@stylistic` JS plugin |          1.01 s |         924 ms |
| `oxfmt --check .`                                      |           81 ms |          84 ms |
| `dprint check`                                         |           45 ms |              - |
| `tsc --noEmit`, root project only (reference)          |          1.97 s |              - |

Type-aware oxlint spends most of its time in `tsgolint`, which builds the TypeScript program. That is
why it costs about as much as half a `tsc` run, and why it showed 9 to 13 s of system CPU on 18 cores.

**CI today**, from the step timings of the last three green `CI` runs on `main` (GitHub Actions API):

| Step                   | Run 52607072481 | Run 52392325995 | Run 50332181382 |
| ---------------------- | --------------: | --------------: | --------------: |
| `npm ci`               |            98 s |            82 s |            49 s |
| `npm run lint`         |            10 s |             8 s |             7 s |
| `npm run check:format` |             4 s |             3 s |             2 s |
| `npm run test:e2e`     |            75 s |            56 s |            47 s |
| Whole job              |           243 s |           194 s |           143 s |

Lint and format together take 9 to 14 s of a 143 to 243 s job. Switching to oxlint + oxfmt would cut
that to roughly 1 to 2 s, and Biome to well under 1 s. Either way CI saves about 8 to 12 s a run, about
5%. I could not run the candidates in GitHub Actions from this sandbox, so these CI savings are
estimates from local runs, not CI measurements.

Locally, the editor lints one file on save, so the whole-repository number barely matters there.
`eslint --cache` already brings a repeat `eslint .` down to 0.6 s.

Install footprint, measured in an empty project: ESLint + `@tanstack/eslint-config` + Prettier is 146
lockfile entries and 73 MB. Biome is 11 entries and 77 MB, because npm installs both the glibc and musl
binaries on Linux. oxlint + `oxlint-tsgolint` + oxfmt is 48 entries and 57 MB. `npm ci` would not get
noticeably faster.

## Rule coverage

Two sources: each tool's own migration command run against the resolved ESLint config, and a probe file
with one violation for each rule most likely to be lost
([`lint-format-spike/probe-rules.ts.txt`](lint-format-spike/probe-rules.ts.txt)).

| Probe violation                                 | ESLint | Biome                                        | oxlint                                  |
| ----------------------------------------------- | :----: | -------------------------------------------- | --------------------------------------- |
| `import ... from 'fs'` (`prefer-node-protocol`) |  yes   | yes (`useNodejsImportProtocol`)              | yes (`unicorn/prefer-node-protocol`)    |
| Same module imported twice (`no-duplicates`)    |  yes   | no, not implemented                          | yes                                     |
| No blank line after imports                     |  yes   | no, not implemented                          | yes                                     |
| `//comment` (`spaced-comment`)                  |  yes   | no, conflicts with its formatter             | yes, through the `@stylistic` JS plugin |
| `@ts-ignore` with no description                |  yes   | different rule: bans `@ts-ignore` outright   | yes                                     |
| `new RegExp('[')` (`no-invalid-regexp`)         |  yes   | no, not implemented                          | yes                                     |
| Method signature in an interface                |  yes   | yes (`useConsistentMethodSignatures`)        | yes                                     |
| Type parameter not named `T` or `TName`         |  yes   | not without false positives (below)          | **no**, not implemented                 |
| Always-truthy condition (type-aware)            |  yes   | **no** (`noUnnecessaryConditions` missed it) | yes, via `tsgolint`                     |
| Useless `as string` (type-aware)                |  yes   | **no** (nursery `noUselessTypeAssertion`)    | yes, via `tsgolint`                     |
| `for...in` over an array (type-aware)           |  yes   | broader: `noForIn` bans every `for...in`     | yes, via `tsgolint`                     |
| **Caught**                                      | **11** | **4**                                        | **10**                                  |

Counts are rows. Biome's 4 include its "different rule" and "broader" rows. `run.sh` prints
diagnostics, so it shows 12 for ESLint, whose `import/no-duplicates` reports both imports.

### Biome 2.6.12

`biome migrate eslint` maps 64 of the 69 rules. It cannot load `eslint.config.js` directly: the
`@stylistic` plugin prints a deprecation warning, which Biome treats as a failed load, so I fed it the
resolved rules. Five rules are unmapped. `no-invalid-regexp`, `import/newline-after-import` and
`import/no-duplicates` are not implemented. `spaced-comment` conflicts with the formatter.
`node/prefer-node-protocol` is reported as unknown only because of the plugin alias; it maps by hand to
`useNodejsImportProtocol`.

"Mapped" overstates parity:

- **`useNamingConvention` cannot be limited to type parameters.** Biome applies its default
  conventions to every other identifier, and a catch-all convention does not switch them off. On this
  repository it flags 15 correct names, such as HTTP headers (`Location`, `Authorization`), env vars
  (`VITE_CONTENT_SOURCE`) and Sanity's `S`. The rule has to be dropped.
- **Type-aware rules use Biome's own inference, not the TypeScript compiler.** `noUnnecessaryConditions`
  missed the probe, and it reported `if (!countedInitial.current)` in
  `src/components/analytics.tsx:21` as always truthy, although `countedInitial` is `useRef(false)`. That
  false positive appears only when `routeTree.gen.ts` is excluded from Biome's file set. A rule whose
  answer depends on which files are in scope cannot gate CI.
- **Several mappings are broader than the original.** `noEmptyBlockStatements` (for
  `no-empty-static-block`) flags 3 empty test mocks. `noForIn` bans all `for...in`. `noTsIgnore`
  replaces "explain the ignore" with "never ignore".
- Biome cannot load ESLint plugins. Its own plugin system uses GritQL patterns, which can report but
  cannot run existing ESLint rules.

### oxlint 1.100.0 (with oxlint-tsgolint 7.1.2000)

`@oxlint/migrate` maps 66 of 69 rules and puts `@stylistic/spaced-comment` behind a JS plugin. The three
skipped rules:

- `no-octal`: unsupported, and redundant, because ES modules are always strict mode. No loss.
- `node/prefer-node-protocol`: maps by hand to `unicorn/prefer-node-protocol`. No loss.
- `@typescript-eslint/naming-convention`: **lost.** Running it from `@typescript-eslint/eslint-plugin`
  as a JS plugin fails, because the rule asks for TypeScript parser services that oxlint does not
  provide. The code declares 3 generic type parameters today (all named `T`), so the practical loss is
  small, but it is a loss. Keeping it would mean keeping ESLint for one rule.

Type-aware rules run through `tsgolint`, a separate binary built on the Go port of TypeScript. It caught
all three type-aware probe violations and reported nothing on the real code, the same as ESLint. Both
`tsgolint` and JS plugins are alpha, per the Oxc
[type-aware alpha](https://oxc.rs/blog/2025-12-08-type-aware-alpha) and
[JS plugins alpha](https://oxc.rs/blog/2026-03-11-oxlint-js-plugins-alpha) announcements. I did not
confirm whether either has since left alpha.

### dprint

dprint has no linter, so it can only replace Prettier, not ESLint.

## Formatting diff against Prettier

Each formatter was configured to match `prettier.config.js` (no semicolons, single quotes, trailing
commas, width 80) and run with `--write` over a scratch copy of the tree.

| Formatter     | Files changed | Lines         | What changes                                                                                                                                                                                          |
| ------------- | ------------: | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| oxfmt 0.85.0  |             4 | +12 / -4      | Long union types are broken one member per line where Prettier keeps them on one line (`e2e/brand.spec.ts`, `e2e/performance.spec.ts`, `src/lib/content-types.ts`, `studio/schemaTypes/location.ts`). |
| Biome 2.6.12  |             5 | +13 / -5      | Three of the same union-type changes, `await import(...)` wrapped differently in `studio/deskStructure.ts`, and blank lines added around fenced code inside list items in `docs/aeo.md`.              |
| dprint 0.67.2 |            62 | +1364 / -1051 | JSX ternaries and template literals laid out differently in 52 TypeScript files, `unicode-range` split one value per line in `src/fonts.css`, and Markdown and `package.json` changes.                |

Notes:

- oxfmt also formats TOML by default, which Prettier does not; `netlify.toml` has to be excluded or it
  gets reindented.
- Biome needs CSS and YAML quote style set separately, or it rewrites every CSS string and the
  workflow files to double quotes. With those set, the numbers above are what is left.
- dprint sorts imports by default (86 files changed before I set `module.sortImportDeclarations` to
  `maintain`). Even then, JSX layout is a different style, not a Prettier clone.

oxfmt's and Biome's diffs are small and look like style differences, not breakage. Either could be
adopted as a one-commit reformat.

## Autofix

| Tool   | Autofix                                                                                                                                                                   |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint | `eslint --fix`. 6 of its 12 probe diagnostics are fixable.                                                                                                                |
| Biome  | `biome check --write`. "Safe" fixes by default, "unsafe" ones with `--unsafe`. `biome check --write` formats and fixes in one pass.                                       |
| oxlint | `oxlint --fix`, plus `--fix-suggestions` and `--fix-dangerously`. Fixes from JS plugins are applied too (verified below). Run oxfmt after, since fixes are not formatted. |

## `const name = () =>` with implicit returns

A separate PR adds `eslint-plugin-prefer-arrow-functions` (`allowNamedFunctions: false`,
`returnStyle: 'implicit'`) and `arrow-body-style: as-needed`, both autofixed. I checked each candidate
against [`probe-arrow.ts.txt`](lint-format-spike/probe-arrow.ts.txt) (a function declaration, a block-body
arrow and a function expression) and
[`probe-component.tsx.txt`](lint-format-spike/probe-component.tsx.txt) (a named component and a
default-exported one).

**ESLint, with the PR's config:** all three functions and the named component are rewritten to
`const name = (...) => expression`. `export default function Page()` stays, because an arrow cannot
be a named default export.

**oxlint: yes, with autofix, using the same plugin.** Loading `eslint-plugin-prefer-arrow-functions`
4.0.0 through `jsPlugins` ([`oxlintrc.arrow.spike.json`](lint-format-spike/oxlintrc.arrow.spike.json))
and running `oxlint --fix` produced output identical to ESLint's. oxlint's native rules can't do it
alone. `func-style: expression` reports declarations but has no fix, and `arrow-body-style` fixes block
bodies but leaves a line break for the formatter to clean up. JS plugins are alpha, so this capability
is too.

**Biome: detects it, but cannot autofix it.**
([`biome.arrow.spike.json`](lint-format-spike/biome.arrow.spike.json))

- `useConsistentArrowReturn` (stable, safe fix) gives the implicit return.
- `useArrowFunction` (stable, safe fix) converts function expressions. It deliberately skips
  declarations.
- `nursery/useConsistentFunctionStyle` with `style: expression` reports `function declared()` but has
  **no fix**.
- `nursery/useReactFunctionComponentDefinition` with `namedComponents: arrowFunction` converts named
  components with an unsafe fix. It cannot handle `export default function`.

So under Biome, every non-component function declaration would need a hand edit. The ESLint PR fixes
those automatically. A GritQL plugin could report the pattern, but GritQL plugins cannot fix.

**dprint:** not applicable; formatter only.

## Editor and CI integration

The project's checked-in JetBrains settings run ESLint fix-on-save and Prettier on save
(`.idea/jsLinters/eslint.xml`, `.idea/prettier.xml`).

- **ESLint + Prettier:** built into WebStorm and IntelliJ, already configured.
- **Biome:** official VS Code extension and a JetBrains plugin, both on Biome's language server, with
  format and fix on save. Replacing the two checked-in `.idea` settings would be a setup step for
  every machine.
- **oxlint / oxfmt:** the [Oxc editor docs](https://oxc.rs/docs/guide/usage/linter/editors) list VS
  Code and JetBrains through the `oxlint --lsp` and `oxfmt --lsp` language servers. I could not confirm
  the JetBrains setup steps, or whether oxfmt runs on save there. The December 2025 alpha post said
  editors did not yet show JS plugin diagnostics, so `spaced-comment` and the arrow-function rule would
  appear only on the command line.
- **dprint:** VS Code and JetBrains plugins exist.
- **None of the editor integrations was tried in an IDE**; this sandbox has none.

CI is the same for all three: each ships an npm package with prebuilt binaries, so the
`npm ci && npm run lint && npm run check:format` steps in `.github/workflows/ci.yml` keep working once
the scripts point at the new tool. oxlint type-aware mode also needs `oxlint-tsgolint` installed.
Biome has a `biome ci` command that runs lint and format in one pass and can emit GitHub annotations
(`--reporter=github`).

## Migration cost

| Candidate      | Work                                                                                                                                                                                                                                                                                                                                                                              |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| oxlint + oxfmt | Small. Configs are generated (`@oxlint/migrate`, `oxfmt --migrate prettier`) and need 3 hand edits. Reformat 4 files. The arrow-function plugin carries over as a JS plugin. Swap the scripts, add `oxlint-tsgolint`, update the `.idea` settings. Accept the loss of `naming-convention`, or keep ESLint for that one rule, which would give back most of the simplicity.        |
| Biome          | Medium. Configs are generated, but `useNamingConvention` has to go and the broader rules need tuning. Reformat 5 files. Lose 4 rules outright and 2 type-aware rules in practice. Hand-convert every function declaration, since the arrow-function rule has no autofix. Or keep ESLint alongside for the type-aware and arrow rules, which erases the speed and simplicity gain. |
| dprint         | High for no gain. Reformat 62 files to a non-Prettier style and keep ESLint anyway.                                                                                                                                                                                                                                                                                               |

## Migration plan, for when oxlint is revisited

1. Confirm that `tsgolint` type-aware linting and JS plugins are out of alpha, and that the editor shows
   JS plugin diagnostics.
2. Re-run [`lint-format-spike/run.sh`](lint-format-spike/run.sh). The probe should still show oxlint
   catching 10 of 11 rules, the arrow-function step should still print `MATCH`, and the oxfmt
   diff should still be small.
3. In one PR, add `oxlint`, `oxlint-tsgolint` and `oxfmt` as devDependencies. Copy
   `lint-format-spike/oxlintrc.spike.json` to `.oxlintrc.json` with the arrow-function rules from
   `oxlintrc.arrow.spike.json` merged in, and `oxfmtrc.spike.json` to `.oxfmtrc.json`. Add
   `lint:oxlint` and `check:format:oxfmt` scripts, and run them in CI **next to** the existing
   `lint` and `check:format`. That keeps every current gate.
4. After a couple of weeks of both agreeing, make the switch in one PR: reformat the few files oxfmt
   changes, point `lint` and `check:format` at oxlint and oxfmt, delete `eslint.config.js`,
   `prettier.config.js` and their dependencies, and update `.idea` and the README. Note the dropped
   `naming-convention` rule in the PR.
5. Rollback is a revert of that one PR.

## Reproducing

[`lint-format-spike/run.sh`](lint-format-spike/run.sh) installs the pinned candidate versions into a
temporary directory, copies the committed tree to a scratch git repository, drops in the spike configs,
and runs the following there:

- each candidate as the equivalent of `npm run lint` and `npm run check:format`;
- the formatter diffs;
- the rule probe;
- the arrow-function autofix comparison: `eslint --fix` with the arrow-function PR's settings, then
  `oxlint --fix` with the same plugin, then a `MATCH` or `DIFFER` line comparing the two, then Biome;
- hyperfine, if it is installed.

It never touches the working tree, `package.json` or the lockfile. The spike configs live beside it:
`biome.spike.json`, `oxlintrc.spike.json`, `oxfmtrc.spike.json`, `dprint.spike.json`, plus the two
arrow-function configs. They are named so that none of the tools picks them up automatically.

Run it with `bash docs/lint-format-spike/run.sh` after `npm ci`. Its timings come from one hyperfine
pass on a machine also running the other steps, so they are noisier than the table above.
