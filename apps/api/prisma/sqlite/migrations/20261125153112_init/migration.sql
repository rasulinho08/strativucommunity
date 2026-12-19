-- CreateTable
CREATE TABLE "members" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "segment" TEXT NOT NULL,
    "interests" JSONB NOT NULL,
    "language" TEXT NOT NULL,
    "consent_at" DATETIME NOT NULL,
    "journey_stage" TEXT NOT NULL DEFAULT 'member',
    "utm_source" TEXT,
    "utm_medium" TEXT,
    "utm_campaign" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "members_email_key" ON "members"("email");

-- CreateIndex
CREATE INDEX "members_segment_idx" ON "members"("segment");

-- CreateIndex
CREATE INDEX "members_created_at_idx" ON "members"("created_at");
