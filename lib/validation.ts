import { z } from "zod";

// Every piece of input (forms, API bodies, query strings) is checked with one
// of these Zod schemas on the server before it reaches the database.

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export function isObjectId(value: string) {
  return objectId.safeParse(value).success;
}

// ---------- Auth ----------

export const registerSchema = z
  .object({
    name: z.string().trim().min(3, "Name must be at least 3 characters.").max(50, "Name is too long."),
    email: z.string().trim().toLowerCase().min(1, "Email is required.").email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(72, "Password is too long.")
      .regex(/[A-Za-z]/, "Password must contain a letter.")
      .regex(/\d/, "Password must contain a number."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "Email is required.").email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

// ---------- Drinks ----------

export const drinkSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug is required.")
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug may only use lowercase letters, numbers and dashes."),
  description: z.string().trim().min(10, "Description must be at least 10 characters.").max(300),
  price: z.coerce.number().int("Price must be a whole number.").min(50, "Price must be at least Rs 50.").max(5000),
  image: z
    .string()
    .trim()
    .regex(/^\/images\/[a-z0-9-]+\.(svg|png|jpg|jpeg|webp)$/, "Choose one of the images in /images."),
  calories: z.coerce.number().int().min(0).max(2000),
  caffeineMg: z.coerce.number().int().min(0).max(1000),
  categoryId: objectId,
  popular: z.boolean().default(false),
  available: z.boolean().default(true),
});

export const drinkUpdateSchema = drinkSchema.partial();

const SORTS = ["default", "price-low", "price-high", "rating", "name"] as const;

export const drinkQuerySchema = z.object({
  q: z.string().trim().max(50).optional(),
  category: z.string().trim().max(30).optional(),
  sort: z.enum(SORTS).default("default"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

// ---------- Orders ----------

export const PICKUP_TIMES = ["ASAP (15 min)", "In 30 minutes", "In 1 hour", "In 2 hours"] as const;
export const PAYMENT_METHODS = ["Cash on Pickup", "Card", "JazzCash"] as const;

export const orderItemSchema = z.object({
  drinkId: objectId,
  size: z.string().min(1),
  milk: z.string().min(1),
  extras: z.array(z.string()).max(10).default([]),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1.").max(20, "Max 20 of one drink."),
});

export const orderSchema = z.object({
  customerName: z.string().trim().min(3, "Name must be at least 3 characters.").max(50),
  phone: z.string().trim().regex(/^03\d{9}$/, "Enter a valid phone number like 03001234567."),
  pickupTime: z.enum(PICKUP_TIMES, { error: "Please choose a pickup time." }),
  paymentMethod: z.enum(PAYMENT_METHODS, { error: "Please choose a payment method." }),
  items: z.array(orderItemSchema).min(1, "Your order is empty.").max(30),
});

export const ORDER_STATUSES = ["PENDING", "PREPARING", "READY", "COMPLETED", "CANCELLED"] as const;

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES, { error: "Invalid status." }),
});

export const orderQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

// ---------- Reviews and users ----------

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Choose a rating from 1 to 5.").max(5, "Choose a rating from 1 to 5."),
  comment: z.string().trim().min(3, "Comment must be at least 3 characters.").max(500),
});

export const roleSchema = z.object({
  role: z.enum(["CUSTOMER", "BARISTA", "ADMIN"], { error: "Invalid role." }),
});

// Copies the submitted text fields back, so a form can refill itself after an error.
export function formValues(formData: FormData, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((key) => [key, formData.get(key)?.toString() ?? ""]));
}

// Turns Zod issues into { fieldName: "first message" } for showing under inputs.
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}
