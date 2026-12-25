const CC: Record<string, string> = { Nigeria: "234", Ghana: "233", Kenya: "254", "South Africa": "27", "United Kingdom": "44", "United States": "1" };

/** Digits only, with country code, ready for WhatsApp. Returns null when it can't be made into a plausible number. */
export function normalizePhone(raw: string, country = "Nigeria"): string | null {
  let d = raw.replace(/[^\d+]/g, "");
  if (!d) return null;
  if (d.startsWith("+")) d = d.slice(1);
  else if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = (CC[country] ?? "234") + d.slice(1);
  else if (d.length <= 10) d = (CC[country] ?? "234") + d; // local number without the leading zero
  return /^[1-9]\d{9,14}$/.test(d) ? d : null;
}

export const phoneKey = (n: string) => n.replace(/\D/g, "").slice(-9);
