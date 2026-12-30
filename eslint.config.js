import { tanstackConfig } from '@tanstack/eslint-config'
import playwright from 'eslint-plugin-playwright'
import testingLibrary from 'eslint-plugin-testing-library'

// Flat config replaces a rule's options rather than merging them, so the e2e
// block repeats these when it adds its own restricted syntax.
const functionStyle = [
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
]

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
  // Tests find elements the way a person does, never by class or structure
  // (TESTING.md I and II).
  {
    files: ['e2e/**/*.ts'],
    plugins: { playwright },
    rules: {
      // Machine-read <head> tags go through e2e/head.ts, the one exception.
      // Its headTag takes a tag and attributes, never a selector.
      'playwright/no-raw-locators': 'error',
      // The other ways in for a selector string: element handles, $eval,
      // waitForSelector, and page.click(selector) and its kin.
      'playwright/no-element-handle': 'error',
      'playwright/no-eval': 'error',
      'playwright/no-wait-for-selector': 'error',
      'playwright/prefer-locator': 'error',
    },
  },
  {
    files: ['src/**/*.test.tsx'],
    plugins: { 'testing-library': testingLibrary },
    rules: {
      'testing-library/no-container': 'error',
      'testing-library/no-node-access': 'error',
    },
  },
  {
    rules: {
      'arrow-body-style': ['error', 'as-needed'],
      // Report-only: converting a declaration can move its first use ahead of its definition.
      'no-restricted-syntax': ['error', ...functionStyle],
    },
  },
  {
    files: ['e2e/**/*.ts'],
    rules: {
      // no-raw-locators only sees a literal selector, so this catches one
      // built in a variable, a template, or a helper's parameter.
      'no-restricted-syntax': [
        'error',
        ...functionStyle,
        {
          selector:
            'CallExpression[callee.property.name=/^(locator|frameLocator)$/]:not([arguments.0.type="Literal"])',
          message:
            'Find elements by role, label, or text (TESTING.md II), not a selector built at run time.',
        },
      ],
    },
  },
]
