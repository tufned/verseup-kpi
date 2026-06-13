// @ts-check
import globals from 'globals';
import { defineConfig } from 'eslint/config';
import { eslintBaseConfig } from './base.js';

export const eslintNestConfig = defineConfig(
  ...eslintBaseConfig,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      }
    }
  }
);
