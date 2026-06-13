// @ts-check
import { eslintNestConfig } from "@verseup/configs";

export default [
  ...eslintNestConfig,
  {
    ignores: ["eslint.config.mjs", "prettier.config.mjs"]
  }
];
