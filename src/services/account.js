import { clearAddresses, loadAddresses, setupAddressForm, setupAddressList } from "./addresses.js";
import { request } from "./api.js";
import { withLock } from "./lock.js";
import { displayDate, profilePayload, saveResult } from "./profile.js";

const form = document.querySelector("#profile");
const status = document.querySelector("#status");
const scenario = document.querySelector("#scenario");

function render(profile) {
  document.querySelector("#account").hidden = !profile;
  document.querySelector("#welcome").hidden = !!profile;
  // Deux menus (ordinateur et téléphone) : on les met à jour tous les deux.
  for (const button of document.querySelectorAll("[data-login]")) button.hidden = !!profile;
  for (const button of document.querySelectorAll("[data-logout]")) button.hidden = !profile;
  if (profile) {
    form.elements.namedItem("name").value = profile.name;
    form.elements.namedItem("birthday").value = displayDate(profile.birthday);
    loadAddresses(sessionExpired);
  } else {
    form.reset();
    clearAddresses();
  }
}

function sessionExpired() {
  render(null);
  status.textContent = "Votre session a expiré. Reconnectez-vous.";
}

document.querySelector("#address-retry").onclick = () => loadAddresses(sessionExpired);
setupAddressForm(sessionExpired);
setupAddressList(sessionExpired);

async function changeSession(method) {
  status.textContent = "";
  try {
    const response = await request("/session", method);
    if (!response.ok) throw new Error();
    scenario.value = "";
    render(method === "POST" ? await response.json() : null);
  } catch {
    status.textContent = "Connexion au service impossible.";
  }
}

for (const button of document.querySelectorAll("[data-login]"))
  button.onclick = () => changeSession("POST");
for (const button of document.querySelectorAll("[data-logout]"))
  button.onclick = () => changeSession("DELETE");

form.addEventListener("submit", event => {
  event.preventDefault();
  withLock(form.querySelector("button"), async () => {
    status.textContent = "Enregistrement…";
    try {
      const response = await request("/profile", "PUT", profilePayload(new FormData(form)));
      const result = await saveResult(response);
      if (result.expired) render(null);
      status.textContent = result.message;
    } catch {
      status.textContent = "Service inaccessible. Réessayez.";
    }
  });
});

document.querySelector("#reset").onclick = async () => {
  if (!confirm("Effacer les adresses et restaurer le profil de démonstration ?")) return;
  try {
    scenario.value = "";
    const response = await request("/reset", "POST");
    if (!response.ok) throw new Error();
    render(await response.json());
    status.textContent = "Données réinitialisées.";
  } catch {
    status.textContent = "Réinitialisation impossible. Vérifiez la session.";
  }
};

// Au chargement, c'est le serveur qui dit si la session est encore valide.
async function restoreSession() {
  try {
    const response = await request("/profile");
    if (response.ok) render(await response.json());
    else if (response.status !== 401) status.textContent = "Connexion au service impossible.";
  } catch {
    status.textContent = "Connexion au service impossible.";
  }
}

render(null);
restoreSession();
