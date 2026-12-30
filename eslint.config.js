import { tanstackConfig } from '@tanstack/eslint-config'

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
    rules: {
      'arrow-body-style': ['error', 'as-needed'],
      // Report-only: converting a declaration can move its first use ahead of its definition.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'FunctionDeclaration',
          message:
            'Use `const name = () => ...`. If anything uses it before this line runs, move it up first.',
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
