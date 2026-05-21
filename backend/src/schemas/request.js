const { z } = require('zod');

// Helper to ensure a proposed date is at least 7 days in the future
const futureDateRefinement = (date) => {
  if (!date) return true; // optional field – skip when not provided
  const now = new Date();
  const minDate = new Date(now);
  minDate.setDate(minDate.getDate() + 7);
  return date >= minDate;
};

// ---------------------------------------------------------------------
// Schema for a new training request (client side submission)
// ---------------------------------------------------------------------
const createRequestSchema = z.object({
  organization_name: z.string().min(1, "Organization name is required"),
  training_goal: z.string().min(1, "Training goal is required"),
  training_field: z.string().min(1, "Training field is required"),
  training_duration: z.string().min(1, "Training duration is required"),
  trainee_count: z.number().int().positive("Trainee count must be positive"),
  expected_information: z.string().min(1, "Specific topics/information is required"),
  ceo_name: z.string().min(1, "CEO name is required"),
  // Accept a string date, turn it into a Date object, then enforce the future‑date rule
  proposed_training_date: z.string().optional()
    .transform((str) => (str ? new Date(str) : null))
    .refine(futureDateRefinement, { message: "Proposed training date must be at least 7 days in the future" }),
  proposed_end_date: z.string().optional()
    .transform((str) => (str ? new Date(str) : null))
    .refine(futureDateRefinement, { message: "Proposed end date must be at least 7 days in the future" }),
  predefined_program_id: z.string().uuid().optional(),
  attachment_path: z.string().optional()
}).refine((data) => {
  if (data.proposed_training_date && data.proposed_end_date) {
    return data.proposed_end_date >= data.proposed_training_date;
  }
  return true;
}, {
  message: "End date must be after start date",
  path: ["proposed_end_date"]
});

// ---------------------------------------------------------------------
// Schema for Director review (approve / reject)
// ---------------------------------------------------------------------
const directorReviewSchema = z.object({
  action: z.enum(['approve', 'reject']),
  rejection_reason: z.string().min(1).optional(),
  // UUID of the chosen Program Manager (required on approval)
  program_manager_id: z.string().uuid().optional()
}).refine((data) => {
  // When rejecting we need a reason; when approving we need a PM ID
  if (data.action === 'reject') return !!data.rejection_reason;
  if (data.action === 'approve') return !!data.program_manager_id;
  return true;
}, {
  message: "Missing required field for the selected action",
  path: []
});

module.exports = {
  createRequestSchema,
  directorReviewSchema
};
