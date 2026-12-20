// Une seule action à la fois par bouton : désactivé tant que la requête est en cours.
export async function withLock(button, task) {
  if (button.disabled) return;
  button.disabled = true;
  try {
    await task();
  } finally {
    button.disabled = false;
  }
}
