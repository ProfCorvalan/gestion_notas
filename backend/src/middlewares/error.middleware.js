const mysqlErrors = {
  ER_DUP_ENTRY: {
    statusCode: 409,
    message: "Ya existe un registro con esos datos",
  },
  ER_ROW_IS_REFERENCED_2: {
    statusCode: 409,
    message:
      "No se puede eliminar el registro porque tiene información asociada",
  },
  ER_NO_REFERENCED_ROW_2: {
    statusCode: 400,
    message: "La referencia indicada no existe",
  },
  ER_CHECK_CONSTRAINT_VIOLATED: {
    statusCode: 400,
    message: "Los datos incumplen una restricción de integridad",
  },
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      status: "error",
      message: "El cuerpo de la solicitud supera el tamaño permitido",
    });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      status: "error",
      message: "El cuerpo JSON no tiene un formato válido",
    });
  }

  const mysqlError = mysqlErrors[err.code];
  const customStatusCode = err.statusCode;

  const statusCode =
    mysqlError?.statusCode ||
    (Number.isInteger(customStatusCode) &&
    customStatusCode >= 400 &&
    customStatusCode < 500
      ? customStatusCode
      : 500);

  const message =
    mysqlError?.message ||
    (statusCode >= 500 ? "Error interno del servidor" : err.message);

  if (statusCode >= 500) {
    console.error("Error interno:", {
      method: req.method,
      path: req.path,
      code: err.code,
      name: err.name,
    });
  }

  return res.status(statusCode).json({
    status: "error",
    message,
  });
};
