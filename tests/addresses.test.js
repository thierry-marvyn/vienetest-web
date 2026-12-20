import test from "node:test";
import assert from "node:assert/strict";
import { addressLines, readAddresses } from "../src/services/addresses.js";

test("un échec de chargement n'est pas présenté comme un carnet vide", async () => {
  const panne = await readAddresses(Response.json({ message: "Service indisponible." }, { status: 500 }));
  assert.deepEqual(panne, { error: "Service indisponible." });
  assert.deepEqual(await readAddresses(new Response(null, { status: 401 })), { expired: true });
  assert.deepEqual(await readAddresses(Response.json([])), { addresses: [] });
});

test("le code postal garde son zéro initial", () => {
  const address = { street: "1 rue du Pont", city: "Nice", postalCode: "06000", country: "FR" };
  assert.deepEqual(addressLines(address), ["1 rue du Pont", "06000 Nice", "France"]);
});
