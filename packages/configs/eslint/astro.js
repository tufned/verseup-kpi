import eslintPluginAstro from "eslint-plugin-astro";
import { defineConfig } from "eslint/config";
import { eslintBaseConfig } from "./base.js";

export const eslintAstroConfig = defineConfig(
  ...eslintBaseConfig,
  ...eslintPluginAstro.configs.recommended,
);
