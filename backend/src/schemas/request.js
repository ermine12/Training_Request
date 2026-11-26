const { z } = require('zod');

// Helper to ensure a proposed date is at least 7 days in the future
const futureDateRefinement = (date) => {
  if (!date) return true; // optional field – skip when not provided
  const now = new Date();
  const minDate = new Date(now);
  minDate.setUTCHours(0, 0, 0, 0);
  minDate.setUTCDate(minDate.getUTCDate() + 7);
  return date >= minDate;
};

// ---------------------------------------------------------------------
// Schema for a new training request (client side submission)
// ---------------------------------------------------------------------
const createRequestSchema = z.object({
  // organization_name: z.string().min(1, "Organization name is required"), // [OLD - now optional for private individuals]
  organization_name: z.string().optional(),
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
  proposed_end_time: z.string().optional(),
  predefined_program_id: z.string().uuid().optional(),
  // Training place: SSIG office, Addis Ababa, Adama, or a custom location
  // training_place: z.string().optional(), // [OLD - now required]
  training_place: z.string().min(1, "Training place is required"),
  // Tea break responsibility: who provides the tea break
  tea_break: z.enum(['SSIG', 'Them'], { errorMap: () => ({ message: "Tea break must be either 'SSIG' or 'Them'" }) }).optional(),
}).refine((data) => {
  if (data.proposed_training_date && data.proposed_end_date) {
    if (data.proposed_end_date < data.proposed_training_date) return false;
  }
  return true;
}, {
  message: "End date must be after start date",
  path: ["proposed_end_date"]
});
module.exports = {
  createRequestSchema
};
