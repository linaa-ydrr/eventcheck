# 5. Activité : réserver sans surréservation, puis signer

Code correspondant : `BookingService.book`.

```mermaid
flowchart TD
    A([Début : le participant choisit une catégorie]) --> B{Événement et<br/>catégorie existent ?}
    B -- Non --> E1[/404 INTROUVABLE/]
    B -- Oui --> C{L'événement a<br/>commencé ?}
    C -- Oui --> E2[/409 RESERVATION_FERMEE/]
    C -- Non --> D{Le participant a déjà<br/>un billet ?}
    D -- Oui --> E3[/409 DEJA_RESERVE/]
    D -- Non --> F{Catégorie<br/>autorisée ?}
    F -- "Étudiant sans carte, ou code staff faux" --> E4[/403 CARTE_ETUDIANT_REQUISE<br/>ou CODE_STAFF_INVALIDE/]
    F -- Oui --> G["UPDATE atomique :<br/>booked_count + 1<br/>WHERE booked_count < quota"]
    G --> H{1 ligne modifiée ?}
    H -- Non --> R1[ROLLBACK] --> E5[/409 COMPLET/]
    H -- Oui --> I[INSERT du billet, statut VALIDE]
    I --> J{"UNIQUE (user_id, event_id)<br/>respectée ?"}
    J -- Non --> R2["ROLLBACK :<br/>la place est rendue"] --> E3
    J -- Oui --> K[COMMIT]
    K --> L["Signature HMAC-SHA256<br/>de public_id et event_id"]
    L --> M[/201 : billet et jeton du QR code/]
    M --> N([Fin : le QR code s'affiche])
```
