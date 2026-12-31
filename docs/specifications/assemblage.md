# M2 — Scénarios de validation

Ces scénarios décrivent les résultats attendus. Les identifiants et quantités sont des uint256. Les bornes sont de 64 actifs et 128 relations.

## Préparation

Utiliser deux assembleurs actifs A et B, un assembleur inactif et un fournisseur. Les trois véhicules et les batteries appartiennent à A. Les lots appartiennent au fournisseur. Préparer aussi un composant assemblé appartenant à B et trois sous-assemblages distincts X, Y et Z appartenant à A.

Exécuter chaque scénario de rejet sur un état connu. Relever les lectures directes et inverses avant et après la tentative. Vérifier l'absence de nouvelle relation et d'événement d'ajout. Pour les contrôles d'autorisation, appeler directement le contrat avec le compte concerné.

## Contrat et lectures

| Cas | Action | Résultat attendu |
| --- | --- | --- |
| Assemblage | A ajoute BAT-01 à VEH-01 avec la quantité 2 | Un lien dans chaque sens, quantité 2 et un événement conforme à l'interface |
| Référence inconnue | Utiliser un parent puis un enfant absent du registre | Rejet dans les deux cas |
| Quantité | Envoyer zéro | Rejet |
| Doublon | Répéter VEH-01 → BAT-01 avec la quantité 3 | Rejet et quantité initiale conservée |
| Type | Utiliser un lot comme parent ou un produit comme enfant | Rejet |
| Droits | Utiliser un fournisseur, un assembleur inactif ou B sur VEH-01 | Rejet pour chaque compte |
| Propriété | A ajoute un enfant au composant de B | Rejet |
| Auto-relation | Ajouter X → X | Rejet |
| Cycle direct | Après X → Y, ajouter Y → X | Rejet |
| Cycle indirect | Après X → Y → Z, ajouter Z → X | Rejet |
| Chemins partagés | Ajouter X → Y, X → Z et Y → Z | Trois liens valides, aucun cycle |
| Limite | Ajouter 128 liens puis tenter le 129e | Dernière opération admissible acceptée, dépassement rejeté |

## Démonstration sur Ganache

Sur un état initial distinct, enregistrer les relations suivantes avec une quantité de 1 pour chaque lien.

- VEH-01 → BAT-01 → LOT-01
- VEH-02 → BAT-02 → LOT-01
- VEH-03 → BAT-03 → LOT-02

Lire les parents de LOT-01. Le résultat doit contenir BAT-01 et BAT-02 une seule fois chacun. Lire ensuite les parents de ces batteries et vérifier que l'ensemble obtenu est exactement {VEH-01, VEH-02}. Vérifier séparément que LOT-02 mène uniquement à VEH-03.

## Interface et transaction

| Situation | Critère de validation |
| --- | --- |
| Catalogue ou composition vide | Message explicite après lecture réussie |
| Saisie invalide | Quantité vide, nulle, négative ou fractionnaire refusée avant signature |
| Compte ou réseau incorrect | Action bloquée et indication du problème |
| Refus de signature | Saisie conservée, aucun succès annoncé |
| Confirmation en attente | Un seul envoi malgré un second clic |
| Échec du contrat | Erreur visible et composition inchangée |
| Confirmation | Composition actualisée à partir du contrat |
| Lecture échouée après confirmation | Confirmation conservée, nouvelle lecture possible sans nouvel envoi |

Pour chaque exécution, relever la base Git, le réseau, le compte de test, la commande, le résultat et, si disponible, le hash de transaction et le gas consommé.
