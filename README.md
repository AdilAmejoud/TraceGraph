# TraceGraph

Socle local de traçabilité automobile. React communique directement avec
Ganache via Ethers. La page d'accueil lit la version du contrat déployé.
Le module [Identités et registre](docs/specifications/m1.md) est disponible
sur les routes #/identity et #/assets. Les autres écrans restent réservés.

## Lancement

Utiliser Node 22.12+ ou Node 24 et npm. Depuis la racine, configurer les
[exclusions locales](CONTRIBUTING.md) puis lancer dans un premier terminal

```sh
npm ci
npm run check
npm run chain
```

Laisser Ganache actif. Dans un second terminal à la racine, exécuter

```sh
npm run deploy
npm run dev
```

Ouvrir l'URL Vite affichée et vérifier « Lecture confirmée » ainsi que
l'adresse imprimée au déploiement. Le RPC local écoute par défaut sur
http://127.0.0.1:7545, réseau 1337, symbole ETH. Dans MetaMask, choisir
ce réseau avec un compte de test. La lecture publique fonctionne sans wallet.
Le premier compte Ganache déploie le contrat. Connecter un autre compte
ne lui donne aucun privilège. Ganache est éphémère. Après un redémarrage,
redéployer avant de relancer Vite. Ne jamais exposer ce RPC sur Internet.

Pour changer de réseau local, copier .env.example vers .env à la racine,
adapter le port et l'identifiant puis relancer les commandes. Le déploiement
écrit cache/local.json. VITE_CONTRACT_ADDRESS est prioritaire si défini.
Pour une démonstration sans chaîne, définir VITE_USE_MOCKS=true et relancer
Vite. Cette simulation n'autorise aucune écriture. Revenir à false pour
vérifier la lecture réelle. Ne mettre aucun secret dans les variables VITE_.

## Vérifications

Hardhat utilise solc local et la cible Shanghai. npm test lance les tests
du contrat et Vitest. npm run build vérifie les types puis produit frontend/dist.
npm run check enchaîne les deux. Pour un build relié au déploiement, le
générer après npm run deploy. Sous Node 24, Ganache peut signaler que µWS
est absent et utiliser son implémentation JavaScript.

Voir [les interfaces et décisions à valider](docs/specifications/integration.md).
