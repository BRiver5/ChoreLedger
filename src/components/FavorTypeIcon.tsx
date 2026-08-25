import { ChefHat, Dog, Car, Wrench, ShoppingCart, Shirt, Utensils, MoreHorizontal, type LucideIcon } from "lucide-react-native";
import type { FavorTypeId } from "../lib/favorTypes";

const ICONS: Record<FavorTypeId, LucideIcon> = {
  dishes: Utensils,
  groceries: ShoppingCart,
  dog_walk: Dog,
  ride: Car,
  repair: Wrench,
  cooking: ChefHat,
  laundry: Shirt,
  other: MoreHorizontal,
};

export function FavorTypeIcon({ type, size = 16, color }: { type: FavorTypeId; size?: number; color: string }) {
  const Icon = ICONS[type] ?? MoreHorizontal;
  return <Icon size={size} color={color} />;
}
