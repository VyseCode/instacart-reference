# Cartly — Grocery Delivery Reference Clone

An independent reference implementation **inspired by Instacart**, built for learning. **Not affiliated with or endorsed by Instacart, Inc.** All brands, stores, products, people and data are fictional. No real logos, photos or assets are used — product imagery is CSS gradient placeholders and payments are simulated with test cards.

Cartly is a full grocery-delivery web app: browse stores, shop aisles, manage a per-store cart with substitution preferences, check out with delivery windows and tips, track orders, reorder, save lists and favorites, explore deals and recipes — plus a simulated shopper queue.

## Features

### Core shopping
- **Auth** — register/login/logout with bcryptjs password hashing and a `jose` JWT in an httpOnly cookie; customer and shopper roles; `GET /api/auth/me` returns `{user:null}` (200) when signed out.
- **Addresses** — full CRUD, default-address handling, delivery instructions (`/account/addresses`).
- **Stores browse** — home grid with category tabs (grocery / pharmacy / pet / convenience), delivery fee, minimum, hours (open/closed), ratings; store favorites.
- **Storefront** — store banner, sticky aisle navigation, products grouped by aisle, search-within-store (regex-escaped, min 2 chars).
- **Product cards** — effective/sale price, unit price, deal badges (% off), stock state, Add → quantity stepper, favorite heart.
- **Global search** — products + stores (`/search`), honest empty states.
- **Deals page** — every sale product across stores (`/deals`).

### Cart & checkout
- **Per-store cart** — one store at a time (cross-store adds return 409 with guidance), quantity clamped to stock, slide-over cart drawer + full cart page.
- **Checkout** — delivery address picker, simulated delivery-window slots (availability computed from store hours + current time), tip presets/custom, server-side fees in integer cents (delivery + service + tax + tip), store minimum enforcement, test-card payment (Visa •••• 4242 etc., clearly labeled simulated).
- **Orders** — history with pagination, detail with itemized totals, simulated status pipeline (shopping → delivering → delivered, advancing server-side over time and via the shopper queue), reorder, 1–5 star rating with comment.

### Lists, favorites & shopper
- **Favorites** — products and stores (`/favorites`).
- **Custom lists** — create/delete lists, add items, add-all-to-cart (`/lists`).
- **Shopper role** — `/shopper` queue of active orders; advance shopping → delivering → delivered (illegal transitions 409). Customers get 403.
- **Account settings** — name, phone, notification/priority preferences (`/account`).

### Creative enhancements
Beyond the core Instacart loop, Cartly adds five invented features:

1. **Substitution preferences per cart item** — every cart line carries `replace` / `refund` / `ask` (simulated): choose “Replace with similar”, “Refund this item”, or “Ask me” per product in the cart drawer, cart page and checkout summary; preferences persist onto the order.
2. **Smart reorder suggestions** — the home page ranks products by how often they appear in *your* order history (“Ordered 3× before”) and lets you re-add them in one tap; falls back to popular deals for new accounts.
3. **Recipe-to-cart** — seeded recipes (`/recipes`) list every ingredient with prices; one button adds all ingredients to the cart (single-store recipes so checkout stays simple).
4. **Budget tracker per order** — set a dollar budget on the cart; the drawer and cart page show a progress bar and remaining/over amount, and checkout warns if you exceed it.
5. **Priority delivery upsell (simulated)** — checkout offers priority delivery for a server-computed fee; priority orders are badged in order lists, tracking and the shopper queue.

## Scalability notes

- **Modular monolith**: thin route handlers → domain services (business logic + authorization) → Mongoose models. UI never touches the DB; routes never import models directly.
- **Indexes match queries**: compound `{userId, createdAt, _id}` for order feeds, `{storeId, aisle, name}` for storefronts, `{isDeal, createdAt}` for deals, unique `seedKey`/`slug`/`email`.
- **Lean + batched hydration**: `.lean()` with projections, `$in` batching with `Map` lookups, ≤5 queries per request on hot paths.
- **Pagination**: server-clamped `limit` (1–100) and `page`; cursor helpers (`encodeCursor`/`decodeCursor`) included for feed-style endpoints.
- **Stateless auth**: JWT in httpOnly cookie — any app instance can serve any request; no server-side session memory.
- **Money**: integer cents everywhere (`*Cents` fields); totals, tax, fees and tips are computed server-side only.
- **Search safety**: `escapeRegex` + trim/100-char cap + min-length before any `$regex`.
- **Ownership hiding**: resources you cannot see return **404**, not 403.
- **Event seam**: services `publish()` event-shaped payloads (`lib/events.ts`) — currently a logged no-op, ready to fan out to SSE/WebSocket later without touching routes.
- **Production changes**: swap the simulated payment/delivery adapters for real providers, add rate limiting, object storage for product images, and Atlas/sharding via `lib/db.ts` only.

## Setup

Prerequisites: Node 20+, a local MongoDB on `127.0.0.1:27017`.

```bash
npm install
cp .env.example .env.local   # then set a real JWT_SECRET (32+ chars)
npm run seed                 # idempotent — safe to run twice
npm run dev                  # http://localhost:4011
# or production:
npm run build && npm start   # http://localhost:4011
```

## Environment

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `PORT` | No (default 4011) | `4011` | Assigned port for this clone |
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/instacart_ref` | Mongo connection string (own `_ref` database) |
| `JWT_SECRET` | Yes (32+ chars) | `replace-with-at-least-32-random-characters` | Signs session JWTs |

`.env.example` is committed; the real `.env.local` is git-ignored and never committed.

## Demo accounts

Seeded counts: **5 users · 2 addresses · 7 stores · 57 products · 3 recipes · 3 past orders · 3 favorites · 1 list · 1 cart**.

| Email | Password | Role | Try first |
|---|---|---|---|
| `demo@cartly.test` | `Demo1234!` | customer | Browse FreshMart, add items, set a budget, check out with priority delivery |
| `shopper@cartly.test` | `Demo1234!` | shopper | Open the shopper queue and advance an active order |
| `maya@cartly.test` | `Demo1234!` | customer | Extra seeded account (no orders) |

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run seed   # record counts
npm run seed   # counts identical — idempotence proof
PORT=4011 npm run start &   # then, in another shell:
BASE_URL=http://localhost:4011 npm run smoke
```

## API

All responses use the envelope `{ ok: true, data, meta? }` / `{ ok: false, error: { code, message, details? } }`. Auth = httpOnly `cartly_session` cookie.

| Method | Path | Auth | Summary |
|---|---|---|---|
| GET | `/api/health` | — | DB ping |
| POST | `/api/auth/register` | — | Create account (201), sets cookie |
| POST | `/api/auth/login` | — | Log in, sets cookie |
| POST | `/api/auth/logout` | — | Clear cookie |
| GET | `/api/auth/me` | — | `{user}` or `{user:null}` (always 200) |
| GET/PATCH | `/api/me` | customer/shopper | Profile + preferences |
| GET/POST | `/api/addresses` | customer | List / create address |
| PATCH/DELETE | `/api/addresses/[id]` | owner | Update / delete (404 if not yours) |
| GET | `/api/stores?q&category&limit` | — | Store list |
| GET | `/api/stores/[slug]` | — | Store detail |
| GET | `/api/stores/[slug]/products?q&aisle&limit` | — | Storefront products |
| GET | `/api/products/[id]` | — | Product detail |
| GET | `/api/deals?limit` | — | All deal products |
| GET | `/api/search?q&limit` | — | Global product+store search |
| GET/POST/DELETE/PATCH | `/api/cart` | customer | Cart read/add/clear/set-budget |
| PATCH/DELETE | `/api/cart/items` | customer | Update qty/substitution, remove |
| PATCH | `/api/cart/budget` | customer | Set/clear order budget |
| GET | `/api/checkout/windows?storeId` | customer | Simulated delivery windows |
| GET/POST | `/api/orders` | customer | List orders / checkout (201) |
| GET | `/api/orders/[id]` | owner | Order detail + tracking (404 if not yours) |
| POST | `/api/orders/[id]/reorder` | owner | Copy order into cart |
| POST | `/api/orders/[id]/rate` | owner | Rate 1–5 (409 if already rated) |
| GET/POST/DELETE | `/api/favorites` | customer | Favorites CRUD |
| GET/POST | `/api/lists` | customer | Lists |
| GET/PATCH/DELETE/POST/PUT | `/api/lists/[id]` | owner | List detail, items, add-to-cart |
| GET | `/api/recipes` | — | Seeded recipes with ingredients |
| POST | `/api/recipes/[id]/add-to-cart` | customer | Add all ingredients |
| GET | `/api/reorder-suggestions` | customer | Smart reorder from history |
| GET | `/api/shopper/orders` | shopper | Active order queue (403 for customers) |
| PATCH | `/api/shopper/orders/[id]` | shopper | Advance status (409 if illegal) |

Error codes: `400` validation · `401` unauthenticated · `403` visible-but-forbidden · `404` not found/hidden · `409` conflict (duplicate, cross-store cart, illegal transition, already rated) · `410` gone · `503` DB unavailable.

## Simulation boundary

**Real**: authentication/authorization, addresses, catalog, cart math, checkout totals (integer cents, server-side), order state machine, lists/favorites, pagination, validation, idempotent seeding.

**Simulated** (labeled in the UI): payments (test cards only, last-4 stored, no charge), delivery windows and availability, shopper picking/delivery and order tracking progression, “ask me” substitutions, priority delivery, email/SMS preference toggles. Seams: `lib/events.ts#publish` for realtime, delivery-window logic in `lib/domain/order-service.ts#deliveryWindows`, payment fields on the order — each can be swapped for a real provider without touching routes or UI contracts.

## Known limitations

- Order status advances on a simulated timer (~45s per step) and via the shopper queue; there is no background worker.
- Carts are single-store (like Instacart); recipe/list add-to-cart skips items from other stores and reports the count.
- Product imagery is gradient placeholders — no photo uploads or image CDN.
- No realtime push: order tracking polls every 15s (the `publish()` seam is ready for SSE/WebSocket).
- Delivery-window availability is computed from store hours + current time, not a capacity model.
- Stock decrements at checkout are best-effort clamped updates (no reservation/expiry flow).
- Lists UI adds items by product ID (seeded demo list is pre-filled); a product-picker is a natural next step.
