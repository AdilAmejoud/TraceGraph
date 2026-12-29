# Contribuer à TraceGraph

Après revue de la fondation par Adil, partir du même commit approuvé de develop.
Conserver main stable. Ouvrir une PR ciblée vers develop avec les tests, les
limites et les changements d'interface. Demander une revue à un autre membre.

| Responsable | Branche | Zone principale |
|---|---|---|
| Mouad | feat/identity-assets | Identités, registre, stockage |
| Ahmed | feat/assembly-products | Relations, produits, composants UI |
| Adil | feat/genealogy-quality | Graphe, défauts, intégration |
| Ahmed Ouberka | feat/recall-audit | Rappels, audit, déploiement |

Chaque module ajoute ses écrans dans frontend/src/features et ses contrats
dans blockchain/contracts/modules en réutilisant la base unique. Aligner
les changements de types, événements ou stockage avec les consommateurs.

Avant installation, compléter localement le fichier indiqué par
`git rev-parse --git-path info/exclude` avec les motifs ci-dessous.

```text
node_modules/
cache/
artifacts/
dist/
coverage/
.env
.env.local
*.tsbuildinfo
```

Exécuter `npm run check`. Examiner `git status -sb`, sélectionner uniquement
les chemins voulus avec `git add -- chemin1 chemin2`, lire `git diff --cached`
et lancer `git diff --cached --check`. Exclure les secrets et les données locales.
