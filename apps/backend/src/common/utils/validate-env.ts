import { envConfigSchema } from "src/config/env.config";

export function validateEnv(config: Record<string, unknown>) {
  const result = envConfigSchema.safeParse(config);

  if (!result.success) {
    throw new Error("Invalid env config" + result.error);
  }

  return result.data;
}
