# Décisions d'architecture

## ADR 1. Modélisation et concurrence : zéro surréservation

**Contexte.** Un quota ne doit jamais être dépassé et une personne n'a qu'un billet par événement, même
si plusieurs requêtes arrivent au même instant.

**Options étudiées**

| Option | Avantage | Limite |
| --- | --- | --- |
| Compter les billets puis insérer | Simple | Faux : deux requêtes lisent le même total |
| `SELECT ... FOR UPDATE` puis `UPDATE` | Correct | Deux requêtes, verrou tenu plus longtemps |
| `UPDATE` conditionnel | Correct, une seule requête | Demande un compteur stocké |

**Décision.** `UPDATE ticket_categories SET booked_count = booked_count + 1 WHERE id = ? AND
booked_count < quota`, dans la même transaction que l'insertion du billet. Zéro ligne modifiée signifie
« complet ». `UNIQUE (user_id, event_id)` bloque le double billet et le rollback rend la place.

`SELECT ... FOR UPDATE` reste utilisé quand l'organisateur change un quota : il faut alors lire le
nombre de réservations avant de décider.

Le scan suit le même principe : `UPDATE tickets ... WHERE status = 'VALIDE'`. Les statuts `VALIDE` et
`UTILISE` forment une machine à états à une seule transition, `VALIDE` vers `UTILISE`.

**Conséquences.** `booked_count` est une donnée dérivée. Elle est modifiée au même endroit et dans la
même transaction que le billet, et un `CHECK` en base la protège. Les tests de concurrence lancent huit
requêtes simultanées sur PostgreSQL.

## ADR 2. Intégration externe et performance

**Contexte.** La météo d'Open-Meteo est utile, mais sa lenteur ou sa panne ne doit pas gêner la
réservation. L'hébergement gratuit offre peu de ressources.

**Options étudiées.** Appel direct depuis le navigateur (pas de cache partagé, règle des 7 jours
contournable), stockage en base (tâche planifiée nécessaire), appel depuis l'API avec cache.

**Décision.** L'API appelle Open-Meteo sur une route séparée, `/events/{id}/weather`.

- Aucun appel si l'événement est en intérieur ou débute dans plus de 7 jours.
- Délai maximal de 3 secondes.
- Cache en mémoire de 30 minutes, partagé par les événements au même endroit le même jour.
- Une panne est retenue 1 minute, pour ne pas faire attendre chaque visiteur.
- Une réponse illisible ou incomplète est traitée comme une panne : statut `UNAVAILABLE`, code 200.

**SQL.** Index sur `events.organizer_id`, `events.start_at`, `tickets.event_id` et
`tickets (category_id, event_id)`. Les contraintes `UNIQUE` indexent déjà `users.email`,
`tickets.public_id`, `tickets (user_id, event_id)` et `ticket_categories (event_id, name)`. Les listes
utilisent `joinedload` et `selectinload`, donc un nombre fixe de requêtes. Le tableau de bord compte les
entrées avec un seul `GROUP BY`.

**Conséquences.** Le cache disparaît quand Render s'endort, ce qui est sans gravité. Avec plusieurs
instances, il faudrait un cache partagé.

## ADR 3. Sécurité et déploiement gratuit

**Contexte.** Billets infalsifiables, données privées, et hébergement sans carte bancaire.

**Décisions**

- **Billet** : jeton HMAC-SHA256 avec `TICKET_SECRET`, distinct de `JWT_SECRET`. Un JWT aurait aussi
  convenu, mais il est plus long, donc le QR code est plus dense et plus difficile à lire. Le jeton
  contient un identifiant aléatoire et l'événement, sans donnée personnelle.
- **Session** : JWT de 2 heures, mots de passe hachés avec argon2. Le jeton est dans `localStorage`, car
  le frontend et l'API ont deux domaines différents : un cookie tiers serait souvent bloqué. Le risque
  est le vol par script injecté ; React échappe les textes et nous n'injectons jamais de HTML.
- **Autorisation** : le rôle est vérifié dans les dépendances FastAPI, la propriété dans les services.
  L'événement d'un autre organisateur renvoie 403. Le billet d'un autre participant renvoie 404, pour
  ne pas confirmer son existence.
- **CORS** : seuls `FRONTEND_URL` et `http://localhost:5173` sont acceptés.

**Adaptation aux offres gratuites**

| Limite | Réponse |
| --- | --- |
| Render s'endort après 15 minutes | Route `/health` sans base, et message d'attente après 4 secondes |
| Disque de Render effacé | Aucun fichier enregistré, visuels dessinés en SVG |
| PostgreSQL gratuit de Render temporaire | Base sur Neon |
| Neon met la base en veille | `pool_pre_ping` rouvre la connexion |

**Conséquences.** Il n'y a pas de limitation du nombre d'essais de connexion ou de code staff. Ce serait
la première amélioration pour un usage réel.
