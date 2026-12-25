import { prisma } from "../config/database.js";

export interface HealthReport {
  status: "ok" | "degraded";
  database: "up" | "down";
  uptimeSeconds: number;
  timestamp: string;
}

export async function getHealth(): Promise<HealthReport> {
  let database: HealthReport["database"] = "up";
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    database = "down";
    console.error("Health check could not reach the database:", error instanceof Error ? error.name : "unknown error");
  }

  return {
    status: database === "up" ? "ok" : "degraded",
    database,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}
