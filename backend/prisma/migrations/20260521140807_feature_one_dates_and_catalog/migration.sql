-- AlterTable
ALTER TABLE "training_requests" ADD COLUMN     "predefined_program_id" UUID,
ADD COLUMN     "proposed_end_date" DATE;

-- CreateTable
CREATE TABLE "predefined_programs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" VARCHAR(255) NOT NULL,
    "field" VARCHAR(255) NOT NULL,
    "goal" TEXT NOT NULL,
    "standard_duration" VARCHAR(100) NOT NULL,
    "syllabus_summary" TEXT,
    "is_active" BOOLEAN DEFAULT true,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "predefined_programs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "predefined_programs_title_key" ON "predefined_programs"("title");

-- CreateIndex
CREATE INDEX "idx_predefined_programs_is_active" ON "predefined_programs"("is_active");

-- CreateIndex
CREATE INDEX "idx_training_requests_predefined_program_id" ON "training_requests"("predefined_program_id");

-- AddForeignKey
ALTER TABLE "training_requests" ADD CONSTRAINT "training_requests_predefined_program_id_fkey" FOREIGN KEY ("predefined_program_id") REFERENCES "predefined_programs"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
