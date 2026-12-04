# Migrations (MongoDB)

The course stack is **Prisma + MongoDB**. Prisma Migrate (`prisma migrate dev`) only works with SQL databases;
for MongoDB Prisma uses **`prisma db push`** instead, which creates the collections and the unique indexes
straight from `prisma/schema.prisma` (MongoDB has no table schema to migrate).

So in this project:

| SQL projects | This project (MongoDB) |
|---|---|
| `npx prisma migrate dev` | `npx prisma db push` |
| `prisma/migrations/*/migration.sql` | `prisma/schema.prisma` is the single source of truth (see `schema-snapshot.md` for the indexes it creates) |

Run `npx prisma db push` after every change to the schema, then `npx prisma db seed`.
