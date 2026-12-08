import { Router } from "express";
import authRoutes from "./auth.routes.js";
import courseRoutes from "./course.routes.js";
import studentRoutes from "./student.routes.js";

const router = Router();

// Estado de la API
router.get("/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "API funcionando correctamente",
  });
});

// Autenticación
router.use("/auth", authRoutes);

// Cursos
router.use("/cursos", courseRoutes);

// Alumnos
router.use("/students", studentRoutes);

export default router;
