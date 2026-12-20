-- CreateTable
CREATE TABLE "media" (
    "id" UUID NOT NULL,
    "mime" VARCHAR(40) NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "spotlight_items" (
    "id" UUID NOT NULL,
    "kicker_az" VARCHAR(40) NOT NULL DEFAULT '',
    "kicker_en" VARCHAR(40) NOT NULL DEFAULT '',
    "title_az" VARCHAR(120) NOT NULL,
    "title_en" VARCHAR(120) NOT NULL,
    "body_az" VARCHAR(300) NOT NULL DEFAULT '',
    "body_en" VARCHAR(300) NOT NULL DEFAULT '',
    "cta_az" VARCHAR(40) NOT NULL DEFAULT '',
    "cta_en" VARCHAR(40) NOT NULL DEFAULT '',
    "href" VARCHAR(500) NOT NULL DEFAULT '',
    "media_id" UUID,
    "image_url" VARCHAR(500) NOT NULL DEFAULT '',
    "tone" VARCHAR(20) NOT NULL DEFAULT 'blue',
    "starts_at" TIMESTAMP(3),
    "ends_at" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "spotlight_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "spotlight_items_active_sort_order_idx" ON "spotlight_items"("active", "sort_order");

-- AddForeignKey
ALTER TABLE "spotlight_items" ADD CONSTRAINT "spotlight_items_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- The scroll story was removed from the home page.
DELETE FROM "site_settings" WHERE "key" = 'story';
