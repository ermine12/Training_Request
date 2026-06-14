-- AlterTable
ALTER TABLE "training_requests" ADD COLUMN "proposed_end_time" VARCHAR(50);

-- AlterTable
ALTER TABLE "users" ADD COLUMN "profile_picture" TEXT;

-- CreateTable
CREATE TABLE "negotiation_milestones" (
    "milestone_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "request_id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "order" INTEGER NOT NULL,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "negotiation_milestones_pkey" PRIMARY KEY ("milestone_id")
);

-- CreateTable
CREATE TABLE "escalations" (
    "escalation_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "request_id" UUID NOT NULL,
    "initiated_by" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending_pm',
    "pm_comment" TEXT,
    "director_comment" TEXT,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "escalations_pkey" PRIMARY KEY ("escalation_id")
);

-- CreateIndex
CREATE INDEX "idx_negotiation_milestones_request_id" ON "negotiation_milestones"("request_id");

-- CreateIndex
CREATE INDEX "idx_escalations_request_id" ON "escalations"("request_id");

-- CreateIndex
CREATE INDEX "idx_escalations_status" ON "escalations"("status");

-- AddForeignKey
ALTER TABLE "negotiation_milestones" ADD CONSTRAINT "negotiation_milestones_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "training_requests"("req_id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "escalations" ADD CONSTRAINT "escalations_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "training_requests"("req_id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "escalations" ADD CONSTRAINT "escalations_initiated_by_fkey" FOREIGN KEY ("initiated_by") REFERENCES "users"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;
