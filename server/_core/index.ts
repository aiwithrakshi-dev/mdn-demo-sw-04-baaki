/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { startJobs } from "../jobs";
import { ensureOperationalTables } from "../domain/operations";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import pino from "pino";
import crypto from "node:crypto";
import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import {
  ensureBackendReady,
  isBackendReady,
  markBackendReady,
  registerBackendRoutes,
} from "../backend";

async function startServer() {
  const app = express();
  const server = createServer(app);
  const logger = pino({ redact: ["password", "cookie", "authorization"] });
  app.set("trust proxy", 1);
  app.use(
    helmet({
      frameguard: false,
      contentSecurityPolicy:
        process.env.NODE_ENV === "production"
          ? {
              directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", "data:", "https:"],
                fontSrc: ["'self'", "data:"],
                connectSrc: ["'self'"],
                // Public project media may redirect from /manus-storage to its HTTPS CDN.
                mediaSrc: ["'self'", "https:"],
                frameAncestors: null,
              },
            }
          : false,
    })
  );
  app.use((req, res, next) => {
    const requestId = crypto.randomUUID();
    res.setHeader("X-Request-Id", requestId);
    res.on("finish", () => {
      if (req.path.startsWith("/api/v1"))
        logger.info(
          { requestId, method: req.method, status: res.statusCode },
          "request complete"
        );
    });
    next();
  });
  app.use("/api/v1", (req, res, next) => {
    if (
      ["POST", "PUT", "PATCH", "DELETE"].includes(req.method) &&
      req.get("X-Requested-With") !== "XMLHttpRequest"
    )
      return res.status(403).json({
        error: {
          code: "CSRF_HEADER_REQUIRED",
          message: "The X-Requested-With header is required",
        },
      });
    next();
  });
  app.use(
    "/api/v1/auth/login",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 50,
      standardHeaders: "draft-8",
      legacyHeaders: false,
    })
  );
  app.use(
    "/api/v1/auth/forgot-password",
    rateLimit({ windowMs: 60 * 60 * 1000, limit: 10 })
  );
  app.use(
    "/api/v1/portal",
    rateLimit({
      windowMs: 60 * 60 * 1000,
      limit: 20,
      skip: req => req.method !== "POST",
      keyGenerator: req => req.path.split("/")[1] || "unknown",
    })
  );
  // JSON imports are bounded; binary upload support is not exposed.
  app.use(express.json({ limit: "5mb" }));
  app.use(express.urlencoded({ limit: "5mb", extended: true }));
  app.use((req, _res, next) => {
    if (req.headers.cookie && !req.cookies) {
      /* cookie parsing is handled below without adding a dependency */
    }
    next();
  });
  app.use((req, _res, next) => {
    const raw = req.headers.cookie ?? "";
    (req as any).cookies = Object.fromEntries(
      raw
        .split(";")
        .map(part => part.trim().split("="))
        .filter(pair => pair.length === 2)
        .map(([key, value]) => [key, decodeURIComponent(value)])
    );
    next();
  });
  app.get("/api/health", (_req, res) =>
    res.json({ status: "ok", ready: isBackendReady() })
  );
  app.get("/api/platform/config.js", (_req, res) => {
    res
      .set("Cache-Control", "no-store")
      .type("application/javascript")
      .send(publicPlatformScript());
  });
  registerOAuthRoutes(app);
  registerBackendRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid PORT");
  server.on("error", error => {
    console.error("Server failed:", error.message);
    process.exit(1);
  });
  server.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on port ${port}`);
    void ensureBackendReady()
      .then(async () => {
        await ensureOperationalTables();
        markBackendReady();
        startJobs();
        console.log("Backend migration and seed ready");
      })
      .catch(error => console.error("Backend preparation failed:", error));
  });
}

startServer().catch(error => {
  console.error(error);
  process.exit(1);
});
