import { z } from "zod";

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().optional(),
  STORAGE_BACKEND: z.enum(["local", "s3"]).default("local"),
  LOCAL_STORAGE_DIR: z.string().default(".data/uploads"),
  AI_PROVIDER: z.enum(["none", "openai-compatible"]).default("none"),
  AI_MONTHLY_SPEND_CAP_USD: z.coerce.number().min(0).default(0),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  return serverEnvSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL || undefined,
    STORAGE_BACKEND: process.env.STORAGE_BACKEND || "local",
    LOCAL_STORAGE_DIR: process.env.LOCAL_STORAGE_DIR || ".data/uploads",
    AI_PROVIDER: process.env.AI_PROVIDER || "none",
    AI_MONTHLY_SPEND_CAP_USD: process.env.AI_MONTHLY_SPEND_CAP_USD || 0,
  });
}
