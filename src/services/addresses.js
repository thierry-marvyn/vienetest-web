import { request, errorMessage } from "./api.js";
import { withLock } from "./lock.js";

const countries = { FR: "France", BE: "Belgique" };

// Le code postal reste un texte : les zéros initiaux ("06000") sont conservés.
export function addressLines(address) {
  return [address.street, `${address.postalCode} ${address.city}`, countries[address.country] ?? address.country];
}

// Un échec ne doit jamais ressembler à un carnet vide.
export async function readAddresses(response) {
  if (response.ok) return { addresses: await response.json() };
  if (response.status === 401) return { expired: true };
  return { error: await errorMessage(response) };
}

// Même nettoyage que le serveur : espaces superflus retirés, tout reste du texte.
export function cleanAddress(formData) {
  const clean = name => String(formData.get(name) ?? "").trim().replace(/\s+/g, " ");
  return {
    street: clean("street"),
    city: clean("city"),
    postalCode: clean("postalCode"),
    country: clean("country"),
  };
}

const postalLengths = { FR: 5, BE: 4 };

// Chiffres uniquement, sans dépasser la longueur du pays (5 tant qu'aucun pays n'est choisi).
export function limitPostalCode(value, country) {
  return value.replace(/[^0-9]/g, "").slice(0, postalLengths[country] ?? 5);
}

// Aide à la saisie uniquement : le serveur refait les contrôles et fait foi.
export function validateAddress({ street, city, postalCode, country }) {
  const errors = {};
  if (!street) errors.street = "Saisissez la rue et le numéro.";
  else if (street.length > 120) errors.street = "120 caractères maximum.";
  if (!city) errors.city = "Saisissez la ville.";
  else if (city.length > 80) errors.city = "80 caractères maximum.";
  if (!countries[country]) errors.country = "Choisissez un pays.";
  if (!postalCode) errors.postalCode = "Saisissez le code postal.";
  else if (country === "FR" && !/^[0-9]{5}$/.test(postalCode))
    errors.postalCode = "En France, le code postal comporte 5 chiffres.";
  else if (country === "BE" && !/^[0-9]{4}$/.test(postalCode))
    errors.postalCode = "En Belgique, le code postal comporte 4 chiffres.";
  return errors;
}

export async function readWriteResult(response) {
  if (response.ok) return { addresses: await response.json() };
  if (response.status === 401) return { expired: true };
  const body = await response.json().catch(() => ({}));
  return { field: body.field || "", message: body.message || "Réessayez.", conflict: [404, 409].includes(response.status) };
}

const fields = ["street", "city", "country", "postalCode"];

function showErrors(form, errors) {
  for (const name of fields) {
    form.elements.namedItem(name).setAttribute("aria-invalid", String(!!errors[name]));
    form.querySelector(`#${name}-error`).textContent = errors[name] ?? "";
  }
  const first = fields.find(name => errors[name]);
  if (first) form.elements.namedItem(first).focus();
}

// À cinq adresses, le formulaire est désactivé et on dit pourquoi.
function applyLimit(count) {
  const full = count >= 5;
  document.querySelector("#address-fields").disabled = full;
  document.querySelector("#address-limit").hidden = !full;
}

// La principale en premier ; les autres gardent l'ordre du serveur.
export function primaryFirst(addresses) {
  return [...addresses].sort((a, b) => b.primary - a.primary);
}

// Ce que Camille peut faire avec l'adresse cochée. `blocked` explique un refus de suppression.
export function actionState(addresses, selectedId) {
  const selected = addresses.find(address => address.id === selectedId);
  if (!selected) return { primary: false, remove: false, blocked: "" };
  const blocked = selected.primary && addresses.length > 1
    ? "Pour supprimer l'adresse principale, désignez d'abord une autre adresse principale."
    : "";
  return { primary: !selected.primary, remove: true, blocked };
}

// Dernière liste reçue du serveur.
let current = [];

const selectedId = () => Number(document.querySelector("#address-list input:checked")?.value);

function updateActions() {
  const state = actionState(current, selectedId());
  document.querySelector("#address-primary").disabled = !state.primary;
  document.querySelector("#address-delete").disabled = !state.remove;
}

function addressItem(address, checkedId) {
  const item = document.createElement("li");
  const label = document.createElement("label");
  label.className = `flex cursor-pointer items-start gap-3 rounded-xl p-4 text-base font-normal ${
    address.primary ? "border-2 border-teal-800 bg-teal-50" : "border border-slate-200"
  }`;

  const radio = document.createElement("input");
  radio.type = "radio";
  radio.name = "selected";
  radio.value = address.id;
  radio.checked = address.id === checkedId;
  radio.className = "m-0 mt-1 h-4 w-4 shrink-0 p-0 accent-teal-800";

  const content = document.createElement("span");
  content.className = "flex flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1";
  const text = document.createElement("span");
  text.textContent = addressLines(address).join(", "); // textContent : jamais interprété comme du HTML
  content.append(text);
  label.append(radio, content);

  if (address.primary) {
    const badge = document.createElement("span");
    badge.className = "text-xs font-bold uppercase tracking-widest text-teal-800";
    badge.textContent = "★ Principale";
    content.append(badge);
  }
  item.append(label);
  return item;
}

function show({ message = "", addresses, retry = false }) {
  const checkedId = selectedId();
  current = primaryFirst(addresses ?? []);
  document.querySelector("#address-state").textContent = message;
  document.querySelector("#address-retry").hidden = !retry;
  document.querySelector("#address-empty").hidden = addresses?.length !== 0;
  document.querySelector("#address-book").hidden = !current.length;
  document.querySelector("#address-list").replaceChildren(...current.map(address => addressItem(address, checkedId)));
  updateActions();
  applyLimit(current.length);
}

// Après un conflit, on relit le carnet sans effacer l'affichage si la relecture échoue.
async function refreshQuietly() {
  try {
    const result = await readAddresses(await request("/addresses"));
    if (result.addresses) show({ addresses: result.addresses });
  } catch {}
}

// Une seule modification du carnet à la fois, quelle que soit l'action.
const listLock = { disabled: false };

const actions = {
  primary: { method: "PUT", path: id => `/addresses/${id}/primary`, done: "Adresse principale mise à jour.", failed: "Adresse principale non modifiée." },
  delete: { method: "DELETE", path: id => `/addresses/${id}`, done: "Adresse supprimée.", failed: "Adresse non supprimée." },
};

export function setupAddressList(onExpired) {
  const book = document.querySelector("#address-book");
  const feedback = document.querySelector("#address-list-feedback");
  const controls = document.querySelector("#address-book-fields");

  book.addEventListener("change", () => {
    feedback.textContent = "";
    updateActions();
  });

  book.addEventListener("submit", event => {
    event.preventDefault();
    const name = event.submitter?.value;
    const id = selectedId();
    if (!actions[name] || !id) return;
    // L'explication n'apparaît que si Camille essaie de supprimer.
    const { blocked } = actionState(current, id);
    if (name === "delete" && blocked) {
      feedback.textContent = blocked;
      return;
    }
    if (name === "delete" && !confirm("Supprimer cette adresse ?")) return;
    const action = actions[name];

    withLock(listLock, async () => {
      controls.disabled = true;
      feedback.textContent = "Enregistrement…";
      try {
        const result = await readWriteResult(await request(action.path(id), action.method));
        if (result.expired) return onExpired();
        // Aucune anticipation : on affiche uniquement la liste renvoyée par le serveur.
        if (result.addresses) {
          show({ addresses: result.addresses });
          feedback.textContent = action.done;
        } else {
          feedback.textContent = `${action.failed} ${result.message}`;
          if (result.conflict) await refreshQuietly();
        }
      } catch {
        feedback.textContent = `${action.failed} Vérifiez la connexion et réessayez.`;
      } finally {
        controls.disabled = false;
      }
      // Le focus reste dans le carnet pour continuer au clavier.
      const next = book.querySelector("input:checked") ?? book.querySelector("input");
      (next ?? document.querySelector('#address-form [name="street"]')).focus();
    });
  });
}

export function setupAddressForm(onExpired) {
  const form = document.querySelector("#address-form");
  const feedback = document.querySelector("#address-feedback");
  const postalCode = form.elements.namedItem("postalCode");

  const country = form.elements.namedItem("country");
  const hint = form.querySelector("#postalCode-hint");

  // Frappe et collage : seuls les chiffres autorisés restent dans le champ.
  postalCode.addEventListener("input", () => {
    const limited = limitPostalCode(postalCode.value, country.value);
    if (limited !== postalCode.value) postalCode.value = limited;
  });

  // L'indication suit le pays. Un code déjà saisi n'est pas coupé : il est signalé.
  country.addEventListener("change", () => {
    const length = postalLengths[country.value];
    hint.textContent = length ? `${length} chiffres pour ce pays.` : "";
    const tooLong = length && postalCode.value.length > length;
    form.querySelector("#postalCode-error").textContent = tooLong ? `Ce code dépasse ${length} chiffres.` : "";
    postalCode.setAttribute("aria-invalid", String(!!tooLong));
  });
  form.addEventListener("reset", () => (hint.textContent = ""));

  form.addEventListener("submit", event => {
    event.preventDefault();
    const address = cleanAddress(new FormData(form));
    const errors = validateAddress(address);
    feedback.textContent = "";
    showErrors(form, errors);
    if (Object.keys(errors).length) return;

    withLock(form.querySelector("button"), async () => {
      feedback.textContent = "Ajout en cours…";
      try {
        const result = await readWriteResult(await request("/addresses", "POST", address));
        if (result.expired) return onExpired();
        if (result.addresses) {
          show({ addresses: result.addresses });
          form.reset();
          feedback.textContent = "Adresse ajoutée.";
          return;
        }
        const nearField = fields.includes(result.field);
        showErrors(form, nearField ? { [result.field]: result.message } : {});
        feedback.textContent = nearField
          ? "Adresse non ajoutée. Corrigez le champ signalé."
          : `Adresse non ajoutée. ${result.message}`;
        if (result.conflict) await refreshQuietly();
      } catch {
        feedback.textContent = "Adresse non ajoutée. Vérifiez la connexion : votre saisie est conservée.";
      }
    });
  });
}

export async function loadAddresses(onExpired) {
  show({ message: "Chargement des adresses…" });
  try {
    const result = await readAddresses(await request("/addresses"));
    if (result.expired) onExpired();
    else if (result.error) show({ message: `Adresses indisponibles. ${result.error}`, retry: true });
    else show({ addresses: result.addresses });
  } catch {
    show({ message: "Adresses indisponibles. Vérifiez la connexion.", retry: true });
  }
}

export function clearAddresses() {
  const form = document.querySelector("#address-form");
  form.reset();
  showErrors(form, {});
  document.querySelector("#address-feedback").textContent = "";
  document.querySelector("#address-list-feedback").textContent = "";
  show({});
}
