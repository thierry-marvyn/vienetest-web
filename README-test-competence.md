# Mission frontend · Le carnet d’adresses de Camille

Vous reprenez un espace client en Astro et Tailwind. Camille peut ouvrir une session de démonstration et modifier son profil. L’équipe a reçu cinq signalements et souhaite permettre la gestion des adresses de livraison depuis la même page.

**3 heures maximum après [installation](README.md)**. Nous acceptons une livraison partielle. Privilégiez un parcours fiable que vous savez expliquer. L’API Spring est fournie et prête à l’emploi. Seul le dépôt web est à rendre. Aucune inscription, authentification réelle ou modification des autres pages n’est demandée.

## 1. Fiabiliser le profil

| Ticket | Signalement |
| --- | --- |
| BUG-001 | Après actualisation, Camille doit se reconnecter alors que sa session est encore valide. Une déconnexion explicite doit rester effective après actualisation. |
| BUG-002 | Sur téléphone, le menu propose encore de se connecter quand le profil est visible. |
| BUG-003 | Après un refus du serveur, Camille lit que son profil a été enregistré. |
| BUG-004 | En connexion lente, un double clic sur Enregistrer déclenche deux écritures. |
| BUG-005 | La date de naissance du compte de démo est le 15 juin 2001. Dans certains fuseaux horaires, une autre date apparaît. |

Commencez par les risques de perte ou d’altération de données. Consignez les tickets traités et la façon de vérifier vos corrections.

## 2. Livrer le carnet d’adresses

Sur la page d’accueil connectée, affichez les adresses de l’API et prévoyez un état vide. Permettez d’ajouter une adresse, de choisir la principale et de supprimer une adresse. Après actualisation, on doit retrouver les données du serveur. L’édition d’une adresse existante est hors périmètre.

- Chaque adresse comporte rue et numéro (120 caractères maximum), ville (80 maximum), pays et code postal. Tous les champs sont requis. France (FR) accepte cinq chiffres et Belgique (BE) quatre. Conservez les zéros initiaux.
- Cinq adresses maximum. Une adresse identique sur les quatre champs est un doublon. Ignorez la casse et les espaces superflus dans la rue et la ville.
- La première devient principale. Tant que le carnet contient des adresses, exactement une est principale. Pour la supprimer, désignez d’abord une remplaçante, sauf si elle est seule.
- Le serveur fait foi. Aidez Camille à comprendre une action indisponible et à corriger les erreurs. Prévoyez des libellés accessibles, une utilisation au clavier et un affichage sur téléphone.

## 3. Vérifier les cas difficiles

Le README de **vienetest-api** décrit les requêtes. Le sélecteur « Simulation API » permet de répéter un incident. Revenez en mode Normal pour réessayer.

| Situation | Attendu |
| --- | --- |
| Délai de 3 secondes | Progression visible, une seule requête par action en cours |
| 400 | Erreur près du champ si identifiable, sinon message général |
| 401 | Quitter l’espace connecté, expliquer l’expiration et permettre la reconnexion |
| 409 | Expliquer le conflit sans afficher une modification fictive |
| 500 ou réseau coupé | Conserver la saisie, signaler l’échec et permettre une nouvelle tentative |

Testez au moins deux comportements de votre choix avec des tests automatisés supplémentaires. Expliquez les vérifications manuelles complémentaires. Si le temps manque, indiquez ce qui reste à faire.

## Remise et entretien

Renvoyez le projet web par le canal convenu, sans node_modules, dist ni secrets, avec [DECISIONS.md](DECISIONS.md) complété. N’utilisez que des données fictives. Vous pouvez consacrer par exemple 45 min au profil, 90 min au carnet et 45 min aux tests et à la remise.

L’IA est autorisée. Vous êtes responsable du code livré et devez pouvoir le vérifier, l’expliquer et le modifier. Son utilisation ou son absence ne rapporte ni ne retire de points. Aucun historique de conversation n’est demandé.

Le rendu compte pour 35 points (fonctionnement, lisibilité, tests, erreurs et accessibilité). Une revue de 30 min sans IA compte pour 30 points (compréhension, choix et recul critique). Une évolution de 45 min compte pour 35 points (diagnostic, adaptation et méthode). Vous aurez 5 min de réflexion et 15 min de travail sans IA, puis 20 min avec vos outils et 5 min de restitution.
