export async function errorMessage(response) {
  const body = await response.json().catch(() => ({}));
  return body.message || "Réessayez.";
}

export function request(path, method = "GET", data) {
  const headers = {};
  if (data) headers["Content-Type"] = "application/json";
  const scenario = document.querySelector("#scenario").value;
  if (scenario && path !== "/session" && path !== "/reset") headers["X-Demo"] = scenario;
  return fetch("/api" + path, { method, headers, body: JSON.stringify(data) });
}
