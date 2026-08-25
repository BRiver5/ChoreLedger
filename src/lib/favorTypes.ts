// Fixed preset catalog of favor types — chips, not free text. Matches how
// other small fixed catalogs in this portfolio are handled (e.g. loan
// categories in LoanLab): a plain constant list, not a database table,
// because it never needs to be user-editable.
export type FavorTypeId =
  | "dishes"
  | "groceries"
  | "dog_walk"
  | "ride"
  | "repair"
  | "cooking"
  | "laundry"
  | "other";

export type FavorTypeDef = {
  id: FavorTypeId;
  label: string;
};

export const FAVOR_TYPES: FavorTypeDef[] = [
  { id: "dishes", label: "Dishes" },
  { id: "groceries", label: "Grocery Run" },
  { id: "dog_walk", label: "Dog Walk" },
  { id: "ride", label: "Ride" },
  { id: "repair", label: "Repair" },
  { id: "cooking", label: "Cooking" },
  { id: "laundry", label: "Laundry" },
  { id: "other", label: "Other" },
];

export function favorTypeLabel(id: string): string {
  return FAVOR_TYPES.find((t) => t.id === id)?.label ?? "Other";
}
