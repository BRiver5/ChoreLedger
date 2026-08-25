import type { FavorTypeId } from "../lib/favorTypes";

// Warm "sepia ledger stamp" categorical palette for the 8 favor-type chips
// and the Stats donut breakdown — kept in the same warm family as the umber
// accent (not a rainbow palette), but with enough hue/lightness spread
// between entries to stay distinguishable on a donut with a legend.
export const FAVOR_TYPE_COLORS: Record<FavorTypeId, string> = {
  dishes: "#3E6E93",
  groceries: "#3E7A4F",
  dog_walk: "#916127",
  ride: "#5B4E8F",
  repair: "#B4463B",
  cooking: "#C08A2E",
  laundry: "#1B6E82",
  other: "#7A6A5B",
};
