"""Configuration des tests. La base de production n'est JAMAIS utilisée.

Sans variable TEST_DATABASE_URL, les tests tournent sur un fichier SQLite temporaire.
Avec TEST_DATABASE_URL (PostgreSQL, comme dans la CI), les tests de concurrence tournent aussi.
"""

import os
import tempfile
from pathlib import Path

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL") or (
    f"sqlite:///{Path(tempfile.mkdtemp()) / 'eventcheck_test.db'}"
)
if "test" not in TEST_DATABASE_URL.rsplit("/", 1)[-1]:
    raise RuntimeError("Le nom de la base de test doit contenir le mot « test ».")

# Les variables d'environnement passent avant le fichier .env : à définir avant tout import.
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ["JWT_SECRET"] = "secret-jwt-de-test-0123456789-0123456789"
os.environ["TICKET_SECRET"] = "secret-billet-de-test-0123456789-012345"
os.environ["FRONTEND_URL"] = "https://eventcheck.example.com"
