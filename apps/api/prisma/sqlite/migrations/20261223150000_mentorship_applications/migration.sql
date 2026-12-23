-- Responses to the mentorship programme's Google Form, imported in the admin panel.
CREATE TABLE "mentorship_applications" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "submitted_at" DATETIME NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL DEFAULT '',
    "linkedin" TEXT NOT NULL DEFAULT '',
    "answers" JSONB NOT NULL,
    "stage" TEXT NOT NULL DEFAULT 'new',
    "note" TEXT NOT NULL DEFAULT '',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);
CREATE UNIQUE INDEX "mentorship_applications_email_submitted_at_key" ON "mentorship_applications"("email", "submitted_at");
CREATE INDEX "mentorship_applications_stage_submitted_at_idx" ON "mentorship_applications"("stage", "submitted_at");
