import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import apiRoutes from "./routes/index.js";
import { notFound } from "./middlewares/not-found.middleware.js";
import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();

const NODE_ENV = process.env.NODE_ENV || "development";

if (!["development", "production", "test"].includes(NODE_ENV)) {
  throw new Error("NODE_ENV debe ser development, production o test");
}

if (NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

const FRONTEND_URL = process.env.FRONTEND_URL;

if (NODE_ENV === "production" && !FRONTEND_URL) {
  throw new Error("FRONTEND_URL debe configurarse en producción");
}

app.use(
  helmet({
    strictTransportSecurity: NODE_ENV === "production" ? undefined : false,
  }),
);

app.use(
  cors({
    origin: FRONTEND_URL || "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "X-CSRF-Token"],
  }),
);

app.use(morgan(NODE_ENV === "production" ? "combined" : "dev"));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

app.use("/api", apiRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
