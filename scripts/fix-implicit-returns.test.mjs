import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { transform } from 'esbuild'
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const repoFile = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url))

const createProject = async (source) => {
  const directory = await mkdtemp(join(tmpdir(), 'implicit-returns-'))
  const reExport = (path) =>
    `export { default } from '${pathToFileURL(repoFile(path))}'\n`
  const file = join(directory, 'source.tsx')
  await Promise.all([
    writeFile(join(directory, 'package.json'), '{ "type": "module" }'),
    writeFile(join(directory, 'tsconfig.json'), '{ "include": ["*.tsx"] }'),
    writeFile(
      join(directory, 'eslint.config.js'),
      reExport('eslint.config.js'),
    ),
    writeFile(
      join(directory, 'prettier.config.js'),
      reExport('prettier.config.js'),
    ),
    writeFile(file, source),
  ])
  return { directory, file }
}

// Runs the command CI runs, with CI's parser mode, on a file holding `source`.
const runFixer = async (source) => {
  const { directory, file } = await createProject(source)
  try {
    const { stderr } = await promisify(execFile)(
      process.execPath,
      [repoFile('scripts/fix-implicit-returns.mjs')],
      {
        cwd: directory,
        // Node's own warnings would land in the stderr these tests assert on.
        env: { ...process.env, CI: 'true', NODE_NO_WARNINGS: '1' },
      },
    )
    return { code: await readFile(file, 'utf8'), stderr }
  } finally {
    await rm(directory, { recursive: true })
  }
}

const eslint = new ESLint({
  overrideConfig: {
    languageOptions: {
      // On CI the parser would otherwise lint the file on disk, not the source given here.
      parserOptions: { disallowAutomaticSingleRunInference: true },
    },
  },
})

const styleErrors = async (source) => {
  // The type-aware rules need a path that belongs to the TypeScript project.
  const [{ messages }] = await eslint.lintText(source, {
    filePath: 'src/components/back-to-list-link.tsx',
  })
  return messages
    .map(({ ruleId }) => ruleId)
    .filter((id) => ['arrow-body-style', 'no-restricted-syntax'].includes(id))
}

const answerOf = async (source) => {
  const { code } = await transform(source, {
    loader: 'tsx',
    jsxFactory: 'String',
  })
  return (await import(`data:text/javascript,${encodeURIComponent(code)}`))
    .answer
}

// Each case starts ESLint with the whole TypeScript toolchain, which is slow on CI.
describe.concurrent('the implicit-return fixer', { timeout: 60_000 }, () => {
  it.each([
    [
      'a template literal',
      `const reply = () => 'ok'
const value = () => {
  return reply
}
\`standalone\`
export const answer = typeof value()
`,
      'function',
    ],
    [
      'a regular expression',
      `const g = 1
const reply = 8
const value = () => {
  return reply
}
/2/g
export const answer = value()
`,
      8,
    ],
    [
      'a JSX element',
      `const reply = 8
const value = () => {
  return reply
}
<div />
export const answer = value()
`,
      8,
    ],
    [
      'a generator method',
      `const reply = 8
class Box {
  value = () => {
    return reply
  }
  *items() {}
}
export const answer = new Box().value()
`,
      8,
    ],
    [
      'a class field named like an operator',
      `const reply = 8
class Box {
  value = () => {
    return reply
  }
  in
  other = 1
}
export const answer = new Box().value()
`,
      8,
    ],
  ])(
    'leaves a function alone when its braces separate it from %s',
    async (_case, source, answer) => {
      expect(await answerOf(source)).toBe(answer)

      const { code, stderr } = await runFixer(source)

      expect(await answerOf(code)).toBe(answer)
      expect(code).toBe(source)
      expect(stderr).toContain('source.tsx')
      expect(await styleErrors(code)).toContain('arrow-body-style')
    },
  )

  it('leaves a file alone when formatting would change a string in it', async () => {
    const source = `const css = (strings) => strings[0]
const value = () => {
  return css\`a{color:red}\`
}
export const answer = value()
`
    expect(await answerOf(source)).toBe('a{color:red}')

    const { code, stderr } = await runFixer(source)

    expect(await answerOf(code)).toBe('a{color:red}')
    expect(code).toBe(source)
    expect(stderr).toContain('source.tsx')
  })

  it.each([
    [
      'an object',
      `const value = () => {
  return { count: 42 }
}
export const answer = value().count
`,
    ],
    [
      'a nested arrow function',
      `const value = () => {
  return () => {
    return () => {
      return 42
    }
  }
}
export const answer = value()()()
`,
    ],
    [
      'a value explained by a comment',
      `const value = () => {
  // The return people expect.
  return 42
}
export const answer = value()
`,
    ],
    [
      'a value followed by a line starting with a parenthesis',
      `const value = () => {
  return 42
}
;(() => 1)()
export const answer = value()
`,
    ],
  ])(
    'gives a function returning %s an implicit return',
    async (_case, source) => {
      expect(await answerOf(source)).toBe(42)
      expect(await styleErrors(source)).toContain('arrow-body-style')

      const { code, stderr } = await runFixer(source)

      expect(await answerOf(code)).toBe(42)
      expect(await styleErrors(code)).toEqual([])
      expect(stderr).toBe('')
    },
  )

  it('leaves an arrow function with more than one statement alone', async () => {
    const source = `const value = () => {
  const count = 42
  return count
}
export const answer = value()
`
    expect((await runFixer(source)).code).toBe(source)
    expect(await styleErrors(source)).toEqual([])
  })

  it.each([
    [
      'called through two arrow functions above it',
      `const run = () => middle()
const middle = () => value()
export const answer = run()
function value() {
  return 42
}
`,
    ],
    [
      'called directly above it',
      `export const answer = value()
function value() {
  return 42
}
`,
    ],
    [
      'called only below it',
      `function value() {
  return 42
}
export const answer = value()
`,
    ],
  ])('leaves a declaration %s for lint to report', async (_case, source) => {
    expect((await runFixer(source)).code).toBe(source)
    expect(await styleErrors(source)).toEqual(['no-restricted-syntax'])
  })
})
