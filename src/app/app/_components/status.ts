import type { Choice } from "@/lib/review";
import type { Status } from "@/lib/types";

export const STATUS_LABEL: Record<Status, string> = {
  "HIGH CONFIDENCE": "High confidence",
  "NEEDS REVIEW": "Needs review",
  "MISSING IN 2B": "Missing in 2B",
  "MISSING IN BOOKS": "Missing in books",
};

export const STATUS_COLOR: Record<Status, string> = {
  "HIGH CONFIDENCE": "text-ok",
  "NEEDS REVIEW": "text-review",
  "MISSING IN 2B": "text-missing",
  "MISSING IN BOOKS": "text-missing",
};

export const CHOICE_LABEL: Record<Choice, string> = {
  Accept: "Accepted",
  Reject: "Rejected",
  "Keep pending": "Kept pending",
  "Follow up vendor": "Follow up with vendor",
};

export const CHOICE_COLOR: Record<Choice, string> = {
  Accept: "text-ok",
  Reject: "text-missing",
  "Keep pending": "text-review",
  "Follow up vendor": "text-review",
};
