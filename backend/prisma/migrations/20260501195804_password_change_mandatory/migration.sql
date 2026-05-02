-- CreateEnum
CREATE TYPE "approval_status" AS ENUM ('pending', 'approved', 'rejected', 'in_progress');

-- CreateEnum
CREATE TYPE "approval_step" AS ENUM ('director_approval', 'program_manager_assignment', 'staff_assignment', 'staff_client_agreement', 'program_manager_final_approval');

-- CreateEnum
CREATE TYPE "document_status" AS ENUM ('draft', 'pending_signature', 'signed', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('admin', 'client', 'director', 'program_manager', 'staff');

-- CreateTable
CREATE TABLE "agreement_documents" (
    "doc_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "request_id" UUID NOT NULL,
    "client_confirmed" BOOLEAN DEFAULT false,
    "client_confirmed_at" TIMESTAMP(6),
    "staff_confirmed" BOOLEAN DEFAULT false,
    "staff_confirmed_at" TIMESTAMP(6),
    "program_manager_approved" BOOLEAN DEFAULT false,
    "program_manager_approved_at" TIMESTAMP(6),
    "final_document_path" TEXT,
    "status" "document_status" DEFAULT 'draft',
    "reference_number" VARCHAR(100),
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agreement_documents_pkey" PRIMARY KEY ("doc_id")
);

-- CreateTable
CREATE TABLE "chat_history" (
    "chat_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "request_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "message_text" TEXT NOT NULL,
    "sent_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_history_pkey" PRIMARY KEY ("chat_id")
);

-- CreateTable
CREATE TABLE "message_attachments" (
    "attachment_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "chat_id" UUID NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "file_path" TEXT NOT NULL,
    "file_size" INTEGER,
    "mime_type" VARCHAR(100),
    "is_clean" BOOLEAN DEFAULT false,
    "uploaded_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "message_attachments_pkey" PRIMARY KEY ("attachment_id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "notif_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "request_id" UUID,
    "title" VARCHAR(255) NOT NULL,
    "message" TEXT NOT NULL,
    "is_read" BOOLEAN DEFAULT false,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("notif_id")
);

-- CreateTable
CREATE TABLE "request_approvals" (
    "approval_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "request_id" UUID NOT NULL,
    "step" "approval_step" NOT NULL,
    "status" "approval_status" NOT NULL DEFAULT 'pending',
    "assigned_to" UUID,
    "approved_by" UUID,
    "approved_at" TIMESTAMP(6),
    "comments" TEXT,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "request_approvals_pkey" PRIMARY KEY ("approval_id")
);

-- CreateTable
CREATE TABLE "training_requests" (
    "req_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "client_id" UUID NOT NULL,
    "staff_id" UUID,
    "director_id" UUID,
    "program_manager_id" UUID,
    "organization_name" VARCHAR(255) NOT NULL,
    "training_goal" TEXT NOT NULL,
    "training_field" VARCHAR(255) NOT NULL,
    "training_duration" VARCHAR(100) NOT NULL,
    "trainee_count" INTEGER NOT NULL,
    "proposed_training_date" DATE,
    "attachment_path" TEXT,
    "rejection_reason" TEXT,
    "decision_submitted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "training_requests_pkey" PRIMARY KEY ("req_id")
);

-- CreateTable
CREATE TABLE "user_role_history" (
    "history_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "old_role" "user_role",
    "new_role" "user_role" NOT NULL,
    "changed_by" UUID NOT NULL,
    "changed_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_role_history_pkey" PRIMARY KEY ("history_id")
);

-- CreateTable
CREATE TABLE "users" (
    "user_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "phone_number" VARCHAR(20) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "role" "user_role" NOT NULL DEFAULT 'client',
    "password_hash" TEXT NOT NULL,
    "requires_password_change" BOOLEAN DEFAULT false,
    "is_active" BOOLEAN DEFAULT true,
    "created_by" UUID,
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("user_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "agreement_documents_request_id_key" ON "agreement_documents"("request_id");

-- CreateIndex
CREATE UNIQUE INDEX "agreement_documents_reference_number_key" ON "agreement_documents"("reference_number");

-- CreateIndex
CREATE INDEX "idx_agreement_documents_reference_number" ON "agreement_documents"("reference_number");

-- CreateIndex
CREATE INDEX "idx_agreement_documents_request_id" ON "agreement_documents"("request_id");

-- CreateIndex
CREATE INDEX "idx_agreement_documents_status" ON "agreement_documents"("status");

-- CreateIndex
CREATE INDEX "idx_chat_history_request_id" ON "chat_history"("request_id");

-- CreateIndex
CREATE INDEX "idx_chat_history_sender_id" ON "chat_history"("sender_id");

-- CreateIndex
CREATE INDEX "idx_chat_history_sent_at" ON "chat_history"("sent_at");

-- CreateIndex
CREATE INDEX "idx_message_attachments_chat_id" ON "message_attachments"("chat_id");

-- CreateIndex
CREATE INDEX "idx_notifications_created_at" ON "notifications"("created_at");

-- CreateIndex
CREATE INDEX "idx_notifications_request_id" ON "notifications"("request_id");

-- CreateIndex
CREATE INDEX "idx_notifications_user_id" ON "notifications"("user_id");

-- CreateIndex
CREATE INDEX "idx_notifications_user_id_is_read" ON "notifications"("user_id", "is_read");

-- CreateIndex
CREATE INDEX "idx_request_approvals_assigned_to" ON "request_approvals"("assigned_to");

-- CreateIndex
CREATE INDEX "idx_request_approvals_request_id" ON "request_approvals"("request_id");

-- CreateIndex
CREATE INDEX "idx_request_approvals_status" ON "request_approvals"("status");

-- CreateIndex
CREATE INDEX "idx_request_approvals_step" ON "request_approvals"("step");

-- CreateIndex
CREATE INDEX "idx_request_approvals_step_status" ON "request_approvals"("request_id", "step", "status");

-- CreateIndex
CREATE UNIQUE INDEX "request_approvals_request_id_step_key" ON "request_approvals"("request_id", "step");

-- CreateIndex
CREATE INDEX "idx_training_requests_client_id" ON "training_requests"("client_id");

-- CreateIndex
CREATE INDEX "idx_training_requests_director_id" ON "training_requests"("director_id");

-- CreateIndex
CREATE INDEX "idx_training_requests_program_manager_id" ON "training_requests"("program_manager_id");

-- CreateIndex
CREATE INDEX "idx_training_requests_staff_id" ON "training_requests"("staff_id");

-- CreateIndex
CREATE INDEX "idx_user_role_history_changed_at" ON "user_role_history"("changed_at");

-- CreateIndex
CREATE INDEX "idx_user_role_history_changed_by" ON "user_role_history"("changed_by");

-- CreateIndex
CREATE INDEX "idx_user_role_history_user_id" ON "user_role_history"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "idx_users_created_by" ON "users"("created_by");

-- CreateIndex
CREATE INDEX "idx_users_email" ON "users"("email");

-- CreateIndex
CREATE INDEX "idx_users_is_active" ON "users"("is_active");

-- CreateIndex
CREATE INDEX "idx_users_role" ON "users"("role");

-- AddForeignKey
ALTER TABLE "agreement_documents" ADD CONSTRAINT "agreement_documents_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "training_requests"("req_id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "chat_history" ADD CONSTRAINT "chat_history_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "training_requests"("req_id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "chat_history" ADD CONSTRAINT "chat_history_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_chat_id_fkey" FOREIGN KEY ("chat_id") REFERENCES "chat_history"("chat_id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "training_requests"("req_id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "request_approvals" ADD CONSTRAINT "request_approvals_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "request_approvals" ADD CONSTRAINT "request_approvals_assigned_to_fkey" FOREIGN KEY ("assigned_to") REFERENCES "users"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "request_approvals" ADD CONSTRAINT "request_approvals_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "training_requests"("req_id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "training_requests" ADD CONSTRAINT "training_requests_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "users"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "training_requests" ADD CONSTRAINT "training_requests_director_id_fkey" FOREIGN KEY ("director_id") REFERENCES "users"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "training_requests" ADD CONSTRAINT "training_requests_program_manager_id_fkey" FOREIGN KEY ("program_manager_id") REFERENCES "users"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "training_requests" ADD CONSTRAINT "training_requests_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "users"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_role_history" ADD CONSTRAINT "user_role_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_role_history" ADD CONSTRAINT "user_role_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;
