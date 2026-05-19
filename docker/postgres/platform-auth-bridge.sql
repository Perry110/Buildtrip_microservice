-- Bridge legacy platform `users` table for backend2 auth (run once on recommendation_trip_db)
-- Legacy: "passwordHash", "createdAt", user_roles → roles
-- backend2: hashedPassword maps to passwordHash; adds is_email_verified, role, profile cols

ALTER TABLE users ADD COLUMN IF NOT EXISTS is_email_verified boolean NOT NULL DEFAULT true;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at timestamptz;
ALTER TABLE users ADD COLUMN IF NOT EXISTS role varchar(20) NOT NULL DEFAULT 'user';
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone varchar(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS city varchar(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS country varchar(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS tag_preferences jsonb DEFAULT '{}'::jsonb;

UPDATE users SET is_email_verified = true WHERE is_email_verified IS NOT true;

UPDATE users u
SET role = CASE LOWER(r.code)
  WHEN 'admin' THEN 'admin'
  WHEN 'moderator' THEN 'member'
  ELSE 'user'
END
FROM user_roles ur
JOIN roles r ON r.id = ur."roleId"
WHERE ur."userId" = u.id AND ur."isPrimary" = true;

UPDATE users u
SET role = CASE LOWER(r.code)
  WHEN 'admin' THEN 'admin'
  WHEN 'moderator' THEN 'member'
  ELSE 'user'
END
FROM user_roles ur
JOIN roles r ON r.id = ur."roleId"
WHERE ur."userId" = u.id
  AND u.role = 'user'
  AND NOT EXISTS (
    SELECT 1 FROM user_roles ur2 WHERE ur2."userId" = u.id AND ur2."isPrimary" = true
  );
