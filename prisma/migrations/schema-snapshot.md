# Indexes created by `prisma db push`

| Collection | Unique index |
|---|---|
| User | `email` |
| Category | `name`, `slug` |
| Drink | `slug` |
| Option | `(type, name)` |
| Order | `orderNumber` |
| Review | `(userId, drinkId)` – one review per user per drink |
| Counter | `name` |

Relations are stored as ObjectId fields (`userId`, `drinkId`, `orderId`, `categoryId`) and, for the
User ↔ Drink favourites many-to-many relation, as ObjectId arrays on both sides
(`User.favoriteDrinkIds`, `Drink.favoritedByIds`).
