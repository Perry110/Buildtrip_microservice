-- Reviews, rating snapshot queue, notifications

CREATE TABLE IF NOT EXISTS place_reviews (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "deletedAt" timestamptz,
  "placeId" uuid NOT NULL,
  "userId" uuid NOT NULL,
  rating smallint NOT NULL,
  comment text,
  "imageUrls" jsonb
);

CREATE INDEX IF NOT EXISTS "IDX_place_reviews_place_id" ON place_reviews ("placeId");
CREATE UNIQUE INDEX IF NOT EXISTS "IDX_place_reviews_user_place_unique"
  ON place_reviews ("userId", "placeId");

CREATE TABLE IF NOT EXISTS place_rating_snapshot_events (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "deletedAt" timestamptz,
  "eventId" uuid NOT NULL,
  "eventType" varchar(64) NOT NULL,
  status varchar(32) NOT NULL,
  "placeId" uuid NOT NULL,
  "aggregateId" uuid NOT NULL,
  attempts int NOT NULL DEFAULT 0,
  "processedAt" timestamptz,
  "lastError" text,
  payload jsonb
);

CREATE UNIQUE INDEX IF NOT EXISTS "IDX_place_rating_snapshot_events_event_id"
  ON place_rating_snapshot_events ("eventId");

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "deletedAt" timestamptz,
  "sourceEventId" varchar(128) NOT NULL,
  "recipientUserId" uuid NOT NULL,
  type varchar(64) NOT NULL,
  title varchar(255) NOT NULL,
  body text NOT NULL,
  data jsonb,
  "isRead" boolean NOT NULL DEFAULT false,
  "readAt" timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS "IDX_notifications_source_event_id"
  ON notifications ("sourceEventId");
CREATE INDEX IF NOT EXISTS "IDX_notifications_recipient_user_id"
  ON notifications ("recipientUserId");
CREATE INDEX IF NOT EXISTS "IDX_notifications_is_read" ON notifications ("isRead");

CREATE TABLE IF NOT EXISTS notification_deliveries (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "deletedAt" timestamptz,
  "sourceEventId" varchar(1000) NOT NULL,
  channel varchar(32) NOT NULL,
  "templateCode" varchar(64) NOT NULL,
  recipient varchar(255) NOT NULL,
  payload jsonb NOT NULL,
  status varchar(16) NOT NULL,
  attempts int NOT NULL DEFAULT 0,
  "lastError" text,
  "sentAt" timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS "IDX_notification_deliveries_source_event"
  ON notification_deliveries ("sourceEventId");
CREATE INDEX IF NOT EXISTS "IDX_notification_deliveries_recipient"
  ON notification_deliveries (recipient);
CREATE INDEX IF NOT EXISTS "IDX_notification_deliveries_status"
  ON notification_deliveries (status);

CREATE TABLE IF NOT EXISTS notification_preferences (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "deletedAt" timestamptz,
  "userId" uuid NOT NULL,
  type varchar(64) NOT NULL,
  "emailEnabled" boolean NOT NULL DEFAULT true,
  "inAppEnabled" boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX IF NOT EXISTS "IDX_notification_preferences_user_type_unique"
  ON notification_preferences ("userId", type);
CREATE INDEX IF NOT EXISTS "IDX_notification_preferences_user_id"
  ON notification_preferences ("userId");
