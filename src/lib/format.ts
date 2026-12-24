/** Indian format: ₹1,00,000. Paise are shown only when there are any. */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** For headline totals, where paise only add noise. */
export const wholeRupees = (amount: number): string => formatINR(Math.round(amount));

/** ISO yyyy-mm-dd to DD-MM-YYYY. */
export function formatDate(iso: string): string {
  return iso.split("-").reverse().join("-");
}

/** ISO timestamp to local time, such as "25 Dec 2026, 1:30 am". */
export function formatTimestamp(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}
