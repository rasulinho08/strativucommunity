-- AlterTable
ALTER TABLE "mentor_profiles" ADD COLUMN "calendly_url" TEXT;
ALTER TABLE "mentor_profiles" ADD COLUMN "bio" TEXT NOT NULL DEFAULT '';
ALTER TABLE "mentor_profiles" ADD COLUMN "achievements" JSONB;
ALTER TABLE "mentor_profiles" ADD COLUMN "offerings" JSONB;
ALTER TABLE "mentor_profiles" ADD COLUMN "session_minutes" INTEGER NOT NULL DEFAULT 30;
ALTER TABLE "mentor_profiles" ADD COLUMN "featured" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "mentor_profiles" ADD COLUMN "sort_order" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "site_settings" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" JSONB NOT NULL,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "event_categories" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name_az" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "mentor_bookings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mentor_id" TEXT NOT NULL,
    "member_id" TEXT,
    "topic" TEXT NOT NULL DEFAULT '',
    "event_uri" TEXT,
    "invitee_uri" TEXT,
    "source" TEXT NOT NULL DEFAULT '',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mentor_bookings_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "mentor_profiles" ("member_id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "mentor_bookings_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "mentor_session_feedback" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mentor_id" TEXT NOT NULL,
    "member_id" TEXT,
    "name" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "rating" INTEGER NOT NULL,
    "recommend" BOOLEAN,
    "comment" TEXT NOT NULL DEFAULT '',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "mentor_session_feedback_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "mentor_profiles" ("member_id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "event_categories_slug_key" ON "event_categories"("slug");

-- CreateIndex
CREATE INDEX "event_categories_active_sort_order_idx" ON "event_categories"("active", "sort_order");

-- CreateIndex
CREATE INDEX "mentor_bookings_mentor_id_created_at_idx" ON "mentor_bookings"("mentor_id", "created_at");

-- CreateIndex
CREATE INDEX "mentor_session_feedback_mentor_id_created_at_idx" ON "mentor_session_feedback"("mentor_id", "created_at");

-- Seed the event types that existed as a fixed list until now.
INSERT INTO "event_categories" ("id","slug","name_az","name_en","sort_order","updated_at") VALUES ('8f1c2a10-0000-4000-8000-000000000001','meetup','Görüş','Meetup',0,CURRENT_TIMESTAMP);
INSERT INTO "event_categories" ("id","slug","name_az","name_en","sort_order","updated_at") VALUES ('8f1c2a10-0000-4000-8000-000000000002','workshop','Workshop','Workshop',1,CURRENT_TIMESTAMP);
INSERT INTO "event_categories" ("id","slug","name_az","name_en","sort_order","updated_at") VALUES ('8f1c2a10-0000-4000-8000-000000000003','webinar','Vebinar','Webinar',2,CURRENT_TIMESTAMP);
INSERT INTO "event_categories" ("id","slug","name_az","name_en","sort_order","updated_at") VALUES ('8f1c2a10-0000-4000-8000-000000000004','talk','Çıxış','Talk',3,CURRENT_TIMESTAMP);
INSERT INTO "event_categories" ("id","slug","name_az","name_en","sort_order","updated_at") VALUES ('8f1c2a10-0000-4000-8000-000000000005','hackathon','Hakaton','Hackathon',4,CURRENT_TIMESTAMP);
INSERT INTO "event_categories" ("id","slug","name_az","name_en","sort_order","updated_at") VALUES ('8f1c2a10-0000-4000-8000-000000000006','networking','Networking','Networking',5,CURRENT_TIMESTAMP);
