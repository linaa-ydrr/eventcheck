# 4. Machine à états : cycle de vie d'un billet

Table des transitions : `ALLOWED_TRANSITIONS` dans `backend/app/domain/rules.py`.

```mermaid
stateDiagram-v2
    [*] --> VALIDE : réserver [réservations ouvertes, aucun billet pour cet événement, catégorie autorisée, place libre] / booked_count + 1

    VALIDE --> UTILISE : scanner [signature correcte, bon événement, organisateur propriétaire] / used_at = maintenant

    VALIDE --> VALIDE : scanner [signature fausse, autre événement ou accès refusé] / refus
    UTILISE --> UTILISE : scanner / refus « Déjà scanné à HH:MM »

    UTILISE --> [*]

    note right of UTILISE
        État final : aucun retour à VALIDE.
        used_at garde l'heure du premier scan.
    end note
```

| De | Vers | Autorisé |
| --- | --- | --- |
| VALIDE | UTILISE | Oui, une seule fois |
| UTILISE | VALIDE | Interdit |
| UTILISE | UTILISE | Interdit : réponse 409, billet inchangé |

L'annulation d'un billet ne fait pas partie du MVP (hypothèse H3 du README).
