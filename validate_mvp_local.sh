#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

PROJECT_DIR="$ROOT_DIR/backend_node"
APP_URL="${APP_URL:-http://127.0.0.1:3333}"
API_BASE="${API_BASE:-$APP_URL/api/v1}"

ADMIN_EMAIL="${ADMIN_EMAIL:-admin@udps-rdc.local}"
ADMIN_NAME="${ADMIN_NAME:-Administrateur principal}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-AdminPass123!}"

MEMBER_NAME="${MEMBER_NAME:-Jean Dupont}"
MEMBER_EMAIL="${MEMBER_EMAIL:-jean.dupont@example.com}"
MEMBER_PASSWORD="${MEMBER_PASSWORD:-P@ssword12345}"
MEMBER_PHONE="${MEMBER_PHONE:-+243970000001}"

printf '\n[0/7] Vérification du daemon Docker...\n'
if ! docker info >/dev/null 2>&1; then
  echo "Docker n'est pas démarré. Démarrage du daemon..."
  if command -v systemctl >/dev/null 2>&1; then
    sudo systemctl start docker || sudo service docker start || true
  else
    sudo service docker start || true
  fi

  for _ in $(seq 1 30); do
    if docker info >/dev/null 2>&1; then
      break
    fi
    sleep 1
  done
fi

if ! docker info >/dev/null 2>&1; then
  echo "Impossible de démarrer Docker. Vérifie que le daemon Docker est actif sur cette machine."
  exit 1
fi

printf '\n[1/7] Démarrage de PostgreSQL via Docker...\n'
if command -v docker-compose >/dev/null 2>&1; then
  DOCKER_COMPOSE=(docker-compose)
else
  DOCKER_COMPOSE=(docker compose)
fi
"${DOCKER_COMPOSE[@]}" up -d --wait postgres

printf '\n[2/7] Vérification du fichier .env du backend...\n'
if [ ! -f "$PROJECT_DIR/.env" ]; then
  cp "$PROJECT_DIR/.env.example" "$PROJECT_DIR/.env"
fi

printf '\n[3/7] Installation des dépendances du backend...\n'
cd "$PROJECT_DIR"
if [ ! -d node_modules ]; then
  npm install
fi

printf '\n[4/7] Migrations et bootstrap admin...\n'
node ace migration:run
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

printf '\n[6/7] Parcours complet MVP...\n'
SIGNUP_RESPONSE=$(curl -sS -X POST "$API_BASE/auth/signup" \
  -H 'Content-Type: application/json' \
  -d "{\"fullName\":\"$MEMBER_NAME\",\"email\":\"$MEMBER_EMAIL\",\"password\":\"$MEMBER_PASSWORD\",\"passwordConfirmation\":\"$MEMBER_PASSWORD\",\"telephone\":\"$MEMBER_PHONE\"}")

echo "SIGNUP: $SIGNUP_RESPONSE"

ADMIN_LOGIN_RESPONSE=$(curl -sS -X POST "$API_BASE/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")

echo "ADMIN_LOGIN: $ADMIN_LOGIN_RESPONSE"
ADMIN_TOKEN=$(python3 -c 'import json, sys; print(json.load(sys.stdin)["data"]["token"])' <<<"$ADMIN_LOGIN_RESPONSE")

PENDING_RESPONSE=$(curl -sS "$API_BASE/admin/pending" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

echo "PENDING: $PENDING_RESPONSE"
TARGET_ID=$(python3 - "$PENDING_RESPONSE" "$MEMBER_EMAIL" <<'PY'
import json, sys
payload = json.loads(sys.argv[1])
items = payload if isinstance(payload, list) else payload.get('data', [])
email = sys.argv[2].lower()
for item in items:
    if item.get('email', '').lower() == email:
        print(item['id'])
        raise SystemExit
raise SystemExit('Aucun membre trouvé dans la liste en attente')
PY
)

APPROVE_RESPONSE=$(curl -sS -X POST "$API_BASE/admin/accounts/$TARGET_ID/approve" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"role":"MEMBRE","structureId":null,"carteMembreNumero":"UDPS-MVP-001"}')

echo "APPROVE: $APPROVE_RESPONSE"

MEMBER_LOGIN_RESPONSE=$(curl -sS -X POST "$API_BASE/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$MEMBER_EMAIL\",\"password\":\"$MEMBER_PASSWORD\"}")

echo "MEMBER_LOGIN: $MEMBER_LOGIN_RESPONSE"
MEMBER_TOKEN=$(python3 -c 'import json, sys; print(json.load(sys.stdin)["data"]["token"])' <<<"$MEMBER_LOGIN_RESPONSE")
PROFILE_RESPONSE=$(curl -sS "$API_BASE/account/profile" \
  -H "Authorization: Bearer $MEMBER_TOKEN")

echo "PROFILE: $PROFILE_RESPONSE"

STATUS=$(python3 -c 'import json, sys; print(json.load(sys.stdin)["data"]["status"])' <<<"$PROFILE_RESPONSE")
if [ "$STATUS" != "ACTIVE" ]; then
  echo "Validation MVP impossible : le membre n'est pas actif après approbation."
  exit 1
fi

echo
printf '\n[7/7] VALIDATION MVP OK\n'
printf 'Admin: %s\n' "$ADMIN_EMAIL"
printf 'Membre: %s\n' "$MEMBER_EMAIL"
printf 'Statut final: %s\n' "$STATUS"
printf 'URL API: %s\n' "$API_BASE"
