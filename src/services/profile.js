export function displayDate(value) {
  // Date civile "AAAA-MM-JJ" : aucune conversion, sinon le fuseau peut décaler le jour.
  return value;
}

export function profilePayload(formData) {
  return { name: formData.get("name").trim(), birthday: formData.get("birthday") };
}
