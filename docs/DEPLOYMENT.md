# Déploiement gratuit, sans carte bancaire

Ordre à respecter : **GitHub, Neon, Render, Vercel**, puis retour sur Render. Les libellés des boutons
peuvent changer légèrement d'un mois à l'autre.

## Variables d'environnement

| Variable | Où | Valeur |
| --- | --- | --- |
| `DATABASE_URL` | Render | Chaîne de connexion copiée depuis Neon |
| `JWT_SECRET` | Render | Texte aléatoire de 32 caractères ou plus |
| `TICKET_SECRET` | Render | Un **autre** texte aléatoire de 32 caractères ou plus |
| `FRONTEND_URL` | Render | Adresse Vercel, sans `/` final |
| `PYTHON_VERSION` | Render | `3.13.5` |
| `JWT_EXPIRE_MINUTES` | Render, facultatif | `120` par défaut |
| `VITE_API_URL` | Vercel | Adresse Render, sans `/` final |

Pour générer un secret : `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
Ne changez plus `TICKET_SECRET` après l'ouverture des réservations : tous les QR codes déjà émis
deviendraient invalides.

## 1. Base de données : Neon

1. Créez un compte sur <https://neon.com> avec GitHub, puis un projet `eventcheck` dans une région
   européenne.
2. Cliquez sur **Connect** et copiez la chaîne qui commence par `postgresql://`.
3. Gardez-la privée : elle contient le mot de passe.

## 2. API : Render

1. Créez un compte sur <https://render.com> avec GitHub.
2. **New**, puis **Web Service**, puis choisissez le dépôt `eventcheck`.
3. Remplissez :

   | Champ | Valeur |
   | --- | --- |
   | Region | La même zone que Neon |
   | Branch | `main` |
   | Root Directory | `backend` |
   | Language | Python 3 |
   | Build Command | `pip install -r requirements.txt && alembic upgrade head && python seed.py` |
   | Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
   | Instance Type | **Free** |
   | Health Check Path | `/health` |

4. Ajoutez les variables du tableau. Pour `FRONTEND_URL`, mettez provisoirement
   `http://localhost:5173`.
5. Lancez le déploiement, puis ouvrez `https://VOTRE-API.onrender.com/docs`.

`seed.py` ne crée les données de démonstration qu'une fois : les déploiements suivants ne changent rien.

## 3. Interface : Vercel

1. Créez un compte **Hobby** sur <https://vercel.com> avec GitHub.
2. **Add New**, puis **Project**, puis importez `eventcheck`.
3. **Root Directory** : `frontend`. Le framework Vite est détecté automatiquement.
4. **Environment Variables** : `VITE_API_URL` = l'adresse de Render.
5. **Deploy**, puis copiez l'adresse principale du projet.

## 4. Relier les deux

Sur Render, page **Environment**, remplacez `FRONTEND_URL` par l'adresse Vercel exacte et enregistrez.
Sans cette étape, le navigateur bloque les appels et le site affiche « Impossible de joindre le serveur ».

## Avant la soutenance

La veille, recréez les événements avec des dates fraîches pour que la météo s'affiche :

```bash
cd backend
# .env contient la DATABASE_URL de Neon
python seed.py --reset
```

Cette commande supprime **tous les événements et billets des deux clubs de démonstration**, puis les
recrée. Les autres comptes et leurs événements ne sont pas touchés. Dix minutes avant de passer, ouvrez
`/health` pour réveiller l'API.

## Problèmes fréquents

| Symptôme | Cause probable |
| --- | --- |
| Le build Render échoue avec `Field required` | Une variable d'environnement manque |
| « Impossible de joindre le serveur » sur le site | `FRONTEND_URL` ou `VITE_API_URL` faux, ou `/` en trop |
| `VITE_API_URL` changée sans effet | Il faut redéployer sur Vercel : la valeur est lue pendant le build |
| Page 404 en rechargeant une adresse | Root Directory différent de `frontend`, donc `vercel.json` ignoré |
| La caméra ne s'ouvre pas | Le site doit être en HTTPS et l'autorisation acceptée |
