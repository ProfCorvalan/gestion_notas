import test from "node:test";
import assert from "node:assert/strict";

import {
  generateSessionToken,
  hashSessionToken,
} from "../src/services/session-token.service.js";

test("genera tokens de 32 bytes representados en hexadecimal", () => {
  const token = generateSessionToken();

  assert.match(token, /^[a-f0-9]{64}$/);
});

test("genera tokens diferentes en llamadas independientes", () => {
  const firstToken = generateSessionToken();
  const secondToken = generateSessionToken();

  assert.notEqual(firstToken, secondToken);
});

test("genera hashes SHA-256 de 64 caracteres hexadecimales", () => {
  const hash = hashSessionToken("token-de-prueba");

  assert.match(hash, /^[a-f0-9]{64}$/);
});

test("produce siempre el mismo hash para el mismo token", () => {
  const token = generateSessionToken();

  assert.equal(hashSessionToken(token), hashSessionToken(token));
});

test("produce hashes diferentes para tokens diferentes", () => {
  const firstHash = hashSessionToken("token-uno");
  const secondHash = hashSessionToken("token-dos");

  assert.notEqual(firstHash, secondHash);
});

test("el hash no coincide con el token original", () => {
  const token = generateSessionToken();

  assert.notEqual(hashSessionToken(token), token);
});
