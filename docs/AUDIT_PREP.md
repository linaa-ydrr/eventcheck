# Préparer l'audit de code

Chaque membre doit pouvoir **expliquer**, **modifier** et **réparer** le code. Entraînez-vous sur une
branche, puis annulez avec `git restore .`.

## Le chemin d'une requête

`Page React` → `lib/api.js` → `api/routes` → `api/deps.py` (qui êtes-vous ? quel rôle ?) → `services`
(que dit la règle ?) → `domain/rules.py` (calcul pur) → `repositories` (SQL) → PostgreSQL.

Une erreur métier (`DomainError`) remonte jusqu'à `api/errors.py`, qui la traduit en code HTTP.

## Répartition proposée

| Membre | À maîtriser | Fichiers |
| --- | --- | --- |
| [MEMBRE 1] | Réservation et concurrence | `booking_service.py`, `repositories/tickets.py`, `BookingPanel.jsx` |
| [MEMBRE 2] | Billet signé et scan | `ticket_token.py`, `scan_service.py`, `ScannerPage.jsx` |
| [MEMBRE 3] | Événements, météo, droits | `event_service.py`, `weather_service.py`, `deps.py`, `useApi.js` |

Chacun doit aussi savoir raconter les deux autres parties en une minute.

## Questions probables

**Pourquoi pas un simple `if places > 0` ?** Entre la lecture et l'écriture, une autre requête peut
prendre la place. L'`UPDATE` conditionnel fait les deux en une instruction.

**Que se passe-t-il si le même utilisateur clique deux fois ?** Les deux requêtes prennent une place,
mais `UNIQUE (user_id, event_id)` refuse le second billet. Le rollback rend la place.

**À quoi sert `can_transition` si l'`UPDATE` suffit ?** À exprimer la règle et à répondre vite dans le
cas courant. En cas de scans simultanés, c'est l'`UPDATE` qui décide.

**Pourquoi `compare_digest` ?** Une comparaison normale s'arrête au premier caractère faux : sa durée
donne des indices. `compare_digest` prend toujours le même temps.

**Peut-on lire le contenu du QR code ?** Oui, il est encodé, pas chiffré. On ne peut pas le modifier
sans casser la signature, et il ne contient aucune donnée personnelle.

**Une capture d'écran du billet fonctionne-t-elle ?** Oui, une fois : la première personne entre, les
suivantes voient l'écran rouge. Le nom affiché permet de vérifier l'identité.

**Pourquoi 404 et non 403 pour le billet d'un autre ?** Pour ne pas confirmer qu'il existe.

**Où évitez-vous le N+1 ?** `_WITH_DETAILS` dans les dépôts charge les relations avec la liste.

## Modifications en direct

1. **Fermer les réservations une heure avant le début.**
   `ensure_booking_open` dans `rules.py` : remplacer `now >= start_at` par
   `now >= start_at - timedelta(hours=1)`. Le test `test_booking_closes_when_event_starts` échoue :
   adaptez-le.
2. **Météo sur 5 jours.** `WEATHER_WINDOW = timedelta(days=5)`, puis adapter les bornes du test.
3. **Mot de passe de 10 caractères.** `Password` dans `schemas/auth.py` **et** `checkPassword` dans
   `validation.js`, sans oublier les textes d'aide.
4. **Nouvel endpoint** `GET /events/{event_id}/stats`, réservé au propriétaire : dépendance `Organizer`,
   puis `events.get_owned(...)`, puis `count_used`.

## Bugs simulés

| Symptôme | Où regarder | Cause possible |
| --- | --- | --- |
| « Impossible de joindre le serveur » | Onglet Réseau du navigateur : erreur CORS ou adresse | `FRONTEND_URL`, `VITE_API_URL` |
| 401 sur toutes les pages | `Authorization` envoyé ? `JWT_SECRET` changé ? | `api.js`, `security.py` |
| 422 à la création | `error.details.fields` dans la réponse | Schéma Pydantic et formulaire différents |
| Tous les billets sont invalides | `TICKET_SECRET` différent de celui de la réservation | Variables de Render |
| 409 COMPLET alors qu'il reste des places | Comparer `booked_count` et le nombre de billets | Compteur modifié à la main |
| Mauvaise heure affichée | L'API renvoie de l'UTC, l'écran affiche Alger | `format.js`, `rules.py` |
| 500 | Journaux de Render : la trace complète y est | Selon la trace |

Méthode : reproduire, regarder le code HTTP, décider si le problème vient du frontend (requête fausse),
de l'API (réponse fausse) ou de la base (donnée fausse), puis écrire un test qui échoue avant de
corriger.
