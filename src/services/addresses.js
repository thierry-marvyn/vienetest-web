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

export function digitsOnly(value) {
  return value.replace(/[^0-9]/g, "");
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

export async function readAddResult(response) {
  if (response.ok) return { addresses: await response.json() };
  if (response.status === 401) return { expired: true };
  const body = await response.json().catch(() => ({}));
  return { field: body.field || "", message: body.message || "Réessayez.", conflict: response.status === 409 };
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

function addressItem(address) {
  const item = document.createElement("li");
  item.className = "rounded-xl border border-slate-200 p-4";
  if (address.primary) {
    const badge = document.createElement("p");
    badge.className = "mb-1 text-xs font-bold uppercase tracking-widest text-teal-800";
    badge.textContent = "Principale";
    item.append(badge);
  }
  for (const line of addressLines(address)) {
    const row = document.createElement("p");
    row.textContent = line; // textContent : la saisie n'est jamais interprétée comme du HTML
    item.append(row);
  }
  return item;
}

function show({ message = "", addresses, retry = false }) {
  document.querySelector("#address-state").textContent = message;
  document.querySelector("#address-retry").hidden = !retry;
  document.querySelector("#address-empty").hidden = addresses?.length !== 0;
  document.querySelector("#address-list").replaceChildren(...(addresses ?? []).map(addressItem));
  applyLimit(addresses?.length ?? 0);
}

// Après un conflit, on relit le carnet sans effacer l'affichage si la relecture échoue.
async function refreshQuietly() {
  try {
    const result = await readAddresses(await request("/addresses"));
    if (result.addresses) show({ addresses: result.addresses });
  } catch {}
}

export function setupAddressForm(onExpired) {
  const form = document.querySelector("#address-form");
  const feedback = document.querySelector("#address-feedback");
  const postalCode = form.elements.namedItem("postalCode");

  // Frappe et collage : seuls les chiffres restent dans le champ.
  postalCode.addEventListener("input", () => {
    const digits = digitsOnly(postalCode.value);
    if (digits !== postalCode.value) postalCode.value = digits;
  });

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
        const result = await readAddResult(await request("/addresses", "POST", address));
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
  show({});
}
