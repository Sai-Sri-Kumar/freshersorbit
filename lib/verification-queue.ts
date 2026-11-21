export const VERIFICATION_QUEUE_CATEGORIES = [
  { value: "all", label: "All Jobs" },
  { value: "needs-verification", label: "Needs Verification" },
  { value: "needs-recheck", label: "Needs Recheck" },
  { value: "deadline-approaching", label: "Deadline Approaching" },
  { value: "expired", label: "Expired Jobs" },
] as const;

export type VerificationQueueCategory = typeof VERIFICATION_QUEUE_CATEGORIES[number]["value"];

export function isVerificationQueueCategory(value: string | undefined): value is VerificationQueueCategory {
  return VERIFICATION_QUEUE_CATEGORIES.some((category) => category.value === value);
}
