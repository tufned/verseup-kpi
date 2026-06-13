import pluginJs from "@eslint/js";
import tseslint from "typescript-eslint";
import tsPlugin from "@typescript-eslint/eslint-plugin";
import tseslintParser from "@typescript-eslint/parser";
import prettier from "eslint-config-prettier";
import turboPlugin from "eslint-plugin-turbo";
import eslintPluginPrettier from "eslint-plugin-prettier";
import globals from "globals";
import { prettierBaseConfig as prettierOptions } from "../prettier/prettier.config.js";
import { defineConfig } from "eslint/config";
import { IGNORES } from "./ignores.js";

export const eslintBaseConfig = defineConfig(
  {
    ignores: IGNORES,
  },
  {
    languageOptions: {
      ecmaVersion: 2021,
      parser: tseslintParser,
      parserOptions: {
        sourceType: "module",
        globals: {
          ...globals.browser,
          ...globals.node,
        },
        ecmaFeatures: {
          modules: true,
        },
      },
    },
  },
  pluginJs.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    plugins: {
      turbo: turboPlugin,
      prettier: eslintPluginPrettier,
    },
  },
  {
    rules: {
      "prettier/prettier": ["warn", prettierOptions],
      ...tsPlugin.configs.recommended.rules,
      quotes: ["error", "double"],
      semi: ["error", "always"],
      "prefer-const": "off",
      "eol-last": ["error", "always"],
      "no-multiple-empty-lines": [
        "error",
        {
          max: 2,
          maxEOF: 0,
          maxBOF: 0,
        },
      ],
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "@typescript-eslint/no-unused-expressions": [
        "warn",
        {
          allowShortCircuit: true,
          allowTernary: true,
        },
      ],
      "@typescript-eslint/no-unused-vars": "warn",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/interface-name-prefix": "off",
      "@typescript-eslint/explicit-function-return-type": "off",
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "@typescript-eslint/no-empty-interface": "off",
      "@typescript-eslint/no-empty-object-type": "off"
    },
  },
  {
    files: ["**/*.js", "**/*.mjs", "**/*.cjs"],
    extends: [tseslint.configs.disableTypeChecked], 
  }
);
