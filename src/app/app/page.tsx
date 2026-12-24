import type { Metadata } from "next";
import { ReviewTool } from "./_components/review-tool";

export const metadata: Metadata = {
  title: "Review GSTR-2B | ITC Sign-off",
  description: "Compare GSTR-2B with the purchase register and sign off the month's ITC.",
};

export default function Page() {
  return <ReviewTool />;
}
