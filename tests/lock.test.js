import test from "node:test";
import assert from "node:assert/strict";
import { withLock } from "../src/services/lock.js";

test("un double clic ne déclenche qu'une écriture", async () => {
  const button = { disabled: false };
  let ecritures = 0;
  const enregistrer = async () => { ecritures++; };
  await Promise.all([withLock(button, enregistrer), withLock(button, enregistrer)]);
  assert.equal(ecritures, 1);
  assert.equal(button.disabled, false);
});

test("le bouton est réactivé après un échec", async () => {
  const button = { disabled: false };
  await assert.rejects(withLock(button, async () => { throw new Error("réseau"); }));
  assert.equal(button.disabled, false);
});
