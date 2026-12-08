import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import "dotenv/config";
import { pool } from "./config/database.js";
import apiRoutes from "./routes/index.js";
import { notFound } from "./middlewares/not-found.middleware.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import cookieParser from "cookie-parser";

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT debe ser un número entero entre 1 y 65535");
}

const NODE_ENV = process.env.NODE_ENV || "development";

if (!["development", "production", "test"].includes(NODE_ENV)) {
  throw new Error("NODE_ENV debe ser development, production o test");
}

const FRONTEND_URL = process.env.FRONTEND_URL;

if (NODE_ENV === "production" && !FRONTEND_URL) {
  throw new Error("FRONTEND_URL debe configurarse en producción");
}

// Seguridad HTTP
app.use(
  helmet({
    strictTransportSecurity: NODE_ENV === "production" ? undefined : false,
  }),
);

// Configuración CORS
app.use(
  cors({
    origin: FRONTEND_URL || "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "X-CSRF-Token"],
  }),
);

// Registro de solicitudes HTTP
app.use(morgan(NODE_ENV === "production" ? "combined" : "dev"));

// Interpretación de JSON
app.use(express.json({ limit: "10kb" }));

// Lectura de cookies
app.use(cookieParser());

// Rutas de la API
app.use("/api", apiRoutes);

// Manejo de rutas inexistentes
app.use(notFound);

// Manejo centralizado de errores
app.use(errorHandler);

// Iniciar servidor
const server = app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});

// Cierre ordenado del servidor y las conexiones MySQL
let shuttingDown = false;

const shutdown = (signal) => {
  if (shuttingDown) return;

  shuttingDown = true;
  console.log(`\n${signal}: iniciando cierre del servidor...`);

  server.close(async (error) => {
    if (error) {
      console.error("Error al cerrar el servidor:", error);
      process.exitCode = 1;
    }

    try {
      await pool.end();
      console.log("Pool de MySQL cerrado correctamente.");
    } catch (dbError) {
      console.error("Error al cerrar el pool de MySQL:", dbError);
      process.exitCode = 1;
    }
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  console.error("Promesa rechazada sin manejar:", {
    name: reason instanceof Error ? reason.name : typeof reason,
    code: reason instanceof Error ? reason.code : undefined,
  });

  shutdown("UNHANDLED_REJECTION");
});
