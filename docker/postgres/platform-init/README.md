# Platform Postgres init (bundled-db profile)

Compose mounts `services/backend2/src/core/database/migrations/platform/` here on first `postgres-platform` volume creation.

After the container is up, start `backend2` with `SEED_ON_START=true` to load CSV data into `places`, `interest_tags`, etc.

For an existing host Postgres (DBeaver), run `npm run db:migrate` and `npm run seed` from `services/backend2` instead.
