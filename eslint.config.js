import { tanstackConfig } from '@tanstack/eslint-config'
import preferArrowFunctions from 'eslint-plugin-prefer-arrow-functions'

export default [
  {
    ignores: [
      '.lavish/**',
      'dist/**',
      'playwright-report/**',
      'test-results/**',
      'routeTree.gen.ts',
      'eslint.config.js',
      'prettier.config.js',
      'scripts/**/*.mjs',
      'studio/.sanity/**',
    ],
  },
  ...tanstackConfig,
  {
    rules: {
      'import/no-cycle': 'off',
      'import/order': 'off',
      'sort-imports': 'off',
      '@typescript-eslint/array-type': 'off',
      '@typescript-eslint/require-await': 'off',
      'pnpm/json-enforce-catalog': 'off',
    },
  },
  {
    // Write `const name = () => ...`, never `function name() {...}`, and give
    // a one-expression arrow function an implicit return. Both rules autofix:
    // `npm run lint:fix` locally, and CI commits the fixes back to the PR.
    // Disable inline, with a reason, only where a declaration is required.
    plugins: { 'prefer-arrow-functions': preferArrowFunctions },
    rules: {
      'prefer-arrow-functions/prefer-arrow-functions': [
        'error',
        { allowNamedFunctions: false, returnStyle: 'implicit' },
      ],
      'arrow-body-style': ['error', 'as-needed'],
      // The rule above skips, without a report, any function it cannot convert
      // safely: one called above its declaration, or one using `this`. This
      // catches those so they get moved or rewritten by hand.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'FunctionDeclaration',
          message:
            'Use `const name = () => ...`. If it is called above this line, move it up first.',
        },
        {
          selector:
            ':not(MethodDefinition, Property[method=true], Property[kind="get"], Property[kind="set"]) > FunctionExpression',
          message: 'Use an arrow function.',
        },
      ],
    },
  },
]
