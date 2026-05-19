# Phần bạn tự triển khai (source code)

Scaffold monorepo đã có đủ **Docker, env, dataset, SQL init ML, config Nest/FastAPI** — chưa có mã nguồn ứng dụng.

## 1. Nest — `services/platform/src/`

Tạo cây thư mục theo `.cursor/rules/platform-structure.mdc` §4.2:

- `main.ts`, `app.module.ts`, `app.controller.ts`
- `core/` — auth, config, database (migrations, seeds, `typeorm.datasource.cjs`), filters, guards, interceptors
- `modules/` — trip (DDD mẫu), place, user, notification, permission

Sau khi có `src/`:

```bash
cd services/platform
npm install
npm run start:dev
```

Migration/seed (khi đã có `src/core/database/`):

```bash
npm run migration:run
npm run seed
```

**Env:** copy `platform/.env.example` → `platform/.env`. Chạy local: `PLATFORM_DB_HOST=localhost`, `QUEUE_REDIS_HOST=127.0.0.1`, `RABBITMQ_HOST=127.0.0.1`. Có thể symlink `.env` vào `services/platform/.env`.

## 2. FastAPI — `services/ml-model-service/app/`

Tạo package `app/` theo §8 trong rules (hoặc `services/ml-model-service/README.md` §3):

- `main.py`, `api/v1/itinerary_router.py`, `schemas/`, `services/`, `infra/`, `messaging/`, `ml_core/`

Local:

```bash
cd services/ml-model-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8001
```

## 3. Chạy hạ tầng (không cần `src` / `app`)

```bash
cd platform
copy .env.example .env
docker compose up -d postgres-platform postgres-ml redis rabbitmq
```

Khi đã build xong Nest + ML:

```bash
docker compose up -d --build
```

## 4. Dataset

CSV mẫu nằm trong `dataset/`. Trong Docker, mount `./dataset` → `/app/dataset`. Biến trong `.env.example` trỏ `placev2.csv`, `categories_for_places.csv`, `destination.csv`.
