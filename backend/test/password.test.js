import test from "node:test";
import assert from "node:assert/strict";

import {
  hashPassword,
  verifyPassword,
} from "../src/services/password.service.js";

test("genera un hash que no expone la contraseña", async () => {
  const password = "ContraseñaSegura123!";
  const hash = await hashPassword(password);

  assert.notEqual(hash, password);
  assert.ok(hash.length > 0);
});

test("verifica correctamente la contraseña original", async () => {
  const password = "ContraseñaSegura123!";
  const hash = await hashPassword(password);

  assert.equal(await verifyPassword(hash, password), true);
});

test("rechaza una contraseña incorrecta", async () => {
  const hash = await hashPassword("ContraseñaSegura123!");

  assert.equal(await verifyPassword(hash, "OtraContraseña123!"), false);
});

test("genera hashes diferentes para la misma contraseña", async () => {
  const password = "ContraseñaSegura123!";

  const firstHash = await hashPassword(password);
  const secondHash = await hashPassword(password);

  assert.notEqual(firstHash, secondHash);
});

test("rechaza un hash inválido", async () => {
  await assert.rejects(
    verifyPassword("hash-invalido", "ContraseñaSegura123!"),
  );
});
