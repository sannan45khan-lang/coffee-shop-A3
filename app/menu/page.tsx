import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { drinkSelect } from "@/lib/drinks";
import { toDrink } from "@/lib/to-drink";
import PageHeader from "@/components/PageHeader";
import MenuBrowser from "@/components/MenuBrowser";

export const metadata: Metadata = {
  title: "Menu",
  description: "Browse all our coffees, teas, frappes and hot chocolates. Search, filter and sort.",
};

// Server Component: reads every available drink and the categories from MongoDB,
// then hands them to the MenuBrowser Client Component for instant search/filter/sort.
// ?q=latte&category=Tea in the URL pre-fills the filters.
export default async function MenuPage({ searchParams }: PageProps<"/menu">) {
  const { q, category } = await searchParams;

  const [rows, categories] = await Promise.all([
    prisma.drink.findMany({ where: { available: true }, orderBy: { createdAt: "asc" }, select: drinkSelect }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { name: true } }),
  ]);
  const categoryNames = categories.map((c) => c.name);

  return (
    <div>
      <PageHeader title="Our Menu" subtitle="Pick a drink and customise it exactly how you like it." />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <MenuBrowser
          drinks={rows.map(toDrink)}
          categories={categoryNames}
          initialSearch={typeof q === "string" ? q.slice(0, 50) : ""}
          initialCategory={typeof category === "string" && categoryNames.includes(category) ? category : "All"}
        />
      </div>
    </div>
  );
}
