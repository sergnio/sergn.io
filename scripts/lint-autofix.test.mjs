import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const eslint = new ESLint({
  fix: true,
  overrideConfig: {
    languageOptions: {
      // On CI the parser would otherwise lint the file on disk, not the source given here.
      parserOptions: { disallowAutomaticSingleRunInference: true },
    },
  },
})

const autofix = async (source) => {
  // The type-aware rules need a path that belongs to the TypeScript project.
  const [result] = await eslint.lintText(source, {
    filePath: 'src/lib/links.ts',
  })
  return {
    code: result.output ?? source,
    reportedRules: result.messages.map(({ ruleId }) => ruleId),
  }
}

const answerOf = async (code) =>
  (await import(`data:text/javascript,${encodeURIComponent(code)}`)).answer

// The first lint loads the whole TypeScript project, which is slow on CI.
describe('eslint --fix', { timeout: 60_000 }, () => {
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
  ])(
    'reports a declaration %s and leaves it working',
    async (_case, source) => {
      expect(await answerOf(source)).toBe(42)

      const { code, reportedRules } = await autofix(source)

      expect(await answerOf(code)).toBe(42)
      expect(code).toBe(source)
      expect(reportedRules).toEqual(['no-restricted-syntax'])
    },
  )

  it('gives a one-expression arrow function an implicit return', async () => {
    const source = `const value = () => {
  return { count: 42 }
}
export const answer = value().count
`
    expect(await answerOf(source)).toBe(42)

    const { code, reportedRules } = await autofix(source)

    expect(await answerOf(code)).toBe(42)
    expect(code).not.toContain('return')
    expect(reportedRules).toEqual([])
  })

  it('leaves an arrow function with more than one statement alone', async () => {
    const source = `const value = () => {
  const count = 42
  return count
}
export const answer = value()
`
    expect(await autofix(source)).toEqual({ code: source, reportedRules: [] })
  })
})
