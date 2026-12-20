import test from "node:test";
import assert from "node:assert/strict";
import { addressLines, cleanAddress, digitsOnly, readAddresses, readAddResult, validateAddress } from "../src/services/addresses.js";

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

test("code postal : cinq chiffres en France, quatre en Belgique", () => {
  const base = { street: "1 rue du Pont", city: "Nice" };
  assert.deepEqual(validateAddress({ ...base, country: "FR", postalCode: "06000" }), {});
  assert.deepEqual(validateAddress({ ...base, country: "BE", postalCode: "4000" }), {});
  assert.ok(validateAddress({ ...base, country: "FR", postalCode: "4000" }).postalCode);
  assert.ok(validateAddress({ ...base, country: "BE", postalCode: "06000" }).postalCode);
});

test("la saisie est nettoyée et les champs vides sont signalés", () => {
  const data = new FormData();
  data.set("street", "   ");
  data.set("city", "  Le   Mans ");
  const address = cleanAddress(data);
  assert.equal(address.city, "Le Mans");
  assert.deepEqual(Object.keys(validateAddress(address)), ["street", "country", "postalCode"]);
});

test("un refus d'ajout indique le champ et le conflit", async () => {
  const saisie = await readAddResult(Response.json({ message: "Code postal refusé.", field: "postalCode" }, { status: 400 }));
  assert.deepEqual(saisie, { field: "postalCode", message: "Code postal refusé.", conflict: false });
  const doublon = await readAddResult(Response.json({ message: "Cette adresse existe déjà.", field: "" }, { status: 409 }));
  assert.equal(doublon.conflict, true);
});

test("le champ code postal ne garde que les chiffres", () => {
  assert.equal(digitsOnly("BP:11111"), "11111");
  assert.equal(digitsOnly("06 000"), "06000");
  assert.equal(digitsOnly("ABC"), "");
});
