# M2 — Preuves d’exécution locale

Base M1 70151d6. Contrat TraceGraph 0.2.0, Ganache 1337, Solidity 0.8.28, cible Shanghai, optimisation 200. Les identifiants et reçus appartiennent à une chaîne éphémère. Le script check-m2.cjs vérifie chaque événement et les deux index.

```text
3 → 1 0x83d3cafd642a1f08f9fc92b61689c9c2b7e1706a5bb983ec492e012409b08a2c gas 254805
4 → 1 0x6c462e7a9342e54b01417fe4ce26adc41ac1ec6a9fa31ee021536a44df6554af gas 237705
5 → 2 0x13c4e2d4bd84604f2f3480e61cec82548ec4e844a06069d8f403eb73839a6509 gas 254805
6 → 3 0xe854f14bc2ccb191af187bb2b27e28ff5ea765cd492341f6120ac7129b21755d gas 258686
7 → 4 0x60fc3a201312872e93d635606b969d105ee4a597475a93101bb634cf0f76db32 gas 258686
8 → 5 0x6d4a2fd0089f7033e991510fb303c560515752012129329f4efaa2d6217f3747 gas 258686
Lot 1 → véhicules 6, 7
Lot 2 → véhicules 8
Doublon refusé. Contrat 0x9f45dF33009FdE6Ba4bc5d54262c8aDF99869Eac
```

## Essai complémentaire dans Edge

Le véhicule de test 99 a été créé après le scénario de référence. Le portefeuille EIP-1193 de test a refusé la première signature. Le second envoi a enregistré deux unités de BAT-01. La lecture inverse a confirmé les deux parents 6 et 99, avec les quantités 1 et 2.

```text
Assemblage confirmé. Transaction 0xa4ad5b13cb58a1361a8286b052ab15a7b549a9ab2f5550181d530bee0bb1904f
Validation, refus, confirmation et lecture inverse OK
```

Captures du build en fonctionnement avant et après l’essai complémentaire.

- [Catalogue initial](m2-catalogue.png)
- [VEH-01](m2-fiche.png)
- [VEH-TEST après confirmation](m2-confirmation.png)
