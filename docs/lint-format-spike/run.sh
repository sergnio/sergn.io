#!/usr/bin/env bash
# Reproduces the measurements in docs/lint-format-evaluation.md.
#
# Runs Biome, oxlint, oxfmt and dprint against a scratch copy of the committed
# tree, never the working tree, so nothing here can change the repository or
# the default toolchain. ESLint runs there too, as the reference for the
# arrow-function autofix comparison. Needs `npm ci` to have run at the repository root
# (the copy borrows its node_modules) and network access to the npm registry
# and plugins.dprint.dev. Timings need hyperfine and are skipped without it.
#
#   bash docs/lint-format-spike/run.sh
set -uo pipefail

ROOT=$(git rev-parse --show-toplevel)
SPIKE="$ROOT/docs/lint-format-spike"
WORK=$(mktemp -d)
TOOLS="$WORK/tools"
REPO="$WORK/repo"
trap 'rm -rf "$WORK"' EXIT

if [ ! -d "$ROOT/node_modules" ]; then
  echo "Run npm ci at the repository root first." >&2
  exit 1
fi

echo "== Installing the candidates into $TOOLS (not into the project)"
mkdir -p "$TOOLS"
(
  cd "$TOOLS" &&
    npm init -y >/dev/null &&
    npm install --no-audit --no-fund --silent \
      @biomejs/biome@2.6.12 oxlint@1.100.0 oxlint-tsgolint@7.1.2000 \
      oxfmt@0.85.0 dprint@0.67.2 eslint-plugin-prefer-arrow-functions@4.0.0 \
      @typescript-eslint/parser@8.69.0
) || exit 1
BIN="$TOOLS/node_modules/.bin"
OXLINT="$TOOLS/node_modules/oxlint/bin/oxlint"
DPRINT="$TOOLS/node_modules/dprint/dprint"
# oxlint looks for tsgolint in the project's node_modules; point it at ours.
OXLINT_TSGOLINT_PATH=$(
  cd "$TOOLS" &&
    node -p "require.resolve('@oxlint-tsgolint/' + process.platform + '-' + process.arch + '/tsgolint')"
)
export OXLINT_TSGOLINT_PATH
ARROW_PLUGIN=$(
  cd "$TOOLS" && node -p "require.resolve('eslint-plugin-prefer-arrow-functions')"
)
TS_PARSER=$(cd "$TOOLS" && node -p "require.resolve('@typescript-eslint/parser')")

echo "== Copying the committed tree to $REPO"
mkdir -p "$REPO"
git -C "$ROOT" archive HEAD | tar -x -C "$REPO"
ln -s "$ROOT/node_modules" "$REPO/node_modules"
[ -d "$ROOT/studio/node_modules" ] && ln -s "$ROOT/studio/node_modules" "$REPO/studio/node_modules"
rm -rf "$REPO/docs/lint-format-spike"
cp "$SPIKE/biome.spike.json" "$REPO/biome.json"
cp "$SPIKE/oxlintrc.spike.json" "$REPO/.oxlintrc.json"
cp "$SPIKE/oxfmtrc.spike.json" "$REPO/.oxfmtrc.json"
cp "$SPIKE/dprint.spike.json" "$REPO/dprint.json"
cd "$REPO" || exit 1
git init -q
for ignore_file in .git/info/exclude .prettierignore; do
  printf '%s\n' biome.json .oxlintrc.json .oxfmtrc.json dprint.json >>"$ignore_file"
done
git add -A
git -c user.name=spike -c user.email=spike@example.invalid commit -qm base

run() {
  local label=$1
  shift
  if "$@" >"$WORK/out.txt" 2>&1; then
    echo "PASS  $label"
  else
    echo "FAIL  $label"
    grep -v -e UNDICI -e trace-warnings "$WORK/out.txt" | head -20 | sed 's/^/      /'
  fi
}

echo
echo "== Equivalents of npm run lint"
run 'eslint . (current)' node_modules/.bin/eslint .
run 'biome lint .' "$BIN/biome" lint .
run 'oxlint . (type-aware, @stylistic JS plugin)' "$OXLINT" --deny-warnings .

echo
echo "== Equivalents of npm run check:format"
run 'prettier --check . (current)' node_modules/.bin/prettier --check .
for tool in biome oxfmt dprint; do
  case $tool in
    biome) "$BIN/biome" format --write . >/dev/null 2>&1 ;;
    oxfmt) "$BIN/oxfmt" . >/dev/null 2>&1 ;;
    dprint) "$DPRINT" fmt >/dev/null 2>&1 ;;
  esac
  echo "$tool vs Prettier: $(git diff --shortstat | sed 's/^ //')"
  git diff --stat | sed '$d' | sed 's/^/      /' | head -12
  git checkout -q -- .
done

echo
echo "== Rule probe (docs/lint-format-spike/probe-rules.ts.txt: 11 rules, diagnostics per tool)"
mkdir -p src/probe
cp "$SPIKE/probe-rules.ts.txt" src/probe/probe-rules.ts
cp "$SPIKE/probe-dep.ts.txt" src/probe/probe-dep.ts
echo "eslint caught: $(node_modules/.bin/eslint -f json src/probe 2>/dev/null |
  node -e "const r = JSON.parse(require('fs').readFileSync(0, 'utf8'))
    console.log(r.find((f) => f.filePath.endsWith('probe-rules.ts')).messages.length)")"
echo "biome caught:  $("$BIN/biome" lint --max-diagnostics=100 src/probe 2>&1 | grep -c '^src/probe/probe-rules.ts:')"
echo "oxlint caught: $("$OXLINT" -f unix src/probe 2>/dev/null | grep -c 'probe-rules.ts:')"
rm -rf src/probe

echo
echo "== Arrow-function autofix (probe-arrow.ts.txt, probe-component.tsx.txt)"
mkdir -p src/probe
cp "$SPIKE/probe-arrow.ts.txt" src/probe/arrow.ts
cp "$SPIKE/probe-component.tsx.txt" src/probe/component.tsx
git add -A && git -c user.name=spike -c user.email=spike@example.invalid commit -qm probe
node -e "
  const fs = require('fs')
  const c = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'))
  c.jsPlugins = [process.argv[2]]
  fs.writeFileSync(process.argv[3], JSON.stringify(c))
" "$SPIKE/oxlintrc.arrow.spike.json" "$ARROW_PLUGIN" "$WORK/oxlint-arrow.json"
# ESLint with the arrow-function PR's settings, as the reference output.
cat >"$WORK/eslint-arrow.config.mjs" <<CONFIG
import tsParser from '$(node -p "require('url').pathToFileURL(process.argv[1]).href" "$TS_PARSER")'
import preferArrow from '$(node -p "require('url').pathToFileURL(process.argv[1]).href" "$ARROW_PLUGIN")'

export default [
  {
    files: ['src/probe/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'prefer-arrow-functions': preferArrow },
    rules: {
      'prefer-arrow-functions/prefer-arrow-functions': [
        'error',
        { allowNamedFunctions: false, returnStyle: 'implicit' },
      ],
      'arrow-body-style': ['error', 'as-needed'],
    },
  },
]
CONFIG
echo "-- eslint with eslint-plugin-prefer-arrow-functions and arrow-body-style, --fix"
node_modules/.bin/eslint --no-config-lookup -c "$WORK/eslint-arrow.config.mjs" --fix src/probe >/dev/null 2>&1
git diff -- src/probe >"$WORK/eslint-arrow.diff"
grep '^[-+][^-+]' "$WORK/eslint-arrow.diff"
echo "   still reported after the fix:"
node_modules/.bin/eslint --no-config-lookup -c "$WORK/eslint-arrow.config.mjs" -f unix src/probe 2>/dev/null |
  grep '^src/probe' | sed 's/^/      /'
git checkout -q -- .
echo "-- oxlint with eslint-plugin-prefer-arrow-functions as a JS plugin, --fix"
"$OXLINT" -c "$WORK/oxlint-arrow.json" --fix src/probe >/dev/null 2>&1
git diff -- src/probe >"$WORK/oxlint-arrow.diff"
grep '^[-+][^-+]' "$WORK/oxlint-arrow.diff"
if [ ! -s "$WORK/eslint-arrow.diff" ]; then
  echo "DIFFER  eslint --fix changed nothing, so there is nothing to compare"
elif cmp -s "$WORK/eslint-arrow.diff" "$WORK/oxlint-arrow.diff"; then
  echo "MATCH   oxlint --fix output is identical to eslint --fix"
else
  echo "DIFFER  oxlint --fix output differs from eslint --fix (eslint -, oxlint +):"
  diff "$WORK/eslint-arrow.diff" "$WORK/oxlint-arrow.diff" | grep '^[<>]' |
    sed 's/^</-/; s/^>/+/; s/^/      /'
fi
git checkout -q -- .
echo "-- biome with useConsistentFunctionStyle, useConsistentArrowReturn,"
echo "   useArrowFunction and useReactFunctionComponentDefinition, --write --unsafe"
"$BIN/biome" lint --config-path="$SPIKE/biome.arrow.spike.json" --write --unsafe src/probe >/dev/null 2>&1
git diff -- src/probe | grep '^[-+][^-+]'
echo "   still reported after the fix:"
"$BIN/biome" lint --config-path="$SPIKE/biome.arrow.spike.json" src/probe 2>&1 | grep '^src/probe' | sed 's/ *━*$//; s/^/      /'
git reset -q --hard HEAD~1

if command -v hyperfine >/dev/null; then
  echo
  echo "== Timings (hyperfine, 1 warmup, 5 runs; failures ignored)"
  hyperfine -N -i --warmup 1 --runs 5 --style basic \
    -n 'eslint .' 'node_modules/.bin/eslint .' \
    -n 'prettier --check .' 'node_modules/.bin/prettier --check .' \
    -n 'biome ci . (lint + format)' "$BIN/biome ci ." \
    -n 'oxlint . (type-aware + JS plugin)' "$OXLINT ." \
    -n 'oxfmt --check .' "$BIN/oxfmt --check ." \
    -n 'dprint check' "$DPRINT check" 2>&1 | grep -E '^Benchmark|Time \(mean'
fi
