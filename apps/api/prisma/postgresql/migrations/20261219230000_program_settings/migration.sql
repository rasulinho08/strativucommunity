-- AlterTable
ALTER TABLE "mentor_profiles" ADD COLUMN "calendly_url" VARCHAR(300),
ADD COLUMN "bio" TEXT NOT NULL DEFAULT '',
ADD COLUMN "achievements" JSONB,
ADD COLUMN "offerings" JSONB,
ADD COLUMN "session_minutes" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN "featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "sort_order" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "site_settings" (
    "key" VARCHAR(50) NOT NULL,
    "value" JSONB NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "event_categories" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(20) NOT NULL,
    "name_az" VARCHAR(60) NOT NULL,
    "name_en" VARCHAR(60) NOT NULL,
    "description" VARCHAR(300) NOT NULL DEFAULT '',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "event_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mentor_bookings" (
    "id" UUID NOT NULL,
    "mentor_id" UUID NOT NULL,
    "member_id" UUID,
    "topic" VARCHAR(500) NOT NULL DEFAULT '',
    "event_uri" VARCHAR(300),
    "invitee_uri" VARCHAR(300),
    "source" VARCHAR(40) NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mentor_bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mentor_session_feedback" (
    "id" UUID NOT NULL,
    "mentor_id" UUID NOT NULL,
    "member_id" UUID,
    "name" VARCHAR(100) NOT NULL DEFAULT '',
    "email" VARCHAR(254) NOT NULL DEFAULT '',
    "rating" INTEGER NOT NULL,
    "recommend" BOOLEAN,
    "comment" VARCHAR(2000) NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mentor_session_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "event_categories_slug_key" ON "event_categories"("slug");

-- CreateIndex
CREATE INDEX "event_categories_active_sort_order_idx" ON "event_categories"("active", "sort_order");

-- CreateIndex
CREATE INDEX "mentor_bookings_mentor_id_created_at_idx" ON "mentor_bookings"("mentor_id", "created_at");

-- CreateIndex
CREATE INDEX "mentor_session_feedback_mentor_id_created_at_idx" ON "mentor_session_feedback"("mentor_id", "created_at");

-- AddForeignKey
ALTER TABLE "mentor_bookings" ADD CONSTRAINT "mentor_bookings_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "mentor_profiles"("member_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentor_bookings" ADD CONSTRAINT "mentor_bookings_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentor_session_feedback" ADD CONSTRAINT "mentor_session_feedback_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "mentor_profiles"("member_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed the event types that existed as a fixed list until now.
INSERT INTO "event_categories" ("id","slug","name_az","name_en","sort_order","updated_at") VALUES ('8f1c2a10-0000-4000-8000-000000000001','meetup','Görüş','Meetup',0,CURRENT_TIMESTAMP);
INSERT INTO "event_categories" ("id","slug","name_az","name_en","sort_order","updated_at") VALUES ('8f1c2a10-0000-4000-8000-000000000002','workshop','Workshop','Workshop',1,CURRENT_TIMESTAMP);
INSERT INTO "event_categories" ("id","slug","name_az","name_en","sort_order","updated_at") VALUES ('8f1c2a10-0000-4000-8000-000000000003','webinar','Vebinar','Webinar',2,CURRENT_TIMESTAMP);
INSERT INTO "event_categories" ("id","slug","name_az","name_en","sort_order","updated_at") VALUES ('8f1c2a10-0000-4000-8000-000000000004','talk','Çıxış','Talk',3,CURRENT_TIMESTAMP);
INSERT INTO "event_categories" ("id","slug","name_az","name_en","sort_order","updated_at") VALUES ('8f1c2a10-0000-4000-8000-000000000005','hackathon','Hakaton','Hackathon',4,CURRENT_TIMESTAMP);
INSERT INTO "event_categories" ("id","slug","name_az","name_en","sort_order","updated_at") VALUES ('8f1c2a10-0000-4000-8000-000000000006','networking','Networking','Networking',5,CURRENT_TIMESTAMP);
