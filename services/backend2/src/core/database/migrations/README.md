# Platform database migrations

**Source of truth:** `migrations/platform/*.sql` (run in lexical order).

| File | Contents |
|------|----------|
| `0001_extensions.sql` | `uuid-ossp`, `pgcrypto` |
| `0002_users_auth.sql` | `users`, `roles`, `user_roles` + role seeds |
| `0003_catalog.sql` | `partners`, `place_categories`, `destinations`, system partner |
| `0004_places.sql` | `places` + FKs |
| `0005_trips.sql` | `trips`, `trip_days`, `trip_items` |
| `0006_reviews_notifications.sql` | reviews, notifications stack |
| `0007_tracking_ml_features.sql` | `recommendation_logs`, `interest_tags`, favourites, ML outbox |

## Commands

```bash
cd services/backend2
npm run db:migrate   # apply pending SQL
npm run seed         # migrate + load dataset/*.csv
```

## Runtime (Docker / production)

- `RUN_MIGRATIONS_ON_START=true` — backend applies pending files on boot (tracked in `platform_schema_migrations`).
- `SEED_ON_START=true` — after migrate, load CSV data (destinations, categories, tags, places).

Bundled Postgres (`docker compose --profile bundled-db`) also mounts these SQL files into `docker-entrypoint-initdb.d` on **first volume create**.

Legacy ad-hoc SQL files were moved to `migrations/legacy/`.
