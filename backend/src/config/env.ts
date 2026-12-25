import { config } from "dotenv";
import { z } from "zod";

config({ quiet: true });

const isTimeZone = (value: string): boolean => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().min(1).default("127.0.0.1"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:3000")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  DATABASE_URL: z
    .string({ error: "is required" })
    .regex(/^postgres(ql)?:\/\//, "must start with postgresql://"),
  APP_TIMEZONE: z.string().default("UTC").refine(isTimeZone, "must be an IANA time zone"),
  AUTH_SECRET: z.string({ error: "is required" }).min(32, "must be at least 32 characters"),
  /** Folder for uploaded files, relative to the backend folder unless absolute. Served at /uploads. */
  UPLOADS_DIR: z.string().min(1).default("uploads"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Name the variables only. Their values may be credentials.
  const problems = parsed.error.issues.map((issue) => `  - ${issue.path.join(".")} ${issue.message}`);
  console.error(`Invalid environment configuration:\n${problems.join("\n")}\nCheck backend/.env against .env.example.`);
  process.exit(1);
}

export const env = parsed.data;
