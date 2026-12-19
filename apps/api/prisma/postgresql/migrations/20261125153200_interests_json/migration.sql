-- Store interests as a JSON array instead of a text[] scalar list, so the Member model is
-- identical on PostgreSQL and SQLite. Existing values are converted, not dropped.
ALTER TABLE "members" ALTER COLUMN "interests" TYPE JSONB USING to_jsonb("interests");
