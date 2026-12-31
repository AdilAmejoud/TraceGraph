# M2 — Assemblage et gestion des produits

## Besoin et acteurs

Un fabricant doit pouvoir reconstituer la composition d'un véhicule à partir de ses batteries et des lots de cellules utilisés. Un lot peut alimenter plusieurs batteries. La quantité décrit la composition déclarée, sans gestion de stock ni suivi individuel des pièces.

Le fournisseur déclare les lots et composants sources dans le registre commun. L'assembleur actif renseigne les liens des produits et sous-assemblages dont il est responsable. Le responsable qualité consulte les dépendances pour identifier les produits concernés par un défaut.

## Parcours de l'assembleur

Le catalogue affiche les produits du registre. La fiche d'un produit indique son responsable, les éléments qui le composent directement et leurs quantités. Pour ajouter un élément, l'assembleur sélectionne une référence existante, saisit une quantité entière positive et confirme la transaction dans MetaMask.

### Maquette de la fiche produit

```text
Produits / VEH-01                       Retour au catalogue
Véhicule VEH-01                         Responsable  Atelier A

Composition directe
Référence         Type                  Quantité
BAT-01            Batterie              1

Ajouter un élément
Référence [ BAT-02 · Batterie  ▾ ]     Quantité [ 1 ]
                         [ Enregistrer l'assemblage ]
```

Une composition vide est distinguée d'une erreur de lecture. Le formulaire conserve la saisie si la signature est refusée. Pendant la confirmation, le bouton est désactivé. Après confirmation, la fiche relit la composition. Si cette lecture échoue, une action de rafraîchissement permet de réessayer sans envoyer une seconde transaction.

## Conception

Chaque relation orientée du parent vers l'enfant porte une quantité. Un produit ou un composant assemblé peut contenir un composant ou un lot. Un lot ne peut pas contenir d'élément. La paire parent-enfant est unique et les relations validées sont conservées.

L'index direct répond à la question « De quoi est composé ce produit ? ». L'index inverse répond à la question « Quels assemblages utilisent cet élément ? ». Les deux index doivent refléter la même relation après chaque écriture. Le contrat vérifie les droits et les références, même si l'appel contourne l'interface.

Pour préserver un graphe orienté acyclique, l'ajout de P → C exige de vérifier si C peut déjà atteindre P. Si ce chemin existe, l'ajout fermerait une boucle. Le parcours doit respecter les limites du graphe validées par l'équipe. La mesure du coût en gas dépendra du nombre de relations examinées et des écritures effectuées.

## Validation

Le scénario de référence relie deux véhicules à un lot commun par deux batteries. La lecture inverse doit retrouver les deux véhicules et exclure le troisième, qui utilise un lot indépendant. Les cas de rejet vérifient aussi l'absence de modification des deux index.

### Implémentation

Le contrat unique TraceGraph hérite d’Assembly, qui réutilise IdentityAssets. La fonction addComponent vérifie les deux identifiants, le propriétaire du parent, le rôle actif du signataire et la quantité. Les deux index contiennent la même structure AssemblyRelation. La transaction émet ComponentAdded après les deux écritures. Un rejet annule l’ensemble de l’opération.

Pour détecter un cycle, le contrat parcourt les enfants à partir de l’élément proposé. Il mémorise les identifiants déjà visités dans une file de taille maximale égale au nombre d’actifs. Cette méthode accepte des identifiants espacés et évite de visiter deux fois un sous-assemblage partagé. La recherche linéaire dans la file donne un coût maximal en O(V × E + V), avec V actifs et E liens. Les limites de 64 actifs et de 128 relations bornent le parcours.

La route #/assembly utilise la liste des actifs et l’état du compte fournis par le registre. La fiche lit getComponents. Le formulaire utilise le service Web3 partagé et attend un reçu de statut 1 avant de relire la composition. L’accueil affiche le nombre de produits et de relations, calculé à partir des lectures directes.

## Résultats

La compilation et le build ont réussi. Les 15 tests Hardhat et les 15 tests Vitest ont réussi, dont 6 tests M2 dans chaque suite. Les essais Solidity confirment que les refus préservent les deux index. La dernière relation autorisée dans le scénario à 64 actifs a consommé 1 534 441 unités de gas sur Hardhat. La tentative suivante a produit LimitExceeded. Cette mesure dépend du graphe parcouru.

Sur Ganache, six transactions ont lié les trois véhicules à leurs batteries et aux deux lots. La lecture inverse de LOT-01 a donné VEH-01 et VEH-02. LOT-02 a donné uniquement VEH-03. L’ajout de BAT-01 à VEH-01 a consommé 258 686 unités de gas.

Dans Edge, un portefeuille de test EIP-1193 a simulé un refus de signature avant d’envoyer une transaction réelle à Ganache. Le formulaire a conservé la quantité 2. La fiche de VEH-TEST a ensuite affiché la confirmation et la lecture inverse de BAT-01 a renvoyé la nouvelle relation. L’essai avec l’extension MetaMask reste à réaliser.

[Catalogue](../evidence/m2-catalogue.png) · [Fiche produit](../evidence/m2-fiche.png) · [Confirmation](../evidence/m2-confirmation.png) · [Reçus et mesures](../evidence/m2-ganache.md)

Les [scénarios de validation](../specifications/assemblage.md) et les [instructions de lancement](../specifications/integration-assemblage.md) permettent de reproduire les essais.
