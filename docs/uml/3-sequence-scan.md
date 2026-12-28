# 3. Séquence : scan d'un QR code à l'entrée

Code correspondant : `ScannerPage.jsx`, `ScanService.scan`, `ticket_token.py`,
`TicketRepository.mark_used`.

```mermaid
sequenceDiagram
    autonumber
    actor O as Organisateur
    participant F as Frontend (ScannerPage)
    participant A as API (route et dépendances)
    participant S as ScanService
    participant K as ticket_token (HMAC)
    participant D as PostgreSQL

    O->>F: Présente le QR code à la caméra
    F->>A: POST /events/{id}/scans {token} + JWT
    A->>D: SELECT utilisateur du JWT
    alt JWT absent, invalide ou expiré
        A-->>F: 401 NON_AUTHENTIFIE
        F-->>O: Retour à la connexion
    else Rôle participant
        A-->>F: 403 ACCES_REFUSE
    else Organisateur
        A->>S: scan(event_id, token, organizer)
        S->>D: SELECT événement
        break Événement inexistant ou d'un autre organisateur
            S-->>F: 404 INTROUVABLE ou 403 ACCES_REFUSE
        end
        S->>K: verify_ticket(token, TICKET_SECRET)
        alt Signature fausse ou jeton illisible
            K-->>S: InvalidTicketTokenError
            S-->>F: 400 BILLET_INVALIDE
            F-->>O: Écran sombre « Billet invalide ou falsifié »
        else Signature correcte, autre événement
            K-->>S: TicketClaims(ticket_id, autre event_id)
            S-->>F: 409 MAUVAIS_EVENEMENT
            F-->>O: Écran jaune « Billet d'un autre événement »
        else Signature correcte, bon événement
            K-->>S: TicketClaims(ticket_id, event_id)
            S->>D: SELECT billet, participant, catégorie
            alt Billet absent de la base
                S-->>F: 400 BILLET_INVALIDE
            else Statut déjà UTILISE
                S-->>F: 409 DEJA_SCANNE (HH:MM)
                F-->>O: Écran rouge « Déjà scanné à HH:MM »
            else Statut VALIDE
                S->>D: UPDATE tickets SET status = UTILISE, used_at = maintenant<br/>WHERE id = ? AND status = VALIDE
                Note over S,D: Si deux scans arrivent ensemble, la ligne est verrouillée :<br/>le second attend, puis ne modifie aucune ligne.
                S->>D: COMMIT puis SELECT billet
                alt 1 ligne modifiée
                    S-->>F: 200 {holder_name, category, used_at}
                    F-->>O: Écran vert « Entrée autorisée »
                else 0 ligne modifiée
                    S-->>F: 409 DEJA_SCANNE (HH:MM)
                    F-->>O: Écran rouge « Déjà scanné à HH:MM »
                end
            end
        end
    end
    opt Réseau coupé ou délai dépassé
        F-->>O: Écran clair « Le contrôle n'a pas abouti »
    end
```
