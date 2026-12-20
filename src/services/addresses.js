import { request, errorMessage } from "./api.js";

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
  show({});
}
