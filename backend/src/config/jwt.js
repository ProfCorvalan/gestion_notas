import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN;

if (
  typeof JWT_EXPIRES_IN !== "string" ||
  !/^[1-9]\d*(ms|s|m|h|d|w|y)$/.test(JWT_EXPIRES_IN)
) {
  throw new Error(
    "JWT_EXPIRES_IN debe configurarse con una duración positiva, por ejemplo 15m",
  );
}

const JWT_ISSUER = process.env.JWT_ISSUER;
const JWT_AUDIENCE = process.env.JWT_AUDIENCE;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET debe tener al menos 32 caracteres");
}

if (!JWT_ISSUER || !JWT_AUDIENCE) {
  throw new Error("Falta configurar JWT_ISSUER o JWT_AUDIENCE");
}

export const generateAccessToken = (user) => {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      tokenVersion: user.token_version,
    },
    JWT_SECRET,
    {
      expiresIn: JWT_EXPIRES_IN,
      algorithm: "HS256",
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    },
  );
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, JWT_SECRET, {
    algorithms: ["HS256"],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
};
