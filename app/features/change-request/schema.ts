import { type ObjectSchema, object, string } from "yup";
import type { RejectChangeRequestFormData } from "~/features/change-request/form";

export function rejectChangeRequestSchema(isFromGsx: boolean): ObjectSchema<RejectChangeRequestFormData> {
  return object({
    rejectionReason: string()
      .trim()
      .required("Rejection reason is required")
      .min(
        3,
        isFromGsx
          ? "Note why, for the record (at least 3 characters)"
          : "Tell the crew member why (at least 3 characters)",
      ),
  });
}
