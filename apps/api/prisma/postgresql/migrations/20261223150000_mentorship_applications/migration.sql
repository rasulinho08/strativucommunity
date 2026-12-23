-- Responses to the mentorship programme's Google Form, imported in the admin panel.
CREATE TABLE "mentorship_applications" (
    "id" UUID NOT NULL,
    "submitted_at" TIMESTAMP(3) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(60) NOT NULL DEFAULT '',
    "linkedin" VARCHAR(500) NOT NULL DEFAULT '',
    "answers" JSONB NOT NULL,
    "stage" VARCHAR(20) NOT NULL DEFAULT 'new',
    "note" VARCHAR(1000) NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mentorship_applications_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "mentorship_applications_email_submitted_at_key" ON "mentorship_applications"("email", "submitted_at");
CREATE INDEX "mentorship_applications_stage_submitted_at_idx" ON "mentorship_applications"("stage", "submitted_at");
