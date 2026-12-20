export function displayDate(value) {
  // Date civile "AAAA-MM-JJ" : aucune conversion, sinon le fuseau peut décaler le jour.
  return value;
}

// fetch ne rejette pas sur une erreur HTTP : c'est à nous de lire le statut.
export async function saveResult(response) {
  if (response.ok) return { expired: false, message: "Profil enregistré." };
  if (response.status === 401)
    return { expired: true, message: "Votre session a expiré. Reconnectez-vous." };
  const body = await response.json().catch(() => ({}));
  return { expired: false, field: body.field || "", message: `Profil non enregistré. ${body.message || "Réessayez."}` };
}

export function profilePayload(formData) {
  return { name: formData.get("name").trim(), birthday: formData.get("birthday") };
}
