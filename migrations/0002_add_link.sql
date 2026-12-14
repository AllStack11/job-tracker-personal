-- Add a link to the job application / posting.
ALTER TABLE applications ADD COLUMN link TEXT NOT NULL DEFAULT '';
