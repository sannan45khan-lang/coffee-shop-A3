// Seed script: npx prisma db seed
// Clears the database, then creates categories, options, 20 drinks, test users
// for every role, sample orders and reviews. Safe to run again at any time.

import { PrismaClient, type OptionType, type OrderStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { extras, milks, seedCategories, seedDrinks, sizes } from "./seed-data";

const prisma = new PrismaClient();

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

async function main() {
  console.log("Clearing old data...");
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.review.deleteMany();
  await prisma.user.deleteMany();
  await prisma.drink.deleteMany();
  await prisma.category.deleteMany();
  await prisma.option.deleteMany();
  await prisma.counter.deleteMany();

  // ---------- Categories (5) ----------
  const categories = new Map<string, string>();
  for (const name of seedCategories) {
    const category = await prisma.category.create({ data: { name, slug: slugify(name) } });
    categories.set(name, category.id);
  }

  // ---------- Customiser options (14) ----------
  const optionRows: { type: OptionType; name: string; extraPrice: number; sortOrder: number }[] = [
    ...sizes.map((o, i) => ({ type: "SIZE" as const, ...o, sortOrder: i })),
    ...milks.map((o, i) => ({ type: "MILK" as const, ...o, sortOrder: i })),
    ...extras.map((o, i) => ({ type: "EXTRA" as const, ...o, sortOrder: i })),
  ];
  await prisma.option.createMany({ data: optionRows });

  // ---------- Drinks (20) ----------
  const drinks = new Map<string, { id: string; name: string; price: number }>();
  for (const { category, ...drink } of seedDrinks) {
    const created = await prisma.drink.create({
      data: { ...drink, ratingCount: 0, categoryId: categories.get(category)! },
    });
    drinks.set(drink.slug, { id: created.id, name: created.name, price: created.price });
  }

  // ---------- Users: one per role, plus a second customer ----------
  const hash = (password: string) => bcrypt.hash(password, 12);
  const admin = await prisma.user.create({
    data: { name: "Admin", email: "admin@test.com", password: await hash("Admin@123"), role: "ADMIN" },
  });
  const barista = await prisma.user.create({
    data: { name: "Bilal Barista", email: "barista@test.com", password: await hash("Barista@123"), role: "BARISTA" },
  });
  const ali = await prisma.user.create({
    data: {
      name: "Ali Khan",
      email: "user@test.com",
      password: await hash("User@123"),
      role: "CUSTOMER",
      favoriteDrinkIds: [drinks.get("cappuccino")!.id, drinks.get("kashmiri-chai")!.id],
    },
  });
  const sara = await prisma.user.create({
    data: {
      name: "Sara Ahmed",
      email: "user2@test.com",
      password: await hash("User@123"),
      role: "CUSTOMER",
      favoriteDrinkIds: [drinks.get("iced-latte")!.id],
    },
  });

  // ---------- Orders ----------
  const sizePrice = Object.fromEntries(sizes.map((s) => [s.name, s.extraPrice]));
  const milkPrice = Object.fromEntries(milks.map((m) => [m.name, m.extraPrice]));
  const extraPrice = Object.fromEntries(extras.map((e) => [e.name, e.extraPrice]));

  type Line = { slug: string; size: string; milk: string; extras: string[]; quantity: number };
  let orderNumber = 1000;

  async function makeOrder(userId: string, name: string, status: OrderStatus, lines: Line[], hoursAgo: number) {
    const items = lines.map((line) => {
      const drink = drinks.get(line.slug)!;
      const unitPrice =
        drink.price + sizePrice[line.size] + milkPrice[line.milk] + line.extras.reduce((s, e) => s + extraPrice[e], 0);
      return {
        drinkId: drink.id,
        drinkName: drink.name,
        size: line.size,
        milk: line.milk,
        extras: line.extras,
        unitPrice,
        quantity: line.quantity,
      };
    });
    const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const tax = Math.round(subtotal * 0.05);
    orderNumber += 1;
    await prisma.order.create({
      data: {
        orderNumber,
        userId,
        status,
        customerName: name,
        phone: "03001234567",
        pickupTime: "In 30 minutes",
        paymentMethod: "Cash on Pickup",
        subtotal,
        tax,
        total: subtotal + tax,
        createdAt: new Date(Date.now() - hoursAgo * 60 * 60 * 1000),
        items: { create: items },
      },
    });
  }

  await makeOrder(ali.id, "Ali Khan", "COMPLETED", [
    { slug: "cappuccino", size: "Medium", milk: "Whole Milk", extras: [], quantity: 2 },
    { slug: "hot-chocolate", size: "Small", milk: "Whole Milk", extras: ["Whipped Cream"], quantity: 1 },
  ], 72);
  await makeOrder(ali.id, "Ali Khan", "READY", [
    { slug: "kashmiri-chai", size: "Large", milk: "Whole Milk", extras: [], quantity: 1 },
  ], 2);
  await makeOrder(ali.id, "Ali Khan", "PENDING", [
    { slug: "caramel-macchiato", size: "Medium", milk: "Oat Milk", extras: ["Extra Shot"], quantity: 1 },
    { slug: "cold-brew", size: "Large", milk: "No Milk", extras: [], quantity: 1 },
  ], 0.2);
  await makeOrder(sara.id, "Sara Ahmed", "PREPARING", [
    { slug: "iced-latte", size: "Medium", milk: "Almond Milk", extras: ["Vanilla Syrup"], quantity: 2 },
  ], 0.5);
  await makeOrder(sara.id, "Sara Ahmed", "PENDING", [
    { slug: "matcha-latte", size: "Small", milk: "Soy Milk", extras: [], quantity: 1 },
    { slug: "mocha-frappe", size: "Large", milk: "Whole Milk", extras: ["Chocolate Drizzle"], quantity: 1 },
  ], 0.1);
  await makeOrder(sara.id, "Sara Ahmed", "CANCELLED", [
    { slug: "espresso", size: "Small", milk: "No Milk", extras: [], quantity: 3 },
  ], 48);

  await prisma.counter.create({ data: { name: "order", value: orderNumber } });

  // ---------- Reviews (and recalculated ratings) ----------
  const reviews = [
    { user: ali, slug: "cappuccino", rating: 5, comment: "Perfect foam every time. My daily order!" },
    { user: sara, slug: "cappuccino", rating: 4, comment: "Very good, a little strong for me." },
    { user: ali, slug: "kashmiri-chai", rating: 5, comment: "Tastes just like home." },
    { user: sara, slug: "iced-latte", rating: 5, comment: "So refreshing on a hot day." },
    { user: ali, slug: "hot-chocolate", rating: 4, comment: "Rich and sweet, kids loved it." },
    { user: sara, slug: "matcha-latte", rating: 4, comment: "Smooth matcha, not bitter at all." },
  ];
  for (const r of reviews) {
    await prisma.review.create({
      data: { rating: r.rating, comment: r.comment, userId: r.user.id, drinkId: drinks.get(r.slug)!.id },
    });
  }
  // Every other drink keeps a few "imported" ratings from the old menu; reviewed
  // drinks show the real average of their reviews.
  for (const slug of new Set(reviews.map((r) => r.slug))) {
    const id = drinks.get(slug)!.id;
    const stats = await prisma.review.aggregate({ where: { drinkId: id }, _avg: { rating: true }, _count: true });
    await prisma.drink.update({
      where: { id },
      data: { rating: Math.round((stats._avg.rating ?? 0) * 10) / 10, ratingCount: stats._count },
    });
  }

  console.log("Seeded:", {
    categories: categories.size,
    options: optionRows.length,
    drinks: drinks.size,
    users: [admin.email, barista.email, ali.email, sara.email],
    orders: orderNumber - 1000,
    reviews: reviews.length,
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
