-- CreateTable
CREATE TABLE "media" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BLOB NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "spotlight_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kicker_az" TEXT NOT NULL DEFAULT '',
    "kicker_en" TEXT NOT NULL DEFAULT '',
    "title_az" TEXT NOT NULL,
    "title_en" TEXT NOT NULL,
    "body_az" TEXT NOT NULL DEFAULT '',
    "body_en" TEXT NOT NULL DEFAULT '',
    "cta_az" TEXT NOT NULL DEFAULT '',
    "cta_en" TEXT NOT NULL DEFAULT '',
    "href" TEXT NOT NULL DEFAULT '',
    "media_id" TEXT,
    "image_url" TEXT NOT NULL DEFAULT '',
    "tone" TEXT NOT NULL DEFAULT 'blue',
    "starts_at" DATETIME,
    "ends_at" DATETIME,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "spotlight_items_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "spotlight_items_active_sort_order_idx" ON "spotlight_items"("active", "sort_order");

-- The scroll story was removed from the home page.
DELETE FROM "site_settings" WHERE "key" = 'story';
