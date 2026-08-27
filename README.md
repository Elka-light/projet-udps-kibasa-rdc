# UDPS Kibasa RDC

Backend API pour la gestion des membres et des structures territoriales de l'UDPS Kibasa RDC.

## Prérequis

- Node.js 22 ou supérieur
- PostgreSQL 16 avec l'extension PostGIS

Le fichier `docker-compose.yml` fournit une base PostgreSQL/PostGIS pour le développement local.

## Démarrage local

```bash
docker compose up -d
cd backend_node
cp .env.example .env
npm install
npm run typecheck
node ace migration:run
npm run dev
```

## Initialisation sécurisée

Après les migrations, créez une seule fois le premier super administrateur avec
des variables temporaires. Ne placez jamais son mot de passe dans un fichier
versionné ni dans l'historique de la commande.

```bash
export BOOTSTRAP_ADMIN_EMAIL=admin@example.org
export BOOTSTRAP_ADMIN_NAME='Administrateur principal'
read -rsp 'Mot de passe initial : ' BOOTSTRAP_ADMIN_PASSWORD
export BOOTSTRAP_ADMIN_PASSWORD
node ace security:bootstrap-admin
unset BOOTSTRAP_ADMIN_EMAIL BOOTSTRAP_ADMIN_PASSWORD BOOTSTRAP_ADMIN_NAME
```

La commande refuse de créer un deuxième super administrateur.

L'API est alors disponible sur `http://localhost:3333/api/v1`.

La migration active automatiquement l'extension `postgis`. Le rôle PostgreSQL utilisé doit donc avoir le droit de créer cette extension. Si ce n'est pas le cas, un administrateur doit l'activer une fois dans la base :

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

## Configuration

Copiez `backend_node/.env.example` vers `backend_node/.env` et adaptez les valeurs de connexion :

```env
DB_CONNECTION=pg
DB_HOST=127.0.0.1
DB_PORT=5432
DB_USER=udps
DB_PASSWORD=change_this_password
DB_DATABASE=udps_kibasa
```

Ne versionnez jamais le fichier `.env`.

## Schéma de données

Les migrations s'exécutent dans cet ordre :

1. `structures` : fédérations, sections, sous-sections et cellules, avec relation parent-enfant et position géographique PostGIS ;
2. `users` : utilisateurs rattachés facultativement à une structure ;
3. `auth_access_tokens` : jetons d'accès.

Les colonnes SQL utilisent le `snake_case` (`full_name`, `structure_id`, `carte_membre_numero`) et le code TypeScript utilise le `camelCase` (`fullName`, `structureId`, `carteMembreNumero`). Le fichier `backend_node/database/schema.ts` est généré par Lucid après les migrations et ne doit pas être modifié manuellement.

## Vérifications

```bash
cd backend_node
npm run typecheck
npm run lint
npm test
```

Les tests utilisent une instance PostGIS isolée, non persistante, définie dans
`docker-compose.yml` :

```bash
docker compose up -d --wait postgres_test
cd backend_node
npm test
```

## Endpoints actuels

- `POST /api/v1/auth/signup`
- `POST /api/v1/auth/login`
- `GET /api/v1/account/profile` (jeton requis)
- `POST /api/v1/account/logout` (jeton requis)
