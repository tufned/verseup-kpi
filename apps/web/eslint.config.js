import { IGNORES, eslintReactConfig } from "@verseup/configs";

const WEB_IGNORES = ["src/paraglide/**/*", "src/routeTree.gen.ts"];

export default [
  ...eslintReactConfig,
  {
    ignores: [...IGNORES, ...WEB_IGNORES]
  }
];
