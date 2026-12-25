import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { corsOptions } from "./config/cors.js";
import { UPLOADS_DIR, UPLOADS_URL_PREFIX } from "./config/uploads.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFound } from "./middleware/not-found.js";
import { apiRouter } from "./routes/index.js";

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(express.json({ limit: "100kb" }));

  // Uploaded hotel photos. Immutable file names, so browsers may cache them for a long time; the
  // frontend proxies this path, and the relaxed resource policy lets other allowed origins load them too.
  app.use(
    UPLOADS_URL_PREFIX,
    (_req, res, next) => {
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      next();
    },
    express.static(UPLOADS_DIR, { index: false, dotfiles: "deny", maxAge: "30d", immutable: true, fallthrough: true }),
  );

  app.use("/api/v1", apiRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
