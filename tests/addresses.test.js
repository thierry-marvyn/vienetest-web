import test from "node:test";
import assert from "node:assert/strict";
import { actionState, addressLines, primaryFirst, cleanAddress, limitPostalCode, readAddresses, readWriteResult, validateAddress } from "../src/services/addresses.js";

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
  const saisie = await readWriteResult(Response.json({ message: "Code postal refusé.", field: "postalCode" }, { status: 400 }));
  assert.deepEqual(saisie, { field: "postalCode", message: "Code postal refusé.", conflict: false });
  const doublon = await readWriteResult(Response.json({ message: "Cette adresse existe déjà.", field: "" }, { status: 409 }));
  assert.equal(doublon.conflict, true);
});

test("le code postal ne garde que les chiffres, à la longueur du pays", () => {
  assert.equal(limitPostalCode("BP:11111", "FR"), "11111");
  assert.equal(limitPostalCode("06 000", "FR"), "06000");
  assert.equal(limitPostalCode("123456", "FR"), "12345");
  assert.equal(limitPostalCode("40001", "BE"), "4000");
  assert.equal(limitPostalCode("ABC", ""), "");
});

test("une adresse disparue est traitée comme un conflit à relire", async () => {
  const absente = await readWriteResult(Response.json({ message: "Adresse introuvable.", field: "" }, { status: 404 }));
  assert.equal(absente.conflict, true);
});

test("la principale s'affiche en premier", () => {
  const list = [{ id: 1, primary: false }, { id: 2, primary: true }, { id: 3, primary: false }];
  assert.deepEqual(primaryFirst(list).map(a => a.id), [2, 1, 3]);
});

test("la principale ne se supprime pas tant qu'il reste d'autres adresses", () => {
  const list = [{ id: 1, primary: true }, { id: 2, primary: false }];
  assert.match(actionState(list, 1).blocked, /désignez d'abord/);
  assert.deepEqual(actionState(list, 2), { primary: true, remove: true, blocked: "" });
  assert.equal(actionState([list[0]], 1).blocked, "");
  assert.equal(actionState(list, 0).primary, false);
});
