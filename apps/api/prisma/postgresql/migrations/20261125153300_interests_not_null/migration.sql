-- interests is required in the model; the original text[] column allowed NULL.
UPDATE "members" SET "interests" = '[]'::jsonb WHERE "interests" IS NULL;
ALTER TABLE "members" ALTER COLUMN "interests" SET NOT NULL;
