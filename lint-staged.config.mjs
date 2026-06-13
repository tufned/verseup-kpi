const quote = (files) => files.map((f) => JSON.stringify(f)).join(" ");

export default {
  "apps/backend/**/*.{js,ts,mjs,mts}": (files) => [
    "turbo run format --filter @verseup/backend",
    "turbo run lint --filter @verseup/backend",
    `turbo run test:related --filter @verseup/backend -- ${quote(files)}`,
  ],
  "apps/web/**/*.{js,jsx,ts,tsx,mjs,mts}": (files) => [
    "turbo run format --filter @verseup/web",
    "turbo run lint --filter @verseup/web",
    `turbo run test:related --filter @verseup/web -- ${quote(files)}`,
  ],
  "packages/core/src/**/*.{js,jsx,ts,tsx,mjs,mts}": [
    "turbo run format --filter @verseup/core --",
    "turbo run lint --filter @verseup/core --",
  ],
  "**/*.{json,md,config.js,config.mjs,yaml,yml}": ["prettier --write"],
};
