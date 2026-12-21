-- A spotlight item can carry several images for the home carousel.
ALTER TABLE "spotlight_items" ADD COLUMN "extra_media_ids" JSONB NOT NULL DEFAULT '[]';
