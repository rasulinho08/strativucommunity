-- AlterTable
ALTER TABLE "members" ADD COLUMN "bio" TEXT NOT NULL DEFAULT '';
ALTER TABLE "members" ADD COLUMN "handle" TEXT;
ALTER TABLE "members" ADD COLUMN "headline" TEXT NOT NULL DEFAULT '';
ALTER TABLE "members" ADD COLUMN "links" JSONB;
ALTER TABLE "members" ADD COLUMN "location" TEXT NOT NULL DEFAULT '';
ALTER TABLE "members" ADD COLUMN "points" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "members" ADD COLUMN "skills" JSONB;
ALTER TABLE "members" ADD COLUMN "visibility" TEXT NOT NULL DEFAULT 'members';

-- AlterTable
ALTER TABLE "blog_posts" ADD COLUMN "author_id" TEXT REFERENCES "members" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "mentor_profiles" (
    "member_id" TEXT NOT NULL PRIMARY KEY,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "expertise" JSONB NOT NULL,
    "topics" TEXT NOT NULL,
    "company" TEXT NOT NULL DEFAULT '',
    "role" TEXT NOT NULL DEFAULT '',
    "years_experience" INTEGER NOT NULL,
    "formats" JSONB NOT NULL,
    "availability" TEXT NOT NULL DEFAULT '',
    "monthly_capacity" INTEGER NOT NULL DEFAULT 2,
    "languages" JSONB NOT NULL,
    "decided_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "mentor_profiles_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "mentorship_requests" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mentor_id" TEXT NOT NULL,
    "mentee_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "topic" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "note" TEXT,
    "scheduled_for" DATETIME,
    "responded_at" DATETIME,
    "completed_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "mentorship_requests_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "members" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "mentorship_requests_mentee_id_fkey" FOREIGN KEY ("mentee_id") REFERENCES "members" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "type" TEXT NOT NULL DEFAULT 'meetup',
    "format" TEXT NOT NULL DEFAULT 'offline',
    "location" TEXT NOT NULL DEFAULT '',
    "online_url" TEXT,
    "starts_at" DATETIME NOT NULL,
    "ends_at" DATETIME NOT NULL,
    "capacity" INTEGER,
    "registration_open" BOOLEAN NOT NULL DEFAULT true,
    "cover_image_url" TEXT,
    "language" TEXT NOT NULL DEFAULT 'az',
    "host_name" TEXT NOT NULL DEFAULT 'Strativu Community',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "created_by_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "events_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "members" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "event_registrations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "event_id" TEXT NOT NULL,
    "member_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'registered',
    "checked_in_at" DATETIME,
    "cancelled_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "event_registrations_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "event_registrations_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "feedback" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kind" TEXT NOT NULL,
    "author_id" TEXT,
    "subject_id" TEXT,
    "target_id" TEXT NOT NULL DEFAULT '',
    "rating" INTEGER NOT NULL,
    "nps" INTEGER,
    "comment" TEXT NOT NULL DEFAULT '',
    "tags" JSONB NOT NULL,
    "anonymous" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "feedback_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "members" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "feedback_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "members" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "points_entries" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "member_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "ref_id" TEXT NOT NULL DEFAULT '',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "points_entries_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "track_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "props" JSONB NOT NULL,
    "visitor_hash" TEXT NOT NULL,
    "member_id" TEXT,
    "device" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "members_handle_key" ON "members"("handle");

-- CreateIndex
CREATE INDEX "mentor_profiles_status_idx" ON "mentor_profiles"("status");

-- CreateIndex
CREATE INDEX "mentorship_requests_mentor_id_status_idx" ON "mentorship_requests"("mentor_id", "status");

-- CreateIndex
CREATE INDEX "mentorship_requests_mentee_id_status_idx" ON "mentorship_requests"("mentee_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "events_slug_key" ON "events"("slug");

-- CreateIndex
CREATE INDEX "events_status_starts_at_idx" ON "events"("status", "starts_at");

-- CreateIndex
CREATE INDEX "event_registrations_member_id_idx" ON "event_registrations"("member_id");

-- CreateIndex
CREATE UNIQUE INDEX "event_registrations_event_id_member_id_key" ON "event_registrations"("event_id", "member_id");

-- CreateIndex
CREATE INDEX "feedback_kind_created_at_idx" ON "feedback"("kind", "created_at");

-- CreateIndex
CREATE INDEX "feedback_subject_id_idx" ON "feedback"("subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "feedback_author_id_kind_target_id_key" ON "feedback"("author_id", "kind", "target_id");

-- CreateIndex
CREATE INDEX "points_entries_created_at_idx" ON "points_entries"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "points_entries_member_id_action_ref_id_key" ON "points_entries"("member_id", "action", "ref_id");

-- CreateIndex
CREATE INDEX "track_events_name_created_at_idx" ON "track_events"("name", "created_at");

-- CreateIndex
CREATE INDEX "track_events_created_at_idx" ON "track_events"("created_at");
