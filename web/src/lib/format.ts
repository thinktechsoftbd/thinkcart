const taka = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2, minimumFractionDigits: 0 });

/** ৳1,890 or ৳1,890.50 */
export function money(value: number | null | undefined): string {
  return `৳${taka.format(Number(value ?? 0))}`;
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function dateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  on_hold: "On hold",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
  unpaid: "Unpaid",
  partially_paid: "Partially paid",
  paid: "Paid",
  refunded: "Refunded",
  partially_refunded: "Partially refunded",
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status.replace(/_/g, " ");
}

export function statusTone(status: string): string {
  switch (status) {
    case "delivered":
    case "paid":
      return "bg-brand-50 text-brand-700 ring-brand-200";
    case "cancelled":
    case "returned":
      return "bg-rose-50 text-rose-700 ring-rose-200";
    case "shipped":
    case "processing":
    case "confirmed":
      return "bg-sky-50 text-sky-700 ring-sky-200";
    default:
      return "bg-amber-50 text-amber-800 ring-amber-200";
  }
}

/** "Sundarban Honey" + "1kg" → "Sundarban Honey 1kg"; leaves "Mustard Oil 5 liter" + "5 liter" alone. */
export function withVariant(name: string, variantTitle: string | null | undefined): string {
  const title = variantTitle?.trim();
  if (!title || title.toLowerCase() === "default" || name.toLowerCase().includes(title.toLowerCase())) return name;
  return `${name} ${title}`;
}

/** Accepts 01XXXXXXXXX, 8801XXXXXXXXX or +8801XXXXXXXXX and returns 01XXXXXXXXX, or null. */
export function normalizeMobile(input: string): string | null {
  const digits = input.replace(/[^\d]/g, "");
  const local = digits.startsWith("880") ? digits.slice(2) : digits;
  return /^01[3-9]\d{8}$/.test(local) ? local : null;
}
