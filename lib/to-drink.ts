import type { Drink } from "@/data/types";
import type { DrinkWithCategory } from "./drinks";

// Turns a database row into the plain Drink object the components use.
export function toDrink(row: DrinkWithCategory): Drink {
  const { category, ...rest } = row;
  return { ...rest, category: category.name };
}
