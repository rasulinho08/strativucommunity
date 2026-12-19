-- AlterEnum
ALTER TYPE "BlogStatus" ADD VALUE 'pending';

-- CreateEnum
CREATE TYPE "ProfileVisibility" AS ENUM ('public', 'members', 'private');

-- CreateEnum
CREATE TYPE "MentorStatus" AS ENUM ('pending', 'approved', 'rejected', 'paused');

-- CreateEnum
CREATE TYPE "MentorshipStatus" AS ENUM ('pending', 'accepted', 'declined', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('draft', 'published', 'cancelled');

-- CreateEnum
CREATE TYPE "RegistrationStatus" AS ENUM ('registered', 'waitlisted', 'cancelled', 'attended', 'no_show');

-- CreateEnum
CREATE TYPE "FeedbackKind" AS ENUM ('event', 'mentor', 'mentee', 'platform');

-- AlterTable
ALTER TABLE "members" ADD COLUMN     "bio" VARCHAR(1500) NOT NULL DEFAULT '',
ADD COLUMN     "handle" VARCHAR(30),
ADD COLUMN     "headline" VARCHAR(120) NOT NULL DEFAULT '',
ADD COLUMN     "links" JSONB,
ADD COLUMN     "location" VARCHAR(80) NOT NULL DEFAULT '',
ADD COLUMN     "points" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "skills" JSONB,
ADD COLUMN     "visibility" "ProfileVisibility" NOT NULL DEFAULT 'members';

-- AlterTable
ALTER TABLE "blog_posts" ADD COLUMN     "author_id" UUID;

-- CreateTable
CREATE TABLE "mentor_profiles" (
    "member_id" UUID NOT NULL,
    "status" "MentorStatus" NOT NULL DEFAULT 'pending',
    "expertise" JSONB NOT NULL,
    "topics" VARCHAR(1000) NOT NULL,
    "company" VARCHAR(100) NOT NULL DEFAULT '',
    "role" VARCHAR(100) NOT NULL DEFAULT '',
    "years_experience" INTEGER NOT NULL,
    "formats" JSONB NOT NULL,
    "availability" VARCHAR(200) NOT NULL DEFAULT '',
    "monthly_capacity" INTEGER NOT NULL DEFAULT 2,
    "languages" JSONB NOT NULL,
    "decided_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mentor_profiles_pkey" PRIMARY KEY ("member_id")
);

-- CreateTable
CREATE TABLE "mentorship_requests" (
    "id" UUID NOT NULL,
    "mentor_id" UUID NOT NULL,
    "mentee_id" UUID NOT NULL,
    "status" "MentorshipStatus" NOT NULL DEFAULT 'pending',
    "topic" VARCHAR(120) NOT NULL,
    "message" VARCHAR(1500) NOT NULL,
    "note" VARCHAR(500),
    "scheduled_for" TIMESTAMP(3),
    "responded_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mentorship_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "summary" VARCHAR(300) NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "type" VARCHAR(20) NOT NULL DEFAULT 'meetup',
    "format" VARCHAR(10) NOT NULL DEFAULT 'offline',
    "location" VARCHAR(200) NOT NULL DEFAULT '',
    "online_url" VARCHAR(300),
    "starts_at" TIMESTAMP(3) NOT NULL,
    "ends_at" TIMESTAMP(3) NOT NULL,
    "capacity" INTEGER,
    "registration_open" BOOLEAN NOT NULL DEFAULT true,
    "cover_image_url" VARCHAR(300),
    "language" "Language" NOT NULL DEFAULT 'az',
    "host_name" VARCHAR(100) NOT NULL DEFAULT 'Strativu Community',
    "status" "EventStatus" NOT NULL DEFAULT 'draft',
    "created_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_registrations" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "status" "RegistrationStatus" NOT NULL DEFAULT 'registered',
    "checked_in_at" TIMESTAMP(3),
    "cancelled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "event_registrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback" (
    "id" UUID NOT NULL,
    "kind" "FeedbackKind" NOT NULL,
    "author_id" UUID,
    "subject_id" UUID,
    "target_id" VARCHAR(64) NOT NULL DEFAULT '',
    "rating" INTEGER NOT NULL,
    "nps" INTEGER,
    "comment" VARCHAR(1500) NOT NULL DEFAULT '',
    "tags" JSONB NOT NULL,
    "anonymous" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "points_entries" (
    "id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "action" VARCHAR(40) NOT NULL,
    "points" INTEGER NOT NULL,
    "ref_id" VARCHAR(64) NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "points_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "track_events" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" VARCHAR(40) NOT NULL,
    "path" VARCHAR(300) NOT NULL,
    "props" JSONB NOT NULL,
    "visitor_hash" VARCHAR(64) NOT NULL,
    "member_id" UUID,
    "device" VARCHAR(16) NOT NULL,

    CONSTRAINT "track_events_pkey" PRIMARY KEY ("id")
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

-- AddForeignKey
ALTER TABLE "blog_posts" ADD CONSTRAINT "blog_posts_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "members"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentor_profiles" ADD CONSTRAINT "mentor_profiles_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentorship_requests" ADD CONSTRAINT "mentorship_requests_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentorship_requests" ADD CONSTRAINT "mentorship_requests_mentee_id_fkey" FOREIGN KEY ("mentee_id") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "members"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "members"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "members"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "points_entries" ADD CONSTRAINT "points_entries_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;
