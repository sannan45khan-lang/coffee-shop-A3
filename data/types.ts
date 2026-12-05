// TypeScript types shared by pages and components.
// The data itself now lives in MongoDB (see prisma/schema.prisma).

// A drink as the UI needs it (built from the database row).
export interface Drink {
  id: string; // database id
  slug: string; // used in the URL: /menu/cappuccino
  name: string;
  category: string;
  description: string;
  price: number; // base price in Rs for a Small cup
  image: string;
  calories: number;
  caffeineMg: number;
  rating: number; // out of 5
  ratingCount: number;
  popular: boolean;
  available: boolean;
}

// One choice in the customiser, e.g. "Large" (+Rs 200) or "Oat Milk" (+Rs 80).
export interface Option {
  name: string;
  extraPrice: number;
}

// One customised drink inside the cart.
export interface CartItem {
  id: string; // unique id for this cart line
  drinkId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  milk: string;
  extras: string[];
  unitPrice: number; // shown in the cart only; the server recalculates the real price
  quantity: number;
}

// Shape returned by Server Actions to show form feedback.
export interface ActionState {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>; // what the user typed, so the form can refill it
  orderId?: string;
  orderNumber?: number;
}
