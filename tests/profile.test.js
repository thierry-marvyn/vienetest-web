import test from "node:test";
import assert from "node:assert/strict";
import { displayDate, profilePayload, saveResult } from "../src/services/profile.js";

test("la requête profil contient uniquement le nom et la date", () => {
  const fields = new FormData();
  fields.set("name", " Camille Martin ");
  fields.set("birthday", "2001-06-15");
  fields.set("other", "x");
  assert.deepEqual(profilePayload(fields), { name: "Camille Martin", birthday: "2001-06-15" });
});

test("la date de naissance ne change pas avec le fuseau horaire", () => {
  for (const zone of ["Europe/Paris", "Pacific/Auckland", "America/New_York"]) {
    process.env.TZ = zone;
    assert.equal(displayDate("2001-06-15"), "2001-06-15", zone);
  }
});

test("un refus du serveur n'est jamais annoncé comme un succès", async () => {
  const refus = await saveResult(Response.json({ message: "Service indisponible." }, { status: 500 }));
  assert.deepEqual(refus, { expired: false, field: "", message: "Profil non enregistré. Service indisponible." });

  const saisie = await saveResult(Response.json({ message: "Date de naissance invalide.", field: "birthday" }, { status: 400 }));
  assert.equal(saisie.field, "birthday");

  const expiree = await saveResult(new Response(null, { status: 401 }));
  assert.equal(expiree.expired, true);

  const succes = await saveResult(new Response(null, { status: 200 }));
  assert.equal(succes.message, "Profil enregistré.");
});
