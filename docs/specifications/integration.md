# Interfaces communes proposées le 29 décembre 2026

Décisions de départ à valider avec Adil et les responsables de modules.
La version 0.2.0 intègre [M1](m1.md), les limites proposées et AccessControl.
Les méthodes M2 à M4 restent des cibles de développement. Voir
[les signatures et événements](../../blockchain/contracts/shared/ITraceGraph.sol)
et [les types correspondants](../../frontend/src/types/index.ts).

## Stockage et accès

Un déploiement TraceGraph compose les futurs modules sur TraceGraphStorage.
Le déployeur reçoit DEFAULT_ADMIN_ROLE. M1 synchronise les changements
de rôle et d'activité avec les droits OpenZeppelin et bloque les mutations directes
grantRole, revokeRole et renounceRole. Ne jamais déduire un droit du rôle
par défaut d'une adresse inconnue. Vérifier chaque mutation dans le contrat.

| Module | Écriture prévue | Lectures et événements |
|---|---|---|
| M1 | Administrateur pour les acteurs. Fournisseur pour les sources. Fabricant pour les assemblages et produits. | getActor, getAsset, getAssetIds. ActorRegistered, RoleAssigned, ActorStatusChanged, AssetRegistered |
| M2 | Fabricant du parent pour addComponent | getComponents et getParents. ComponentAdded |
| M3 | Responsable qualité pour reportDefect | getDefect et getDefectsByAsset. DefectReported |
| M4 | Responsable qualité pour createRecall et updateRecallStatus | getRecall et journaux. RecallCreated, RecallStatusUpdated |

IDs positifs uniques par registre. Garder uint256 en bigint, dates en secondes
Unix, adresses Ethereum et enums ordonnés à partir de zéro. Utiliser id.toString()
pour les clés du graphe. getAssetIds prend un décalage à partir de zéro et une
taille de 1 à 64. Une page au-delà de la fin est vide. Une référence absente
produit UnknownId ou UnknownActor. Un doublon produit DuplicateId.

## Graphe et simulation

M2 maintient les deux index de relations dans la même transaction.
Graph.nodes contient des Asset. Graph.edges contient des AssemblyRelation
orientées du parent vers son composant, de quantité entière positive.
Un lot ne peut avoir d'enfant. Refuser cycles, doublons, auto-relations
et références absentes. Bornes proposées de 64 actifs et 128 liens,
à faire respecter et à mesurer près des limites avant validation de M2.
M3 parcourt les enfants pour rechercher les origines et les parents pour
l'impact. M4 vérifie sur la chaîne les produits visés avant le rappel.
Transitions proposées OPEN → IN_PROGRESS → CLOSED.

Les lectures de simulation exposent deux lots, trois batteries, trois véhicules
et un défaut. getParents(1n) renvoie les relations des batteries 3 et 4.
La batterie 5 et le véhicule 8 relèvent du lot 2. Aucun rappel précréé.
Après intégration, rejouer ces vérifications avec les identifiants de la chaîne.

## Intégration React et Web3

Les routes #/identity, #/assets, #/assembly, #/genealogy, #/quality,
#/recalls et #/audit réservent les écrans. Ahmed coordonne le composant
Panel, la navigation et les couleurs navy, accent et canvas.
Mouad et Ahmed Ouberka partagent frontend/src/web3.
Lire via getReader() et attendre writeContract() pour signer avec MetaMask.
Vérifier le reçu avec tx.wait() avant actualisation. Afficher explicitement
attente, refus, réseau incorrect, erreur et confirmation.
Le build lit l'ABI compilée de TraceGraph. Ne jamais substituer celle
de ITraceGraph à celle du déploiement. Après modification Solidity,
recompiler, redéployer et reconstruire le frontend.
