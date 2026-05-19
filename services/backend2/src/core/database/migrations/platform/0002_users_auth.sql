-- Users + legacy role mapping (camelCase columns match TypeORM entities)

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "deletedAt" timestamptz,
  email varchar(255) NOT NULL,
  "passwordHash" varchar,
  username varchar(100),
  "avatarUrl" varchar,
  gender varchar,
  "birthDate" varchar,
  location varchar,
  bio varchar,
  "isActive" boolean NOT NULL DEFAULT true,
  provider varchar,
  "providerId" varchar,
  is_email_verified boolean NOT NULL DEFAULT true,
  email_verified_at timestamptz,
  role varchar(20) NOT NULL DEFAULT 'user',
  phone varchar(20),
  city varchar(100),
  country varchar(100),
  tag_preferences jsonb DEFAULT '{}'::jsonb
);

CREATE UNIQUE INDEX IF NOT EXISTS "UQ_users_email" ON users (email) WHERE "deletedAt" IS NULL;

CREATE TABLE IF NOT EXISTS roles (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  code varchar(50) NOT NULL,
  name varchar(100) NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "UQ_roles_code" ON roles (code);

CREATE TABLE IF NOT EXISTS user_roles (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "userId" uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  "roleId" uuid NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  "isPrimary" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "IDX_user_roles_user_id" ON user_roles ("userId");

INSERT INTO roles (id, code, name) VALUES
  ('b0000001-0000-4000-8000-000000000001', 'USER', 'User'),
  ('b0000002-0000-4000-8000-000000000002', 'ADMIN', 'Administrator'),
  ('b0000003-0000-4000-8000-000000000003', 'MODERATOR', 'Moderator')
ON CONFLICT (id) DO NOTHING;
