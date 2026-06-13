function getBuildEnv(name: string): string {
  const value = import.meta.env[name];

  if (import.meta.env.PROD && !value) {
    throw new Error(`${name} is required for production builds`);
  }

  if (
    import.meta.env.PROD &&
    name === "VITE_API_URL" &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(?::|\/|$)/.test(value)
  ) {
    throw new Error(`${name} must not point to localhost in production builds`);
  }

  return (value ?? "") as string;
}

export const env = {
  API_URL: getBuildEnv("VITE_API_URL"),
  CALL_URL: getBuildEnv("VITE_CALL_URL")
};
