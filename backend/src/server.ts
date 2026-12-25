import { createApp } from "./app.js";
import { prisma } from "./config/database.js";
import { env } from "./config/env.js";

const server = createApp().listen(env.PORT, env.HOST, (error) => {
  if (error) {
    console.error(`Could not start the API on ${env.HOST}:${env.PORT}: ${error.message}`);
    process.exit(1);
  }
  console.log(`API ready at http://${env.HOST}:${env.PORT}/api/v1/health`);
});

let isShuttingDown = false;

function shutDown(): void {
  if (isShuttingDown) return;
  isShuttingDown = true;

  // Don't hang forever on a stuck connection.
  setTimeout(() => process.exit(1), 10_000).unref();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);
