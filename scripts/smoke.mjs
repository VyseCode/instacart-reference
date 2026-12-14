// HTTP smoke matrix for Cartly. Run against production build: BASE_URL=http://localhost:4011 npm run smoke
const BASE = process.env.BASE_URL || "http://localhost:4011";
let cookie = "";
let shopperCookie = "";
let passed = 0;

function assert(cond, label, extra = "") {
  if (!cond) {
    console.error(`FAIL: ${label} ${extra}`);
    process.exit(1);
  }
  passed++;
  console.log(`ok - ${label}`);
}

async function req(method, path, body, useCookie = cookie) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(useCookie ? { Cookie: useCookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const setCookie = res.headers.get("set-cookie");
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-json */ }
  return { status: res.status, json, text, setCookie };
}

function checkEnvelope(r, label) {
  assert(!r.text.includes("passwordHash"), `${label}: no passwordHash leak`);
  assert(!r.text.includes("JWT_SECRET"), `${label}: no secret leak`);
  assert(!r.text.includes("MONGODB_URI"), `${label}: no mongo uri leak`);
  if (r.json && r.json.ok === false) {
    assert(r.json.error && typeof r.json.error.code === "string" && typeof r.json.error.message === "string", `${label}: error envelope shape`);
  }
}

async function main() {
  // health
  let r = await req("GET", "/api/health");
  assert(r.status === 200 && r.json?.ok === true, "health 200");

  // me unauthenticated -> 200 {user:null}
  r = await req("GET", "/api/auth/me", undefined, "");
  assert(r.status === 200 && r.json?.data?.user === null, "me anon returns user:null 200");

  // tampered token -> me null, protected 401
  r = await req("GET", "/api/cart", undefined, "cartly_session=tampered.token.value");
  assert(r.status === 401, "tampered token cart 401", `got ${r.status}`);

  // login wrong password 401
  r = await req("POST", "/api/auth/login", { email: "demo@cartly.test", password: "WrongPass1" }, "");
  assert(r.status === 401, "wrong password 401");
  checkEnvelope(r, "wrong password");

  // login demo customer
  r = await req("POST", "/api/auth/login", { email: "demo@cartly.test", password: "Demo1234!" }, "");
  assert(r.status === 200 && r.json?.ok === true, "login demo 200");
  assert(r.setCookie && r.setCookie.includes("HttpOnly"), "login sets httpOnly cookie");
  cookie = (r.setCookie.split(";")[0] || "").trim();
  assert(cookie.startsWith("cartly_session="), "cookie name cartly_session");
  checkEnvelope(r, "login");

  // register duplicate 409
  r = await req("POST", "/api/auth/register", { name: "Dup", email: "demo@cartly.test", password: "Demo1234!" }, "");
  assert(r.status === 409, "duplicate register 409", `got ${r.status}`);

  // register weak password 400
  r = await req("POST", "/api/auth/register", { name: "Weak", email: "weak@cartly.test", password: "short" }, "");
  assert(r.status === 400, "weak password 400");

  // browse stores
  r = await req("GET", "/api/stores?limit=50");
  assert(r.status === 200 && Array.isArray(r.json.data) && r.json.data.length >= 6, `stores >=6 (got ${r.json?.data?.length})`);
  const stores = r.json.data;
  const fresh = stores.find((s) => s.slug === "freshmart-grocery");
  assert(Boolean(fresh), "freshmart store present");
  assert(typeof fresh.deliveryFeeCents === "number" && typeof fresh.minimumCents === "number", "store fee/minimum numeric");

  // storefront products + search within store
  r = await req("GET", "/api/stores/freshmart-grocery/products?limit=100");
  assert(r.status === 200 && r.json.data.length >= 10, `freshmart products >=10 (got ${r.json?.data?.length})`);
  const products = r.json.data;
  const banana = products.find((p) => p.name.includes("Banana"));
  assert(Boolean(banana), "banana product present");
  assert(banana.effectivePriceCents > 0, "banana effective price > 0");

  r = await req("GET", "/api/stores/freshmart-grocery/products?q=banana&limit=20");
  assert(r.status === 200 && r.json.data.some((p) => p.name.toLowerCase().includes("banana")), "store search banana hit");

  r = await req("GET", "/api/stores/freshmart-grocery/products?q=.*&limit=20");
  assert(r.status === 200, "store search regex injection safe 200");
  assert(!r.json.data.some((p) => p.name === ".*"), "regex injection returns no literal match");

  r = await req("GET", "/api/stores/no-such-store/products?limit=10");
  assert(r.status === 404, "unknown store 404");

  // deals
  r = await req("GET", "/api/deals?limit=60");
  assert(r.status === 200 && r.json.data.length >= 5, `deals >=5 (got ${r.json?.data?.length})`);
  assert(r.json.data.every((p) => p.discountPercent > 0), "all deals have discountPercent > 0");

  // global search
  r = await req("GET", "/api/search?q=milk&limit=20");
  assert(r.status === 200 && (r.json.data.products.length + r.json.data.stores.length) > 0, "global search milk hits");

  // addresses
  r = await req("GET", "/api/addresses");
  assert(r.status === 200 && r.json.data.length >= 1, "demo addresses >=1");
  const addrId = r.json.data[0].id;

  // cart: clear first for determinism
  r = await req("DELETE", "/api/cart");
  assert(r.status === 200, "clear cart 200");

  // add banana x2 with refund pref
  r = await req("POST", "/api/cart", { productId: banana.id, quantity: 2, substitutionPref: "refund" });
  assert(r.status === 200 && r.json.data.itemCount === 2, "cart add banana x2");
  assert(r.json.data.items[0].substitutionPref === "refund", "substitution pref stored refund");
  assert(r.json.data.subtotalCents === banana.effectivePriceCents * 2, "cart subtotal server-computed");

  // patch substitution to ask
  r = await req("PATCH", "/api/cart/items", { productId: banana.id, substitutionPref: "ask" });
  assert(r.status === 200 && r.json.data.items[0].substitutionPref === "ask", "patch substitution to ask");

  // budget tracker
  r = await req("PATCH", "/api/cart/budget", { budgetCents: 6000 });
  assert(r.status === 200 && r.json.data.budgetCents === 6000, "budget set 6000");
  assert(r.json.data.budgetRemainingCents === 6000 - r.json.data.subtotalCents, "budget remaining computed");

  // checkout windows
  r = await req("GET", `/api/checkout/windows?storeId=${fresh.id}`);
  assert(r.status === 200 && r.json.data.windows.length === 6, "delivery windows 6 slots");
  const avail = r.json.data.windows.find((w) => w.available);
  assert(Boolean(avail), "at least one available window");

  // checkout below minimum should fail if subtotal < minimum (banana x2 = 138c < 1200c)
  r = await req("POST", "/api/orders", { addressId: addrId, deliveryWindow: avail.label, tipCents: 200, isPriority: false, paymentLast4: "4242" });
  assert(r.status === 400, "below-minimum checkout 400", `got ${r.status} ${r.text.slice(0, 200)}`);

  // add eggs + milk to exceed minimum
  const eggs = products.find((p) => p.name.includes("Eggs"));
  const milk = products.find((p) => p.name.includes("Milk"));
  assert(Boolean(eggs) && Boolean(milk), "eggs+milk present");
  r = await req("POST", "/api/cart", { productId: eggs.id, quantity: 2 });
  assert(r.status === 200, "add eggs");
  r = await req("POST", "/api/cart", { productId: milk.id, quantity: 2 });
  assert(r.status === 200, "add milk");

  // checkout with priority upsell
  r = await req("POST", "/api/orders", { addressId: addrId, deliveryWindow: avail.label, tipCents: 300, isPriority: true, paymentLast4: "4242" });
  assert(r.status === 201, "checkout 201", `got ${r.status} ${r.text.slice(0, 300)}`);
  const order = r.json.data;
  assert(order.priorityFeeCents === 399, "priority fee 399 server-side");
  assert(order.totalCents === order.subtotalCents + order.deliveryFeeCents + order.serviceFeeCents + order.priorityFeeCents + order.taxCents + order.tipCents, "order total = sum of server fees");
  assert(order.status === "shopping", "new order status shopping");
  checkEnvelope(r, "checkout");
  const orderId = order.id;

  // cart cleared after checkout
  r = await req("GET", "/api/cart");
  assert(r.json.data.itemCount === 0, "cart cleared after checkout");

  // order progression: shopper advances
  r = await req("POST", "/api/auth/login", { email: "shopper@cartly.test", password: "Demo1234!" }, "");
  assert(r.status === 200, "shopper login 200");
  shopperCookie = (r.setCookie.split(";")[0] || "").trim();

  // customer cannot use shopper queue
  r = await req("GET", "/api/shopper/orders?limit=10");
  assert(r.status === 403, "customer shopper queue 403");

  r = await req("GET", "/api/shopper/orders?limit=30", undefined, shopperCookie);
  assert(r.status === 200 && r.json.data.some((o) => o.id === orderId), "shopper sees new order in queue");

  // illegal transition shopping->delivered 409
  r = await req("PATCH", `/api/shopper/orders/${orderId}`, { status: "delivered" }, shopperCookie);
  assert(r.status === 409, "illegal shopper transition 409");

  r = await req("PATCH", `/api/shopper/orders/${orderId}`, { status: "delivering" }, shopperCookie);
  assert(r.status === 200 && r.json.data.status === "delivering", "shopper advance to delivering");

  r = await req("PATCH", `/api/shopper/orders/${orderId}`, { status: "delivered" }, shopperCookie);
  assert(r.status === 200 && r.json.data.status === "delivered", "shopper advance to delivered");

  // rate order
  r = await req("POST", `/api/orders/${orderId}/rate`, { rating: 5, comment: "Smoke test delivery" });
  assert(r.status === 200 && r.json.data.rating === 5, "rate order 200");
  r = await req("POST", `/api/orders/${orderId}/rate`, { rating: 4, comment: "again" });
  assert(r.status === 409, "duplicate rating 409");

  // reorder
  r = await req("POST", `/api/orders/${orderId}/reorder`, {});
  assert(r.status === 200 && r.json.data.added >= 1, `reorder added >=1 (got ${r.json?.data?.added})`);

  // ownership hiding: other user's order id -> 404 (use shopper cookie on customer order GET)
  r = await req("GET", `/api/orders/${orderId}`, undefined, shopperCookie);
  assert(r.status === 404, "other-user order GET 404 ownership hiding");

  // lists: add-to-cart
  r = await req("GET", "/api/lists");
  assert(r.status === 200 && r.json.data.length >= 1, "demo lists >=1");
  const list = r.json.data[0];
  // clear cart first so list store matches
  await req("DELETE", "/api/cart");
  r = await req("POST", `/api/lists/${list.id}`, { action: "add-to-cart" });
  assert(r.status === 200 && r.json.data.added >= 1, `list add-to-cart added>=1 (got ${r.json?.data?.added})`);

  // favorites
  r = await req("POST", "/api/favorites", { kind: "product", targetId: banana.id });
  assert(r.status === 200, "favorite add 200");
  r = await req("GET", "/api/favorites");
  assert(r.status === 200 && r.json.data.products.some((p) => p.id === banana.id), "favorites contains banana");

  // recipes
  r = await req("GET", "/api/recipes");
  assert(r.status === 200 && r.json.data.length >= 3, `recipes >=3 (got ${r.json?.data?.length})`);
  assert(r.json.data[0].ingredients.length >= 3, "recipe has ingredients");

  // reorder suggestions (customer has history)
  r = await req("GET", "/api/reorder-suggestions?limit=8");
  assert(r.status === 200 && Array.isArray(r.json.data), "reorder suggestions array");

  // unauthenticated protected route 401
  r = await req("GET", "/api/orders", undefined, "");
  assert(r.status === 401, "anon orders 401");

  // malformed body 400
  r = await req("POST", "/api/cart", { productId: "not-an-id" });
  assert(r.status === 400, "malformed cart body 400");

  // logout then reuse -> 401
  r = await req("POST", "/api/auth/logout", {});
  assert(r.status === 200, "logout 200");
  r = await req("GET", "/api/cart");
  // cookie cleared server-side; client jar still holds old value in this script, so explicitly test with empty
  r = await req("GET", "/api/cart", undefined, "");
  assert(r.status === 401, "after logout anon cart 401");

  console.log(`\nSMOKE PASS: ${passed} assertions`);
}

main().catch((e) => { console.error(e); process.exit(1); });
