/** Uppercase, remove spaces and - / . _ and strip leading zeros. */
export function cleanInvoiceNo(value: string): string {
  return value
    .toUpperCase()
    .replace(/[\s/\-._]/g, "")
    .replace(/^0+(?=.)/, "");
}

export function cleanGstin(value: string): string {
  return value.replace(/\s/g, "").toUpperCase();
}

/**
 * Accepts DD-MM-YYYY, DD/MM/YYYY (day first) and YYYY-MM-DD.
 * Returns ISO yyyy-mm-dd, or null if unreadable or not a real calendar date.
 * Strings rather than Date objects, so time zones cannot shift the day.
 */
export function parseDate(value: string): string | null {
  const text = value.trim();
  let y: number, m: number, d: number;
  const dayFirst = /^(\d{1,2})([-/])(\d{1,2})\2(\d{4})$/.exec(text);
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (dayFirst) {
    [d, m, y] = [+dayFirst[1], +dayFirst[3], +dayFirst[4]];
  } else if (iso) {
    [y, m, d] = [+iso[1], +iso[2], +iso[3]];
  } else {
    return null;
  }
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null;
  const pad = (n: number, len: number) => String(n).padStart(len, "0");
  return `${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}`;
}

/** Strips ₹, commas and spaces. Returns null when it is not a number. */
export function parseAmount(value: string): number | null {
  const text = value.replace(/[₹,\s]/g, "");
  return /^-?(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : null;
}

/** Rounded to paise. A blank tax column means zero; unreadable text means null. */
export function sumTax(igst: string, cgst: string, sgst: string): number | null {
  let total = 0;
  for (const part of [igst, cgst, sgst]) {
    const amount = part.trim() === "" ? 0 : parseAmount(part);
    if (amount === null) return null;
    total += amount;
  }
  return Math.round(total * 100) / 100;
}
