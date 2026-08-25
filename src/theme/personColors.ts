// Categorical palette for household member avatars — 8 fixed hex colors,
// assigned by a stable index stored on the person record (not re-hashed on
// every render), so a given person's avatar color never shifts as the
// household grows or shrinks.
export const PERSON_COLORS: string[] = [
  "#3E6E93", // steel blue
  "#916127", // burnt bronze
  "#5B4E8F", // muted indigo
  "#3E7A4F", // forest green
  "#B4463B", // brick red
  "#7D6812", // bronze-honey
  "#804275", // rosewood-plum
  "#1B6E82", // deep teal
];

export function colorForPersonIndex(index: number): string {
  return PERSON_COLORS[index % PERSON_COLORS.length];
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
