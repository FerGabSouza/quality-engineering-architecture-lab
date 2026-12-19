import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/target/**',
      'reports/**',
      '**/playwright-report/**',
      '**/test-results/**',
      '**/allure-results/**',
      '**/.venv/**',
      // Karate config runs in GraalJS with its own globals (karate, java).
      'api/karate/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node } },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['apps/storefront/src/**/*.js', 'apps/storefront/tests/**/*.js'],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    files: ['performance/k6/**/*.js'],
    languageOptions: { globals: { __ENV: 'readonly', __VU: 'readonly', __ITER: 'readonly' } },
  },
);
