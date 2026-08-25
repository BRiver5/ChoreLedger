export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function startOfWeek(date = new Date()): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day + 6) % 7; // неделя начинается с понедельника
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// Explicit "en-US" locale — never `undefined` — a past bug (see FairSplit
// entry in DESIGN_REGISTRY.md) had `toLocaleDateString(undefined, ...)` print
// dates in the device's system language instead of English, silently
// breaking the "all UI text is English" rule on any non-English phone.
export function formatShort(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
