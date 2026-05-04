/*
  Warnings:

  - Added the required column `ceo_name` to the `training_requests` table without a default value. This is not possible if the table is not empty.
  - Added the required column `expected_information` to the `training_requests` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "training_requests" ADD COLUMN     "ceo_name" VARCHAR(100) NOT NULL,
ADD COLUMN     "expected_information" TEXT NOT NULL;
