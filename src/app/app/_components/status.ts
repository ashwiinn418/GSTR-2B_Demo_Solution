import type { Choice } from "@/lib/review";
import type { Status } from "@/lib/types";

export const STATUS_LABEL: Record<Status, string> = {
  "HIGH CONFIDENCE": "High confidence",
  "NEEDS REVIEW": "Needs review",
  "MISSING IN 2B": "Missing in 2B",
  "MISSING IN BOOKS": "Missing in books",
};

export const STATUS_COLOR: Record<Status, string> = {
  "HIGH CONFIDENCE": "bg-ok-bg text-ok",
  "NEEDS REVIEW": "bg-review-bg text-review",
  "MISSING IN 2B": "bg-missing-bg text-missing",
  "MISSING IN BOOKS": "bg-missing-bg text-missing",
};

export const CHOICE_LABEL: Record<Choice, string> = {
  Accept: "Accepted",
  Reject: "Rejected",
  "Keep pending": "Kept pending",
  "Follow up vendor": "Follow up with vendor",
};

export const CHOICE_EFFECT: Record<Choice, string> = {
  Accept: "counts as ready to claim, if it is in 2B",
  Reject: "will not be claimed",
  "Keep pending": "stays at risk for now",
  "Follow up vendor": "stays at risk. You contact the vendor; nothing is sent",
};

export const CHOICE_COLOR: Record<Choice, string> = {
  Accept: "bg-ok-bg text-ok",
  Reject: "bg-missing-bg text-missing",
  "Keep pending": "bg-review-bg text-review",
  "Follow up vendor": "bg-review-bg text-review",
};
