# M2 — Support oral

## Diapositive 4 — Qui peut déclarer un assemblage ?

- Le fournisseur déclare les éléments sources.
- L'assembleur actif renseigne la composition de ses propres produits.
- Le responsable qualité consulte les dépendances.

**À l'oral.** Un véhicule et une batterie existent déjà dans le registre. L'assembleur déclare leur relation et la quantité utilisée. Le contrat vérifie l'identité du signataire et sa responsabilité sur le véhicule.

## Diapositive 5 — Deux lectures pour une relation

- VEH-01 → BAT-01 → LOT-01
- Lecture directe depuis le véhicule vers le lot.
- Lecture inverse depuis le lot vers les véhicules concernés.

**À l'oral.** L'index inverse évite de parcourir tous les produits pour rechercher les utilisateurs d'un lot. Les deux index doivent rester cohérents. Pour empêcher une boucle, on vérifie si l'enfant peut déjà atteindre le parent.

## Diapositive 6 — Démonstration de l'assemblage

- Choisir un composant et sa quantité.
- Vérifier le reçu Ganache puis la composition dans la fiche.
- Vérifier le refus du doublon par appel statique.

**À l'oral.** Montrer les deux véhicules partageant LOT-01 puis vérifier que VEH-03 utilise LOT-02. La transaction a consommé 258 686 unités de gas pour le lien entre VEH-01 et BAT-01 sur Ganache. Préciser que le coût dépend du graphe et du contrat intégré.

## Questions pour la soutenance

**Pourquoi un graphe orienté acyclique ?** Une boucle ferait dépendre un élément de lui-même. Un graphe acyclique permet aussi à plusieurs assemblages de partager un même lot.

**Pourquoi vérifier les droits dans le contrat ?** Un utilisateur peut appeler le contrat directement. La vérification doit donc porter sur le signataire de la transaction.

**Quel est le coût de l'index inverse ?** Il ajoute des écritures lors de l'assemblage. Il facilite ensuite la recherche des parents. Le coût exact se mesure sur le reçu de transaction.

**Quand afficher le succès ?** Après confirmation de la transaction. La signature seule indique que l'utilisateur a autorisé l'envoi.


**Comment la vérification du cycle reste-t-elle bornée ?** La file contient au plus 64 actifs. Chaque sommet est ajouté une seule fois. Le contrat inspecte au plus 128 liens. La recherche dans la file est linéaire. À la limite, notre scénario Hardhat a consommé 1 534 441 unités de gas pour la 128e relation.

**Que se passe-t-il si la lecture échoue après confirmation ?** La fiche conserve le hash confirmé. Actualiser relance uniquement getComponents.
