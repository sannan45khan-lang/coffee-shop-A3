import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { drinkSelect, getOptions } from "@/lib/drinks";
import { toDrink } from "@/lib/to-drink";
import { getCurrentUser } from "@/lib/session";
import { toggleFavoriteAction } from "@/app/actions/drinks";
import DrinkCustomizer from "@/components/DrinkCustomizer";
import ReviewForm from "@/components/ReviewForm";
import SubmitButton from "@/components/SubmitButton";

// The URL segment is the drink's slug, e.g. /menu/cappuccino
function findDrink(slug: string) {
  return prisma.drink.findUnique({ where: { slug }, select: drinkSelect });
}

// Each drink page gets its own title and description.
export async function generateMetadata({ params }: PageProps<"/menu/[id]">): Promise<Metadata> {
  const { id } = await params;
  const drink = await findDrink(id);
  if (!drink) return { title: "Drink not found" };
  return { title: drink.name, description: drink.description };
}

// Dynamic route, Server Component: reads the drink, options and reviews from the database.
// Only the DrinkCustomizer and ReviewForm inside are Client Components.
export default async function DrinkDetailPage({ params }: PageProps<"/menu/[id]">) {
  const { id } = await params;
  const row = await findDrink(id);

  if (!row || !row.available) {
    notFound(); // shows app/not-found.tsx
  }

  const drink = toDrink(row);
  const user = await getCurrentUser();

  const [options, reviews, me] = await Promise.all([
    getOptions(),
    prisma.review.findMany({
      where: { drinkId: drink.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, rating: true, comment: true, createdAt: true, userId: true, user: { select: { name: true } } },
    }),
    user ? prisma.user.findUnique({ where: { id: user.id }, select: { favoriteDrinkIds: true } }) : null,
  ]);

  const isFavorite = me?.favoriteDrinkIds.includes(drink.id) ?? false;
  const myReview = reviews.find((r) => r.userId === user?.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/menu" className="text-sm font-medium text-amber-800 hover:underline">
        ← Back to menu
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-2">
        <div>
          <Image src={drink.image} alt={drink.name} width={600} height={450} priority className="w-full rounded-2xl shadow-md" />

          <p className="mt-6 text-sm font-medium uppercase tracking-wide text-amber-700">{drink.category}</p>
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-3xl font-bold text-amber-950 md:text-4xl">{drink.name}</h1>
            <form action={toggleFavoriteAction}>
              <input type="hidden" name="drinkId" value={drink.id} />
              <input type="hidden" name="path" value={`/menu/${drink.slug}`} />
              <SubmitButton small variant="secondary" pendingText="...">
                {isFavorite ? "♥ Favourite" : "♡ Add to favourites"}
              </SubmitButton>
            </form>
          </div>
          <p className="mt-3 text-stone-600">{drink.description}</p>

          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-amber-100 p-3">
              <p className="text-xs text-stone-500">From</p>
              <p className="font-bold text-amber-900">Rs {drink.price}</p>
            </div>
            <div className="rounded-lg bg-amber-100 p-3">
              <p className="text-xs text-stone-500">Calories</p>
              <p className="font-bold text-amber-900">{drink.calories} kcal</p>
            </div>
            <div className="rounded-lg bg-amber-100 p-3">
              <p className="text-xs text-stone-500">Caffeine</p>
              <p className="font-bold text-amber-900">{drink.caffeineMg} mg</p>
            </div>
          </div>
          <p className="mt-3 text-sm text-stone-500">
            ⭐ {drink.rating} / 5 customer rating{drink.ratingCount > 0 && ` (${drink.ratingCount} reviews)`}
          </p>
        </div>

        <DrinkCustomizer drink={drink} sizes={options.sizes} milks={options.milks} extras={options.extras} />
      </div>

      {/* Reviews */}
      <section className="mt-12 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="mb-4 text-2xl font-bold text-amber-950">Reviews</h2>
          {reviews.length === 0 ? (
            <p className="text-stone-500">No reviews yet. Be the first!</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {reviews.map((review) => (
                <li key={review.id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-amber-100">
                  <p className="text-sm">
                    {"⭐".repeat(review.rating)} <span className="font-semibold text-stone-800">{review.user.name}</span>{" "}
                    <span className="text-stone-400">· {review.createdAt.toLocaleDateString("en-GB")}</span>
                  </p>
                  <p className="mt-1 text-stone-700">{review.comment}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          {user ? (
            <ReviewForm drinkId={drink.id} existing={myReview && { rating: myReview.rating, comment: myReview.comment }} />
          ) : (
            <p className="rounded-xl bg-white p-5 text-stone-600 shadow-sm ring-1 ring-amber-100">
              <Link href={`/login?callbackUrl=/menu/${drink.slug}`} className="font-semibold text-amber-800 hover:underline">
                Log in
              </Link>{" "}
              to write a review.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
