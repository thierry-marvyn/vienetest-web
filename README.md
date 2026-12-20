# VieneTest · Espace client

Commencez par [la mission et les critères de remise](README-test-competence.md). Le temps de mise en route est exclu des trois heures.

1. Lancez l’API du dépôt **vienetest-api** sur le port 8083 en suivant son README. Au choix, Docker Compose ou Java 21 et Maven.
2. Dans ce dossier, avec Node.js 22 et npm, installez les versions verrouillées puis démarrez Astro.

```sh
npx --yes pnpm@8.15.9 install --frozen-lockfile
npm run dev
```

Ouvrez l’URL affichée par Astro (par défaut http://localhost:4321/). Cliquez sur **Connexion démo**. Le profil de Camille doit apparaître. Utilisez uniquement des données fictives. Si le service ne répond pas, vérifiez que le port 8083 est disponible et que l’API est démarrée. Le serveur de développement relaie les appels /api. Conservez le même hôte dans le navigateur pendant la session.

```sh
npm test
npm run build
```

Les tests utilisent le module intégré node:test. Le build vérifie la génération statique. Utilisez le serveur de développement pour l’exercice avec l’API.

Le projet reprend [Astroship](https://github.com/surjithctly/astroship) de Web3Templates, sous [licence MIT](LICENSE). Illustration d’origine par [Streamline](https://www.figma.com/community/file/1108400791662599811). Les pages marketing du modèle sont hors périmètre.
