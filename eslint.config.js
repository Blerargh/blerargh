import { defineConfig } from 'eslint/config';
import eslintPluginAstro from 'eslint-plugin-astro';
import tseslint from 'typescript-eslint';

const sizeLimits = {
  'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
  'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
  'max-depth': ['error', 3],
  'max-params': ['error', 5],
  complexity: ['error', 10],
};

export default defineConfig(
  { ignores: ['dist/', '.astro/', '.claude/', 'test-results/'] },
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  eslintPluginAstro.configs.recommended,
  { rules: sizeLimits },
  {
    // Content reaches components through props from the page; only its types are imported.
    files: ['src/components/**', 'src/layouts/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: ['**/data/*', '!**/data/types'] }] }],
    },
  },
);
