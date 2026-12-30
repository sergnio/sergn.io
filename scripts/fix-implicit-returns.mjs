import { readFile, writeFile } from 'node:fs/promises'
import { extname, relative } from 'node:path'
import { transform } from 'esbuild'
import { ESLint } from 'eslint'
import * as prettier from 'prettier'

const loaders = { '.ts': 'ts', '.mts': 'ts', '.cts': 'ts', '.tsx': 'tsx' }

// Minified output is the same for both return styles, so any difference is a behavior change.
const compile = async (source, filePath) => {
  const { code } = await transform(source, {
    loader: loaders[extname(filePath)] ?? 'jsx',
    jsx: 'automatic',
    minifySyntax: true,
    minifyWhitespace: true,
    logLevel: 'silent',
  })
  return code
}

const format = async (source, filePath) =>
  prettier.format(source, {
    ...(await prettier.resolveConfig(filePath)),
    filepath: filePath,
  })

const provenFix = async (source, fixed, filePath) => {
  try {
    const formatted = await format(fixed, filePath)
    const [before, after] = await Promise.all([
      compile(source, filePath),
      compile(formatted, filePath),
    ])
    return before === after ? formatted : undefined
  } catch {
    // Code that no longer parses is not proven either.
    return undefined
  }
}

const eslint = new ESLint({
  fix: ({ ruleId }) => ruleId === 'arrow-body-style',
  overrideConfig: {
    languageOptions: {
      // On CI the parser would otherwise reread the unfixed file from disk on every pass.
      parserOptions: { disallowAutomaticSingleRunInference: true },
    },
  },
})

for (const { filePath, output } of await eslint.lintFiles('.')) {
  if (output === undefined) continue
  const code = await provenFix(
    await readFile(filePath, 'utf8'),
    output,
    filePath,
  )
  if (code === undefined) {
    console.error(
      `${relative('', filePath)}: left unchanged, because the automatic fix would change what it does. Fix its implicit returns by hand.`,
    )
  } else {
    await writeFile(filePath, code)
  }
}
