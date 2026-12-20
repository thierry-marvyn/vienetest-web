export function displayDate(value) {
  return new Date(value + "T00:00:00").toISOString().slice(0, 10);
}

export function profilePayload(formData) {
  return { name: formData.get("name").trim(), birthday: formData.get("birthday") };
}
