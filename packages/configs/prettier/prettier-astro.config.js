//  @ts-check

import { prettierBaseConfig } from "./prettier.config.js";

/** @type {import('prettier').Config} */
export const prettierAstroConfig = {
  ...prettierBaseConfig,
  plugins: ["prettier-plugin-astro"],
  overrides: [
    {
      files: "*.astro",
      options: {
        parser: "astro",
      },
    },
  ],
};
