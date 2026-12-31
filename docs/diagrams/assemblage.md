# M2 — Diagrammes de conception

## Diagramme de classes commun

Le modèle reprend les structures de ITraceGraph. Les associations de Defect et Recall décrivent les interfaces prévues pour les autres modules.

```mermaid
classDiagram
    class Actor {
        adresse
        role
        actif
    }
    class Asset {
        identifiant
        nom
        type
        dateCreation
    }
    class AssemblyRelation {
        parentId
        childId
        quantite
    }
    class Defect {
        identifiant
        description
        dateCreation
    }
    class Recall {
        identifiant
        statut
        dateCreation
        dateModification
    }
    Defect "0..*" --> "1" Asset : actif
    Defect "0..*" --> "1" Actor : declarant
    Recall "0..*" --> "1" Defect : motif
    Recall "0..*" --> "1" Actor : auteur
    Recall "0..*" --> "0..*" Asset : produits
    Actor "1" --> "0..*" Asset : responsable
    AssemblyRelation "0..*" --> "1" Asset : parent
    AssemblyRelation "0..*" --> "1" Asset : enfant
```

Une relation référence exactement un parent et un enfant. Un même élément peut être enfant de plusieurs assemblages. Le rôle et l'état du responsable sont vérifiés au moment de l'écriture.

## Séquence d'ajout d'un composant

```mermaid
sequenceDiagram
    actor A as Assembleur
    participant F as Fiche produit
    participant W as Web3 et MetaMask
    participant C as Contrat commun
    A->>F: Sélectionner BAT-01 et saisir 2
    F->>W: Demander la signature pour VEH-01
    alt Signature refusée
        W-->>F: Annulation
        F-->>A: Conserver la saisie
    else Signature acceptée
        W->>C: Soumettre VEH-01 → BAT-01, quantité 2
        C->>C: Vérifier droits, références, quantité et absence de cycle
        alt Règle violée
            C-->>W: Rejet sans modification
            W-->>F: Afficher le refus
        else Relation valide
            C->>C: Mettre à jour les deux index et émettre un événement
            C-->>W: Événement ComponentAdded et reçu confirmé
            W-->>F: Confirmer la transaction
            F->>C: Relire la composition
            C-->>F: Composants et quantités
        end
    end
```
