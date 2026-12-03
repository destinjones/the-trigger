import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['node_modules', 'web/dist', 'web/.astro', 'data', '**/*.astro'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    rules: {
      // The model must stay deterministic: no wall-clock reads in index/.
      'no-restricted-syntax': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' }],
    },
  },
  {
    files: ['**/*.mjs'],
    languageOptions: { globals: { process: 'readonly' } },
  },
  {
    // Best effort: lint cannot see aliasing (const D = Date; new D()). The
    // replay of recorded days is the real check that the model is deterministic.
    files: ['index/**/*.ts'],
    ignores: ['index/**/*.test.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Date', property: 'now', message: 'The model is pure. Pass the date in.' },
        { object: 'Math', property: 'random', message: 'The model is deterministic.' },
        { object: 'globalThis', property: 'Date', message: 'The model is pure. Pass the date in.' },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'The model does no I/O.' },
        { name: 'process', message: 'The model reads no environment.' },
        { name: 'performance', message: 'The model reads no clock.' },
        { name: 'crypto', message: 'The model is deterministic.' },
      ],
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['node:*', 'fs', 'fs/*', 'child_process', 'http', 'https', 'net', 'os'], message: 'The model does no I/O.' }] },
      ],
      'no-restricted-syntax': [
        'error',
        { selector: "NewExpression[callee.name='Date'][arguments.length=0]", message: 'The model is pure. Pass the date in.' },
        { selector: "CallExpression[callee.name='Date']", message: 'Date() reads the clock. Pass the date in.' },
        { selector: 'ImportExpression', message: 'The model does no dynamic imports.' },
      ],
    },
  },
  {
    // Sources go through ctx.http (recordable, replayable) and ctx.today (never the clock).
    files: ['sources/**/*.ts'],
    ignores: ['sources/_http.ts', 'sources/**/*.test.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Use ctx.http so runs can be recorded and replayed.' },
        { name: 'performance', message: 'Use ctx.today.' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Date', property: 'now', message: 'Use ctx.today.' },
        { object: 'globalThis', property: 'Date', message: 'Use ctx.today.' },
      ],
      'no-restricted-syntax': [
        'error',
        { selector: "NewExpression[callee.name='Date'][arguments.length=0]", message: 'Use ctx.today.' },
        { selector: "CallExpression[callee.name='Date']", message: 'Date() reads the clock. Use ctx.today.' },
      ],
    },
  },
);
