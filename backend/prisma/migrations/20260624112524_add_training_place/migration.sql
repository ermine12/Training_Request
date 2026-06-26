/*
  Migration: add_training_place
  - Adds the required column `training_place` to `training_requests`.
    Existing rows (test/seed data) are backfilled with 'Not specified' before
    the NOT NULL constraint is enforced.
  - Makes `organization_name` nullable to support private-individual applicants.
*/

-- Step 1: Add the column as nullable first so existing rows don't violate the constraint
ALTER TABLE "training_requests" ADD COLUMN "training_place" VARCHAR(255);

-- Step 2: Backfill existing rows with a sensible default
UPDATE "training_requests" SET "training_place" = 'Not specified' WHERE "training_place" IS NULL;

-- Step 3: Now enforce NOT NULL
ALTER TABLE "training_requests" ALTER COLUMN "training_place" SET NOT NULL;

-- Step 4: Make organization_name optional (private individuals may not have an org)
ALTER TABLE "training_requests" ALTER COLUMN "organization_name" DROP NOT NULL;
