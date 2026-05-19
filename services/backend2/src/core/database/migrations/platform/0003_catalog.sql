-- Partners, categories, destinations

CREATE TABLE IF NOT EXISTS partners (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name varchar(255) NOT NULL,
  slug varchar(100) NOT NULL,
  "ownerUserId" uuid,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "deletedAt" timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS "UQ_partners_slug" ON partners (slug) WHERE "deletedAt" IS NULL;

CREATE TABLE IF NOT EXISTS place_categories (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name varchar(255) NOT NULL,
  slug varchar(255) NOT NULL,
  "parentId" uuid
);

CREATE UNIQUE INDEX IF NOT EXISTS "UQ_place_categories_slug" ON place_categories (slug);

CREATE TABLE IF NOT EXISTS destinations (
  id uuid PRIMARY KEY,
  slug varchar(64) NOT NULL,
  name varchar(255) NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "UQ_destinations_slug" ON destinations (slug);

INSERT INTO destinations (id, slug, name) VALUES
  ('a0000001-0000-4000-8000-000000000001', 'ho-chi-minh', 'TP.HCM'),
  ('a0000002-0000-4000-8000-000000000002', 'da-lat', 'Đà Lạt'),
  ('a0000003-0000-4000-8000-000000000003', 'vung-tau', 'Vũng Tàu')
ON CONFLICT (id) DO NOTHING;

-- System partner for CSV-imported places
INSERT INTO partners (id, name, slug, "ownerUserId") VALUES
  ('c0000001-0000-4000-8000-000000000001', 'Platform Import', 'platform-import', NULL)
ON CONFLICT (id) DO NOTHING;
