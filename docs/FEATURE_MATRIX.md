# Cartly — Feature Matrix

Brand: **Cartly** (fictional). Inspired by Instacart web. All stores, products, people fictional. No real logos/assets.

| # | Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier |
|---|---|---|---|---|---|---|---|
| 1 | Register customer | Guest | Form → validate → hash → cookie | POST /api/auth/register | /register | dup email 409, weak pw 400 | 0 |
| 2 | Login / logout | Customer/Shopper | Credentials → JWT httpOnly | POST /api/auth/login, /logout | /login, header menu | wrong pw 401, tampered 401 | 0 |
| 3 | Session boot | Any | GET /me returns {user:null} 200 when anon | GET /api/auth/me | Header, guards | never 401 on /me | 0 |
| 4 | Addresses CRUD | Customer | Add/edit/delete/default address | GET/POST/PATCH/DELETE /api/addresses | /account/addresses | ownership 404, first=default | 0 |
| 5 | Browse stores | Customer | Grid by category, fee/min/hours | GET /api/stores?q&category | / (home) | empty search [] | 0 |
| 6 | Store detail | Customer | Banner, info, aisles | GET /api/stores/[slug] | /store/[slug] | unknown slug 404 | 0 |
| 7 | Storefront aisles | Customer | Aisle nav filters products | GET /api/stores/[slug]/products?aisle | Storefront sidebar | unknown aisle [] | 0 |
| 8 | Search within store | Customer | escapeRegex q, min2 | GET .../products?q | Storefront search | q=".*" safe | 0 |
| 9 | Product card | Customer | Price, unit price, deal badge, stock | Product DTO | Cards everywhere | out-of-stock disabled | 0 |
| 10 | Product detail modal | Customer | Detail, qty, substitution pref | GET /api/products/[id] | Modal | 404 hidden | 1 |
| 11 | Cart per store | Customer | Add/update/remove, qty clamp stock | GET/POST/PATCH/DELETE /api/cart | Cart drawer + /cart | cross-store blocked 409 | 0 |
| 12 | Substitution pref per item ★ | Customer | replace/refund/ask per cart line | PATCH /api/cart/items | Cart drawer select | invalid enum 400 | 1 |
| 13 | Delivery windows | Customer | Simulated slots availability | GET /api/checkout/windows?storeId | Checkout | sold-out slots disabled | 0 |
| 14 | Checkout | Customer | Address, window, tip, priority upsell ★, fees server cents, test card | POST /api/orders | /checkout | below minimum 400, empty cart 400 | 0 |
| 15 | Budget tracker ★ | Customer | Set budget, live remaining in cart/checkout | PATCH /api/cart/budget, totals | Cart drawer bar | over-budget warning | 2 |
| 16 | Orders list | Customer | History paginated | GET /api/orders | /orders | ownership 404 | 0 |
| 17 | Order tracking | Customer | Status pipeline timed server-side | GET /api/orders/[id] (advances) | /orders/[id] | delivered terminal | 0 |
| 18 | Reorder | Customer | Copy past order into cart | POST /api/orders/[id]/reorder | Order detail | out-of-stock skipped note | 1 |
| 19 | Rate order | Customer | 1-5 stars + comment once | POST /api/orders/[id]/rate | Order detail | dup rating 409 | 1 |
| 20 | Favorites | Customer | Heart product/store | GET/POST/DELETE /api/favorites | /favorites, cards | idempotent add | 1 |
| 21 | Custom lists | Customer | Create list, add items, add-all-to-cart | /api/lists CRUD + add-to-cart | /lists | ownership 404 | 1 |
| 22 | Deals page | Customer | All deal products across stores | GET /api/deals | /deals | empty [] | 1 |
| 23 | Smart reorder ★ | Customer | Suggestions from purchase frequency | GET /api/reorder-suggestions | Home section | no history → popular | 2 |
| 24 | Recipe-to-cart ★ | Customer | Seeded recipes, add all ingredients | GET /api/recipes, POST .../add-to-cart | /recipes | missing product skipped | 2 |
| 25 | Priority delivery ★ | Customer | Upsell fee in checkout totals | in POST /api/orders priorityFee | Checkout toggle | server-computed | 2 |
| 26 | Shopper role | Shopper | Sees assigned/active orders queue | GET /api/shopper/orders | /shopper | customer 403 | 1 |
| 27 | Shopper advance | Shopper | shopping→delivering→delivered | PATCH /api/shopper/orders/[id] | /shopper | illegal transition 409 | 1 |
| 28 | Global search | Customer | Search products+stores | GET /api/search?q | Header search → /search | escapeRegex | 1 |
| 29 | Account settings | Customer | Name, preferences toggles | GET/PATCH /api/me | /account | locked fields 400 | 2 |
| 30 | Health | Any | DB ping | GET /api/health | — | 503 if down | 0 |
| 31 | Pagination clamp | System | limit clamp 1..100 server | all lists | — | limit=9999 clamped | 0 |
| 32 | Error envelope | System | {ok:false,error:{code,message}} | all APIs | Toasts | no stack leak | 0 |
| 33 | Seed idempotent | System | seedKey upsert, twice=no-op | scripts/seed.ts | — | wrong DB guard | 0 |
| 34 | Cart drawer | Customer | Slide-over, qty steppers, subtotal | CartContext | Header cart button | empty state CTA | 0 |
| 35 | Address picker in header | Customer | Shows default, change at checkout | GET /api/addresses | Green header | no address → prompt | 1 |
| 36 | Store hours/fee display | Customer | Open/closed simulated by hours | Store DTO isOpen | Store cards | closed badge | 1 |
| 37 | Unit price | Customer | $/oz etc computed server | Product DTO unitPrice | Cards | no unit → omit | 1 |
| 38 | Deal pricing | Customer | salePriceCents, % off | Product DTO | Cards, /deals | sale>=price ignored | 1 |
| 39 | Stock clamp | System | qty ≤ stock, 0 = out | cart service | Cards | over-stock 400 | 0 |
| 40 | Minimum order | System | store minimumCents enforced | checkout service | Checkout msg | below min 400 | 0 |
| 41 | Tip selection | Customer | preset/custom cents server-validated | POST /api/orders tipCents | Checkout | negative 400 | 0 |
| 42 | Test payment label | System | Simulated badge + test cards | checkout UI | /checkout | no real charge copy | 0 |
| 43 | Order events seam | System | publish() event-shaped payloads | lib/events.ts | — | logged no-op | 2 |
| 44 | Toasts / empty / error states | Customer | Every view | ui primitives | All pages | — | 3 |
| 45 | Responsive | Customer | 375/768/1280 | Tailwind tokens | All | no h-scroll | 3 |
| 46 | Keyboard/a11y | Customer | focus-visible, aria-labels, Esc closes drawer | ui primitives | All | — | 3 |

★ = creative enhancement beyond core Instacart.
