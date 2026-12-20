import { clearAddresses, loadAddresses, setupAddressForm, setupAddressList } from "./addresses.js";
import { request } from "./api.js";
import { withLock } from "./lock.js";
import { displayDate, profilePayload, saveResult } from "./profile.js";

const form = document.querySelector("#profile");
const status = document.querySelector("#status");
const scenario = document.querySelector("#scenario");

// Erreurs sous les champs du profil ; sans argument, on les efface.
function showProfileErrors(field, message) {
  for (const name of ["name", "birthday"]) {
    form.elements.namedItem(name).setAttribute("aria-invalid", String(name === field));
    document.querySelector(`#profile-${name}-error`).textContent = name === field ? message : "";
  }
  if (field === "name" || field === "birthday") form.elements.namedItem(field).focus();
}

function render(profile) {
  showProfileErrors();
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

// Connexion, déconnexion et réinitialisation : une seule à la fois, avec une progression visible.
const sessionLock = { disabled: false };

function sessionAction(pending, task) {
  const buttons = document.querySelectorAll("[data-login], [data-logout], #reset");
  return withLock(sessionLock, async () => {
    buttons.forEach(button => (button.disabled = true));
    status.textContent = pending;
    try {
      await task();
    } finally {
      buttons.forEach(button => (button.disabled = false));
    }
  });
}

function changeSession(method) {
  return sessionAction(method === "POST" ? "Connexion…" : "Déconnexion…", async () => {
    try {
      const response = await request("/session", method);
      if (!response.ok) throw new Error();
      scenario.value = "";
      render(method === "POST" ? await response.json() : null);
      status.textContent = "";
    } catch {
      status.textContent = "Connexion au service impossible.";
    }
  });
}

for (const button of document.querySelectorAll("[data-login]"))
  button.onclick = () => changeSession("POST");
for (const button of document.querySelectorAll("[data-logout]"))
  button.onclick = () => changeSession("DELETE");

form.addEventListener("submit", event => {
  event.preventDefault();
  withLock(form.querySelector("button"), async () => {
    status.textContent = "Enregistrement…";
    showProfileErrors();
    try {
      const response = await request("/profile", "PUT", profilePayload(new FormData(form)));
      const result = await saveResult(response);
      if (result.expired) render(null);
      status.textContent = result.message;
      // Si le serveur désigne un champ du formulaire, l'erreur s'affiche à côté.
      if (result.field === "name" || result.field === "birthday") {
        status.textContent = "Profil non enregistré. Corrigez le champ signalé.";
        showProfileErrors(result.field, result.message.replace("Profil non enregistré. ", ""));
      }
    } catch {
      status.textContent = "Service inaccessible. Réessayez.";
    }
  });
});

document.querySelector("#reset").onclick = () => {
  if (!confirm("Effacer les adresses et restaurer le profil de démonstration ?")) return;
  sessionAction("Réinitialisation…", async () => {
    try {
      scenario.value = "";
      const response = await request("/reset", "POST");
      if (response.status === 401) return sessionExpired();
      if (!response.ok) throw new Error();
      render(await response.json());
      status.textContent = "Données réinitialisées.";
    } catch {
      status.textContent = "Réinitialisation impossible. Réessayez.";
    }
  });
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
