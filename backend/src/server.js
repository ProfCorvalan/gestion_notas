import "dotenv/config";

import app from "./app.js";
import { pool } from "./config/database.js";

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT debe ser un número entero entre 1 y 65535");
}

const server = app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});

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
  process.exitCode = 1;

  console.error("Promesa rechazada sin manejar:", {
    name: reason instanceof Error ? reason.name : typeof reason,
    code: reason instanceof Error ? reason.code : undefined,
  });

  shutdown("UNHANDLED_REJECTION");
});
