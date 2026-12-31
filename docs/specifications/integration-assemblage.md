# M2 — Lancement et intégration

La branche M2 repose sur le commit M1 `70151d6`, descendant de la fondation `ecf5bc3`. Pour examiner uniquement M2, comparer `git diff 70151d6` après ajout des fichiers à l’index. Intégrer M1 avant la revue finale vers develop.

## Exécution

Depuis la racine, avec Node 22.12+ ou 24 et npm, appliquer les exclusions locales de CONTRIBUTING.md puis lancer les commandes suivantes.

```sh
npm ci
npm run check
npm run chain
```

Dans un deuxième terminal, déployer sur la chaîne éphémère puis exécuter la démonstration une fois sur le contrat neuf.

```sh
npm run deploy
node blockchain/scripts/check-m2.cjs
npm run dev
```

Ouvrir l’URL locale indiquée par Vite, puis la route `#/assembly`. Rechercher VEH-01, ouvrir sa fiche et vérifier BAT-01 avec une quantité de 1. Revenir au catalogue et ouvrir BAT-01 pour retrouver LOT-01. L’accueil doit afficher trois produits et six relations. Les lectures sont publiques. Le mode simulation reste en lecture seule.

## Essai manuel avec MetaMask

Sur un nouveau déploiement, exécuter `node blockchain/scripts/check-m2.cjs ADRESSE_FABRICANT_TEST` avec l’adresse publique d’un compte dédié, distinct des comptes Ganache 0 et 1. Le script inscrit ce fabricant et deux lots. Prévoir un solde local de test pour les frais. Connecter MetaMask au réseau de développement 1337 et créer les actifs dans Registre. Utiliser les IDs 3 à 5 pour BAT-01 à BAT-03, puis 6 à 8 pour VEH-01 à VEH-03.

Dans Assemblages, ouvrir BAT-01, choisir LOT-01 et saisir 1. Refuser la première signature puis confirmer la seconde. Vérifier la quantité, le hash et la présence du lien dans les deux lectures. Compléter les autres liens du [scénario](assemblage.md). Tester le changement de compte et de réseau. L’application réinitialise le compte connecté après un changement de portefeuille.

## Contrat et interface

Assembly hérite d’IdentityAssets et utilise le stockage partagé sans nouveau champ. TraceGraph hérite d’Assembly. Les signatures et le journal correspondent à ITraceGraph. Les lectures getComponents et getParents renvoient des triplets parentId, childId, quantity. Les identifiants absents produisent UnknownId, les relations invalides InvalidRelation et le dépassement de capacité LimitExceeded.

Le registre distingue les lots, les composants et les produits. Pour afficher les sous-assemblages, M2 retient les composants dont le responsable possède actuellement le rôle fabricant. Le registre ne conserve pas le rôle à la création dans Asset. Un changement de rôle peut donc modifier cette classification. L’autorisation d’écriture dépend du propriétaire et de ses droits actuels.

Le build utilise l’ABI générée de TraceGraph. Le catalogue réutilise useRegistry. La fiche utilise getReader et writeContract avec le compte attendu. Les indicateurs de l’accueil comptent les relations directes une seule fois. Après un changement du contrat, recompiler, redéployer et reconstruire l’interface.

## Revue vers develop

La contribution ajoute les relations, la validation du graphe, l’écran Assemblages et les indicateurs. Les tests de fondation utilisent désormais une méthode M3 encore absente pour vérifier le comportement des interfaces indisponibles. La revue doit confirmer la base M1, la mesure de gas aux limites et le parcours avec l’extension MetaMask.
