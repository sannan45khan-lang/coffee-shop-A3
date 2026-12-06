# ☕ Brew Haven – Coffee Shop Ordering (Full-Stack)

**CS4032 Web Programming – Semester Project (Full-Stack Next.js Application)**

| | |
|---|---|
| **Group** | G10 |
| **Topic** | #12 – Coffee shop ordering (continued from Assignment 3) |
| **Members** | Sannan Khan – 24i-2084 (Group Leader)<br>Mannan Bin Adnan – 24i-2004<br>Abdul Rehman – 24i-2092 |

## Links

- **GitHub repository:** https://github.com/sannan45khan-lang/coffee-shop-A3
- **Video demo:** https://drive.google.com/file/d/1N9npRW4D-dWaJd9vduJFj30qmCpwYYZi/view?usp=sharing
- **Live site (Vercel bonus):** https://coffee-shop-a3.vercel.app

## About the App

Brew Haven is a coffee shop where customers browse 20 drinks, customise size, milk and extras with a live price,
and place pickup orders. Orders are saved in MongoDB and move through **Pending → Preparing → Ready → Collected**.
Baristas work through a live order queue; the admin manages the menu, all orders and user roles.

**Stack:** Next.js 16 (App Router, `proxy.ts`), React 19, TypeScript, Tailwind CSS 4, Prisma 6, MongoDB (Atlas),
Auth.js v5 (Credentials + GitHub/Google OAuth, JWT sessions), bcryptjs, Zod, Vercel AI SDK (Google Gemini or Anthropic Claude).

### Roles

| Role | Can do |
|---|---|
| **Customer** (`CUSTOMER`) | Browse and search the menu, keep a cart, place orders, see and cancel **own** pending orders, review drinks, save favourites, use the AI Barista Bot |
| **Barista** (`BARISTA`, bonus third role) | Everything a customer can, plus the `/barista` order queue: see every open order and move it to the next status or cancel it. Cannot edit the menu or users |
| **Admin** (`ADMIN`) | Everything, plus `/admin`: dashboard stats, add/edit/delete drinks, see and filter all orders, change user roles |

## Setup

Requires Node.js 20+ and a MongoDB database. Prisma needs a **replica set**: a free MongoDB Atlas cluster works.

```bash
npm install
cp .env.example .env          # then fill in DATABASE_URL and AUTH_SECRET (npx auth secret)
npx prisma db push            # creates the collections and indexes (MongoDB's version of "migrate dev")
npx prisma db seed            # admin, barista, 2 customers, 20 drinks, orders and reviews
npm run dev
```

Open http://localhost:3000. `npx prisma studio` opens the database (passwords are stored as bcrypt hashes).

> **Why `db push` and not `migrate dev`?** Prisma Migrate only supports SQL databases. With MongoDB the schema in
> `prisma/schema.prisma` is pushed directly; see [`prisma/migrations/README.md`](prisma/migrations/README.md).

### Environment variables (`.env.example`)

| Variable | Needed | What for |
|---|---|---|
| `DATABASE_URL` | yes | MongoDB connection string (Atlas) |
| `AUTH_SECRET` | yes | Signs the session cookie (`npx auth secret`) |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | optional | GitHub login (button hidden if empty) |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | optional | Google login (button hidden if empty) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | optional | AI Barista Bot with Google Gemini (free key from aistudio.google.com) |
| `ANTHROPIC_API_KEY` | optional | AI Barista Bot with Anthropic Claude (used if no Gemini key; chat hidden if both are empty) |
| `AI_MODEL` | optional | Model id, default `gemini-flash-lite-latest` or `claude-opus-5-5` |

## Test Logins

| Role | Email | Password |
|---|---|---|
| Admin | `admin@test.com` | `Admin@123` |
| Barista | `barista@test.com` | `Barista@123` |
| Customer | `user@test.com` | `User@123` |
| Customer 2 (for ownership tests) | `user2@test.com` | `User@123` |

## Pages

| Route | Access | What it shows |
|---|---|---|
| `/` | Public | Hero, features, popular drinks (from the database) |
| `/menu` | Public | All drinks with search, category filter and sort |
| `/menu/[slug]` | Public (review/favourite need login) | Drink details, customiser with live price, reviews, favourite button |
| `/order` | Public | Cart (saved in the browser), quantities, totals |
| `/about` | Public | Our story |
| `/login`, `/register` | Logged out only | Login (email + password or OAuth) and sign-up forms |
| `/checkout` | Logged in | Checkout form → saves the order |
| `/dashboard` | Logged in | My orders and favourite drinks |
| `/dashboard/orders/[id]` | Owner (or staff) | Order details, progress, cancel while pending |
| `/barista` | Barista, Admin | Live order queue with status buttons |
| `/admin` | Admin | Stats: revenue, orders by status, best sellers, latest orders |
| `/admin/drinks`, `/admin/drinks/new`, `/admin/drinks/[id]/edit` | Admin | Menu management |
| `/admin/orders` | Admin | All orders, filter by status, pagination, status buttons |
| `/admin/users` | Admin | All users, change roles |
| `/403` | – | Shown when a logged-in user lacks the role |

## API Endpoints

All errors use one JSON shape: `{ "error": "message" }` (400 responses also include `"fields": { "field": "message" }`).
Status codes: 200/201 success, 400 invalid input, 401 not logged in, 403 not allowed, 404 not found,
409 conflict (duplicate email/slug), 500 server error (generic message, no stack trace), 503 AI not configured.
A Postman collection is in [`docs/BrewHaven.postman_collection.json`](docs/BrewHaven.postman_collection.json).

| Method | Path | Auth | Role | Request body | Response |
|---|---|---|---|---|---|
| POST | `/api/register` | – | – | `{ name, email, password, confirmPassword }` | `201 { user }` |
| GET/POST | `/api/auth/*` | – | – | Auth.js (login, logout, session, OAuth callbacks) | – |
| GET | `/api/me` | ✔ | any | – | `{ user }` |
| GET | `/api/drinks?q=&category=&sort=&page=&limit=` | – | – | – | `{ drinks, pagination }` |
| POST | `/api/drinks` | ✔ | ADMIN | `{ name, slug, description, price, image, calories, caffeineMg, categoryId, popular?, available? }` | `201 { drink }` |
| GET | `/api/drinks/:id` (id or slug) | – | – | – | `{ drink }` |
| PATCH / PUT | `/api/drinks/:id` | ✔ | ADMIN | any drink fields | `{ drink }` |
| DELETE | `/api/drinks/:id` | ✔ | ADMIN | – | `{ message }` (409 if the drink is in past orders) |
| GET | `/api/drinks/:id/reviews` | – | – | – | `{ reviews }` |
| POST | `/api/drinks/:id/reviews` | ✔ | any | `{ rating, comment }` | `201 { review }` |
| GET | `/api/categories` | – | – | – | `{ categories }` |
| GET | `/api/orders?status=&page=&limit=` | ✔ | any (customers: own only) | – | `{ orders, pagination }` |
| POST | `/api/orders` | ✔ | any | `{ customerName, phone, pickupTime, paymentMethod, items: [{ drinkId, size, milk, extras, quantity }] }` | `201 { order }` |
| GET | `/api/orders/:id` | ✔ | owner, BARISTA, ADMIN | – | `{ order }` |
| PATCH | `/api/orders/:id` | ✔ | staff; owner may only cancel a pending order | `{ status }` | `{ order }` |
| DELETE | `/api/orders/:id` | ✔ | ADMIN | – | `{ message }` |
| GET | `/api/users` | ✔ | ADMIN | – | `{ users }` (no password hashes) |
| PATCH | `/api/users/:id` | ✔ | ADMIN | `{ role }` | `{ user }` |
| POST | `/api/chat` | ✔ | any | `{ messages }` (AI SDK UI messages) | streamed answer |

## How the Security Works

1. **`proxy.ts`** (first check) – reads the signed session cookie. Logged-out users opening `/dashboard`, `/checkout`,
   `/barista` or `/admin` are sent to `/login?callbackUrl=…` and come back after logging in. Logged-in users opening
   `/login` or `/register` go to their own dashboard. Non-admins on `/admin/*` (and customers on `/barista`) get the 403 page.
2. **Every page, Server Action and Route Handler checks again** with `requireUser` / `requireRole` / `requireApiUser`
   (`lib/session.ts`, `lib/api.ts`). The role is read **from the database** on every request, so a role change by the
   admin takes effect immediately.
3. **Ownership:** customers' order queries always include `where: { userId }`. Opening another user's order by changing
   the id in the URL shows *not found*; the API returns 403.
4. **Validation:** every form, JSON body and query string is checked with Zod (`lib/validation.ts`). Order prices are
   **recalculated on the server** from the database; the browser only sends drink ids and options.
5. **Passwords** are hashed with bcrypt (12 rounds). Responses use Prisma `select`, so hashes never leave the server.
6. **Errors:** `error.tsx` pages and a generic 500 message; real errors are only logged on the server.
7. **Secrets** live in `.env` (git-ignored). `.env.example` lists every variable with placeholders.

## Rubric Map

| Requirement | Where |
|---|---|
| Prisma schema, 8 models, `User.role` | `prisma/schema.prisma` |
| One-to-many | User → Orders, User → Reviews, Category → Drinks, Order → OrderItems, Drink → Reviews |
| Many-to-many | Order ↔ Drink (through `OrderItem`), User ↔ Drink favourites (implicit) |
| Seed (admin, user, 20+ records) | `prisma/seed.ts`, data in `prisma/seed-data.ts` |
| Shared Prisma Client | `lib/prisma.ts` |
| 8+ endpoints, full CRUD, dynamic routes, query params | `app/api/**` (table above) |
| Server Components reading the DB | `app/page.tsx`, `app/menu/**`, `app/dashboard/**`, `app/admin/**`, `app/barista/page.tsx` |
| Server Actions (`'use server'`) | `app/actions/*.ts` – register, login, logout, place order, change status, save/delete drink, review, favourite, change role |
| Form feedback with `useActionState` / `useFormStatus` | `components/LoginForm.tsx`, `RegisterForm.tsx`, `CheckoutForm.tsx`, `DrinkForm.tsx`, `ReviewForm.tsx`, `SubmitButton.tsx` |
| `loading.tsx` / `error.tsx` | `app/menu`, `app/dashboard`, `app/admin`, `app/barista`, plus `app/error.tsx`, `app/global-error.tsx` |
| Auth config | `auth.ts`, `auth.config.ts`, `app/api/auth/[...nextauth]/route.ts` |
| Proxy with matcher | `proxy.ts` |
| ERD | `docs/erd.png` (source `docs/erd.mmd`) |
| Bonus: OAuth, third role, AI (Vercel AI SDK), Vercel deploy | `auth.ts`, `app/barista`, `app/api/chat` + `components/ChatWidget.tsx` |

## Folder Structure

```
app/              Pages, layouts, loading/error files
  actions/        Server Actions ('use server')
  api/            Route Handlers (REST API)
components/       Reusable UI (Server and Client Components)
context/          CartContext (cart saved in localStorage)
lib/              prisma.ts, session/role guards, validation (Zod), business logic
prisma/           schema.prisma, seed.ts, seed-data.ts, migrations/ (MongoDB note)
docs/             erd.png, Postman collection
auth.ts           Auth.js setup (Credentials + OAuth)
proxy.ts          Route protection (Next.js 16 "middleware")
```

## Deploying to Vercel (bonus)

1. In MongoDB Atlas → *Network Access*, allow `0.0.0.0/0` (Vercel has no fixed IP).
2. Import the GitHub repo in Vercel and add the variables from `.env.example` (same `DATABASE_URL`, a new `AUTH_SECRET`).
3. For OAuth, add the production callback URLs: `https://<your-app>.vercel.app/api/auth/callback/github` (and `/google`).
4. Deploy. `npm run build` runs `prisma generate` automatically.

## Contribution Table

Work was divided equally: each member owns one full vertical slice (backend + pages) and can explain it end to end.

| Member | Share | Backend | Frontend / pages |
|---|---|---|---|
| **Sannan (24i-2084)** | 33.3% | Prisma schema, `lib/prisma.ts`, seed script, ERD; Auth.js config, `proxy.ts`, register/login/logout actions | Layout + role-aware Navbar, login/register pages, `/403`, error pages, README, Vercel deploy |
| **Mannan (24i-2004)** | 33.3% | Drinks API (`/api/drinks`, `[id]`, reviews, categories), drink Server Actions, Zod validation | Menu + drink detail from DB, reviews & favourites, admin drinks pages (`/admin/drinks`, new, edit), AI Barista Bot |
| **Abdul Rehman (24i-2092)** | 33.3% | Orders API (`/api/orders`, `[id]`), users API, order and role Server Actions, server-side pricing | Checkout with Server Action, customer dashboard + order detail, barista queue, admin dashboard/orders/users |

### Video demo: who presents what

All three members speak for about the same time (about 4 minutes each, 12 to 15 minutes in total).
Each member presents all of their parts in one go, in this order: **Sannan, then Abdul, then Mannan**.

| Video part (from the brief) | Sannan (24i-2084) | Mannan (24i-2004) | Abdul Rehman (24i-2092) |
|---|---|---|---|
| 1. Introduction, roles, who built what | ✔ | | |
| 2. Register, login, logout, wrong password, redirect | ✔ | | |
| 3. Main features as a user, then as an admin | | Menu, reviews, favourites, AI Barista Bot, admin drinks | Checkout, order tracking, barista queue, admin dashboard, orders, users |
| 4. Authorisation tests (/admin, changed ID, 401/403 in Postman) | | | ✔ |
| 5. Code walkthrough | Prisma schema, auth config, `proxy.ts` | Route Handler `/api/drinks`, Server Action `saveDrinkAction`, AI route | Server Action `placeOrderAction`, `createOrder`, ownership checks |
| 6. Database | Prisma Studio, hashed passwords | Live proof: Abdul's order from the live site appears in Prisma Studio and MongoDB Atlas | |
| Closing | | Thank you | Security summary, bonus features, AI tools |

## AI Tools Used

We used **Claude (Claude Code by Anthropic)** to help plan the backend, generate starting code for the API routes,
Server Actions, Prisma schema and auth setup, write test scripts, and check the work against the rubric.
Each member reviewed, tested and understands the code for their own part, and can explain every line.
The app's own AI feature (Barista Bot) uses Google Gemini through the Vercel AI SDK (Anthropic Claude also supported).
