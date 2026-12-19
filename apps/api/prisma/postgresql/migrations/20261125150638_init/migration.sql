-- CreateEnum
CREATE TYPE "MemberSegment" AS ENUM ('student', 'developer', 'cybersecurity', 'product_builder', 'founder', 'mentor', 'expert');

-- CreateEnum
CREATE TYPE "Language" AS ENUM ('az', 'en');

-- CreateEnum
CREATE TYPE "JourneyStage" AS ENUM ('follower', 'member', 'active', 'contributor', 'project_team');

-- CreateTable
CREATE TABLE "members" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "segment" "MemberSegment" NOT NULL,
    "interests" TEXT[],
    "language" "Language" NOT NULL,
    "consent_at" TIMESTAMP(3) NOT NULL,
    "journey_stage" "JourneyStage" NOT NULL DEFAULT 'member',
    "utm_source" VARCHAR(200),
    "utm_medium" VARCHAR(200),
    "utm_campaign" VARCHAR(200),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "members_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "members_email_key" ON "members"("email");

-- CreateIndex
CREATE INDEX "members_segment_idx" ON "members"("segment");

-- CreateIndex
CREATE INDEX "members_created_at_idx" ON "members"("created_at");
