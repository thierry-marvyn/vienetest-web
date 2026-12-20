# Notes de livraison

Temps consacré : environ 2 heures hors installation, d'après l'historique Git (première correction à 17 h 59, dernière à 19 h 29).

Lancement : voir `README.md`. J'ai utilisé Node.js 24 (le README indique 22) et l'API avec Docker Compose.

## Périmètre
Les cinq tickets sont traités. Le carnet permet d'afficher, d'ajouter, de choisir la principale et de supprimer.

Ordre suivi : d'abord les risques d'altération des données (BUG-005, 003, 004), puis BUG-001 et 002, puis le carnet, enfin les cas difficiles. La modification d'une adresse est hors périmètre.

### BUG-005 · Date de naissance décalée
Cause : `new Date(value + "T00:00:00")` est lu en heure locale, puis `toISOString()` écrit en UTC. En UTC+1 ou plus, on obtient la veille.

Deux solutions possibles :
1. **Retenue** : `return value;`. L'API envoie déjà une date `AAAA-MM-JJ` (`LocalDate`), sans heure : aucune conversion n'est nécessaire.
2. Alternative : `new Date(value + "T00:00:00Z").toISOString().slice(0, 10)`. La lecture et l'écriture se font en UTC. Cela rejette un texte non conforme ou vide (`RangeError`), mais pas toutes les dates impossibles : `2026-02-31` devient `2026-03-03`.

La solution 1 est retenue car le serveur valide et fait foi.

### BUG-003 · Faux « Profil enregistré »
Cause : `fetch` ne rejette pas sur une erreur HTTP, seulement quand aucune réponse n'arrive. `response.ok` n'était pas vérifié.

Correction : `saveResult(response)` lit le statut avant d'afficher un message.
- Succès : « Profil enregistré. »
- 401 : retour à l'écran déconnecté et invitation à se reconnecter.
- Autre refus : « Profil non enregistré. » suivi du message du serveur ; le formulaire reste affiché.

Vérifié par un test unitaire (500, 401, 200) et avec la simulation dans le navigateur (500, 409, 401, normal).

### BUG-004 · Double envoi
Cause : rien n'empêchait un second envoi pendant que la première requête était en cours.

Correction : `withLock(button, task)` désactive le bouton, ignore les appels suivants et le réactive dans un `finally`, donc aussi après un échec.

Vérifié par deux tests unitaires et dans le navigateur avec la réponse lente (une seule requête PUT).

### BUG-001 · Reconnexion demandée après actualisation
Cause : au chargement, la page affichait toujours l'écran déconnecté (`render(null)`) sans interroger le serveur.

Correction : `restoreSession()` appelle `GET /api/profile`. Une réponse 200 affiche le profil, un 401 laisse déconnecté sans message, tout autre échec est signalé. Rien n'est stocké côté navigateur : le cookie de session et le serveur font foi.

Vérifié dans le navigateur : connexion puis actualisation (profil affiché), déconnexion puis actualisation (reste déconnecté). Pas de test automatisé pour ce ticket.

### BUG-002 · « Connexion démo » affiché sur téléphone une fois connecté
Cause : la barre de navigation contient deux menus (ordinateur et téléphone), mais `render` ne mettait à jour que celui d'ordinateur.

Correction : mise à jour de tous les boutons `[data-login]` et `[data-logout]`.

Vérifié dans le navigateur en 375 px (connecté, déconnecté, reconnecté) et en 1280 px (connecté). Pas de test automatisé pour ce ticket.

### Carnet d'adresses · affichage
La liste vient de `GET /api/addresses` (`services/addresses.js`). Trois états distincts : chargement, carnet vide, échec avec un bouton « Réessayer ». Un échec n'est jamais présenté comme un carnet vide. Les textes sont insérés avec `textContent`, pour qu'une saisie ne soit pas interprétée comme du HTML.

Vérifié par deux tests unitaires et dans le navigateur (vide, deux adresses, panne 500 puis nouvelle tentative).

### Carnet d'adresses · ajout
Validation dans le navigateur (`validateAddress`) pour aider à la saisie, avec les erreurs près des champs ; le serveur refait les contrôles et fait foi. Le code postal reste un texte, pour garder les zéros initiaux ; le champ ne garde que les chiffres à la frappe et au collage (« BP:11111 » devient « 11111 »), et s'arrête à 5 chiffres en France, 4 en Belgique ; l'indication suit le pays choisi. Changer de pays ne coupe pas un code déjà saisi : il est signalé. Les doublons sont laissés au serveur (409), dont le message est affiché. À cinq adresses, le formulaire est désactivé avec une explication. En cas d'échec, la saisie est conservée.

Vérifié par des tests unitaires et dans le navigateur : champs vides, code postal invalide, simulations 400, 409, 500 et réponse lente (une seule requête), doublon, limite, actualisation, largeur 375 px.

### Carnet d'adresses · adresse principale et suppression
Liste à boutons radio, la principale en premier (tri d'affichage). Deux boutons uniques agissent sur l'adresse cochée : « Définir comme principale » et « Supprimer » (avec confirmation). Cocher n'enregistre rien : au clavier, les flèches enverraient sinon une requête à chaque déplacement. Le glisser-déposer a été écarté (clavier et téléphone). La suppression bloquée de la principale est expliquée au clic sur « Supprimer », sans envoyer de requête (`actionState`) ; la page reste épurée. La liste affichée est uniquement celle renvoyée par le serveur ; après un 404 ou un 409 elle est relue.

Mise en page : les deux blocs sont empilés en pleine largeur pour équilibrer la page.

Vérifié par des tests unitaires et dans le navigateur : 409 et 500 (aucun changement affiché), changement de principale, suppression, largeur 375 px.

### Erreur 400 du profil
Quand le serveur désigne `name` ou `birthday` (nom fait d'espaces, date dans le futur), l'erreur s'affiche sous le champ, qui reçoit le focus. Sinon le message reste général : c'est le cas de la simulation 400, qui désigne `postalCode`, absent de ce formulaire.

### Connexion, déconnexion et réinitialisation
Un verrou commun empêche les doubles envois et un message de progression s'affiche. Une session expirée pendant la réinitialisation ramène à l'écran déconnecté. La simulation « Réponse lente » ne s'applique pas à ces routes : vérifié en ralentissant les requêtes dans le navigateur.

## Vérifications
Commandes : `npm test` (14 tests réussis) et `npm run build` (réussi).

Scénarios manuels dans le navigateur :
- Simulations 400, 401, 409, 500 et réponse lente.
- Coupure réseau, en arrêtant le serveur web page ouverte : profil, ajout, principale, suppression et déconnexion signalent l'échec ; la saisie et la liste restent en place. Après redémarrage, l'enregistrement du profil fonctionne (le serveur de développement avait rechargé la page).
- Largeurs 320, 375 et 1280 px.

Non vérifié : un vrai téléphone, le parcours complet au clavier, un lecteur d'écran, et l'expiration de session pendant une suppression.

## Retour sur le travail
1. **Quels choix techniques avez-vous faits et pourquoi ?**
JavaScript sans bibliothèque supplémentaire, pour rester dans le projet existant. La logique testable est séparée de l'affichage (`saveResult`, `validateAddress`, `actionState`, `withLock`). Le serveur fait foi : l'écran n'affiche que les listes qu'il renvoie. Un verrou unique par type d'action évite les doubles envois.

2. **Quelle difficulté vous a demandé le plus de réflexion ? Comment l’avez-vous examinée ?**
La présentation du choix de l'adresse principale. Un bouton répété sur chaque carte alourdissait la page ; j'ai comparé le glisser-déposer et les boutons radio. J'ai retenu les radios avec une validation par bouton, car un enregistrement dès la sélection enverrait une requête à chaque flèche du clavier.

3. **Quelles sont les limites de votre solution ?**
Pas de test de bout en bout : l'affichage est vérifié à la main. Le carnet n'est pas rafraîchi si un autre onglet le modifie, sauf après un conflit. Une réponse très lente reçue après une déconnexion n'est pas ignorée explicitement. Aucun délai maximal sur les requêtes.

4. **Que feriez-vous avec deux heures supplémentaires ?**
Des tests de bout en bout, un contrôle au clavier et au lecteur d'écran, un essai sur téléphone, un délai maximal sur les requêtes, puis découper `addresses.js` en deux fichiers (liste et formulaire).

5. **Si vous avez utilisé une IA, comment avez-vous vérifié ses propositions ?**
J'ai utilisé Claude Code pour écrire et vérifier le code. J'ai validé les corrections étape par étape, demandé des explications, essayé l'interface et fait modifier plusieurs choix (disposition, liste à boutons radio, textes, code postal). Les corrections sont accompagnées de tests automatisés ou d'essais dans le navigateur, et une affirmation inexacte sur la validation des dates a été écartée après essai.
