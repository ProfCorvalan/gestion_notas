import argon2 from "argon2";

export const hashPassword = (password) => {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
};

export const verifyPassword = (hash, password) => {
  return argon2.verify(hash, password);
};
