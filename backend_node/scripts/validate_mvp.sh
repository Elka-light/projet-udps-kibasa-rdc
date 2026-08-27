#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

APP_URL="${APP_URL:-http://127.0.0.1:3333}"
API_BASE="${API_BASE:-$APP_URL/api/v1}"

ADMIN_EMAIL="${ADMIN_EMAIL:-admin@udps-rdc.local}"
ADMIN_NAME="${ADMIN_NAME:-Administrateur principal}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-AdminPass123!}"

MEMBER_NAME="${MEMBER_NAME:-Jean Dupont}"
MEMBER_EMAIL="${MEMBER_EMAIL:-jean.dupont@example.com}"
MEMBER_PASSWORD="${MEMBER_PASSWORD:-P@ssword12345}"
MEMBER_PHONE="${MEMBER_PHONE:-+243970000001}"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker est requis pour démarrer la base PostgreSQL locale."
  exit 1
fi

if [ ! -f .env ]; then
  cp .env.example .env
fi

if command -v docker-compose >/dev/null 2>&1; then
  DOCKER_COMPOSE=(docker-compose)
else
  DOCKER_COMPOSE=(docker compose)
fi

printf '\n[1/7] Démarrage de PostgreSQL...\n'
if ! "${DOCKER_COMPOSE[@]}" up -d --wait postgres; then
  echo "Impossible de démarrer Postgres via Docker. Vérifie Docker Desktop / le daemon Docker."
  exit 1
fi

printf '\n[2/7] Installation des dépendances du backend...\n'
if [ ! -d node_modules ]; then
  npm install
fi

printf '\n[3/7] Exécution des migrations...\n'
node ace migration:run

printf '\n[4/7] Création du super administrateur...\n'
export BOOTSTRAP_ADMIN_EMAIL="$ADMIN_EMAIL"
export BOOTSTRAP_ADMIN_NAME="$ADMIN_NAME"
export BOOTSTRAP_ADMIN_PASSWORD="$ADMIN_PASSWORD"
node ace security:bootstrap-admin >/tmp/udps_bootstrap.log 2>&1 || {
  cat /tmp/udps_bootstrap.log
  exit 1
}
unset BOOTSTRAP_ADMIN_EMAIL BOOTSTRAP_ADMIN_NAME BOOTSTRAP_ADMIN_PASSWORD

printf '\n[5/7] Démarrage du backend API...\n'
node ace serve --port=3333 >/tmp/udps_api.log 2>&1 &
API_PID=$!
trap 'kill "$API_PID" >/dev/null 2>&1 || true' EXIT

for _ in $(seq 1 60); do
  if curl -sf "$APP_URL" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

printf '\n[6/7] Test du parcours membre -> admin -> activation...\n'
SIGNUP_BODY=$(cat <<JSON
{
  "fullName": "$MEMBER_NAME",
  "email": "$MEMBER_EMAIL",
  "password": "$MEMBER_PASSWORD",
  "passwordConfirmation": "$MEMBER_PASSWORD",
  "telephone": "$MEMBER_PHONE"
}
JSON
)

SIGNUP_RESPONSE=$(curl -sS -X POST "$API_BASE/auth/signup" \
  -H 'Content-Type: application/json' \
  -d "$SIGNUP_BODY")

echo "$SIGNUP_RESPONSE"

ADMIN_LOGIN_RESPONSE=$(curl -sS -X POST "$API_BASE/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")
ADMIN_TOKEN=$(python3 -c 'import json,sys; print(json.load(sys.stdin)["data"]["token"])' <<<"$ADMIN_LOGIN_RESPONSE")

PENDING_RESPONSE=$(curl -sS "$API_BASE/admin/pending" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
TARGET_ID=$(python3 - "$PENDING_RESPONSE" "$MEMBER_EMAIL" <<'PY'
import json, sys
payload = json.loads(sys.argv[1])
email = sys.argv[2]
items = payload if isinstance(payload, list) else payload.get('data', [])
for item in items:
    if item.get('email', '').lower() == email.lower():
        print(item['id'])
        raise SystemExit
raise SystemExit("Aucun membre trouvé dans la liste en attente")
PY
)

APPROVAL_RESPONSE=$(curl -sS -X POST "$API_BASE/admin/accounts/$TARGET_ID/approve" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"role":"MEMBRE","structureId":null,"carteMembreNumero":"UDPS-MVP-001"}')

echo "$APPROVAL_RESPONSE"

MEMBER_LOGIN_RESPONSE=$(curl -sS -X POST "$API_BASE/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$MEMBER_EMAIL\",\"password\":\"$MEMBER_PASSWORD\"}")
MEMBER_TOKEN=$(python3 -c 'import json,sys; print(json.load(sys.stdin)["data"]["token"])' <<<"$MEMBER_LOGIN_RESPONSE")
PROFILE_RESPONSE=$(curl -sS "$API_BASE/account/profile" \
  -H "Authorization: Bearer $MEMBER_TOKEN")

echo "$PROFILE_RESPONSE"

STATUS=$(python3 -c 'import json,sys; print(json.load(sys.stdin)["data"]["status"])' <<<"$PROFILE_RESPONSE")
if [ "$STATUS" != "ACTIVE" ]; then
  echo "Validation du MVP échouée : le statut final n'est pas ACTIVE."
  exit 1
fi

echo
printf '\n[7/7] MVP validé avec succès.\n'
printf 'Admin: %s\n' "$ADMIN_EMAIL"
printf 'Membre: %s\n' "$MEMBER_EMAIL"
printf 'Statut final du membre: %s\n' "$STATUS"
printf 'API: %s\n' "$API_BASE"
