import test from "node:test";
import assert from "node:assert/strict";
import { profilePayload } from "../src/services/profile.js";

test("la requête profil contient uniquement le nom et la date", () => {
  const fields = new FormData();
  fields.set("name", " Camille Martin ");
  fields.set("birthday", "2001-06-15");
  fields.set("other", "x");
  assert.deepEqual(profilePayload(fields), { name: "Camille Martin", birthday: "2001-06-15" });
});
