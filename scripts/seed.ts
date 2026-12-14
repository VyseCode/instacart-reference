import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
// Load .env.local for standalone script runs (tsx does not auto-load it).
for (const file of [".env.local", ".env"]) {
  const fp = resolve(process.cwd(), file);
  if (!existsSync(fp)) continue;
  for (const line of readFileSync(fp, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  break;
}
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../lib/db";
import { env } from "../lib/env";
import { Address, Cart, Favorite, Order, Product, Recipe, ShoppingList, Store, User } from "../models";

const DEMO_PASSWORD = "Demo1234!";

interface StoreSeed { slug: string; name: string; category: string; tagline: string; deliveryFeeCents: number; minimumCents: number; opensAtHour: number; closesAtHour: number; ratingAvg: number; ratingCount: number; hue: number; hue2: number; aisles: string[]; }
interface ProductSeed { storeSlug: string; name: string; brand: string; aisle: string; priceCents: number; salePriceCents: number | null; unitLabel: string; unitSize: number; stock: number; hue: number; hue2: number; description: string; isDeal: boolean; }

const STORES: StoreSeed[] = [
  { slug: "freshmart-grocery", name: "FreshMart Grocery", category: "grocery", tagline: "Everyday groceries, farm-fresh produce", deliveryFeeCents: 399, minimumCents: 1200, opensAtHour: 7, closesAtHour: 22, ratingAvg: 4.7, ratingCount: 2841, hue: 120, hue2: 160, aisles: ["Produce", "Dairy & Eggs", "Bakery", "Pantry", "Beverages", "Snacks"] },
  { slug: "value-foods", name: "Value Foods", category: "grocery", tagline: "Big savings on pantry staples", deliveryFeeCents: 299, minimumCents: 1000, opensAtHour: 8, closesAtHour: 21, ratingAvg: 4.4, ratingCount: 1920, hue: 35, hue2: 55, aisles: ["Produce", "Pantry", "Frozen", "Household"] },
  { slug: "corner-market", name: "Corner Market", category: "convenience", tagline: "Quick essentials, open late", deliveryFeeCents: 199, minimumCents: 800, opensAtHour: 6, closesAtHour: 24, ratingAvg: 4.3, ratingCount: 864, hue: 200, hue2: 230, aisles: ["Snacks", "Beverages", "Household", "Personal Care"] },
  { slug: "medicare-pharmacy", name: "MediCare Pharmacy", category: "pharmacy", tagline: "Health, wellness & prescriptions (simulated)", deliveryFeeCents: 499, minimumCents: 1500, opensAtHour: 8, closesAtHour: 22, ratingAvg: 4.8, ratingCount: 1204, hue: 190, hue2: 220, aisles: ["Vitamins", "Personal Care", "First Aid", "Cold & Flu"] },
  { slug: "paws-pet-supply", name: "Paws Pet Supply", category: "pet", tagline: "Food, toys & care for good pets", deliveryFeeCents: 349, minimumCents: 1000, opensAtHour: 9, closesAtHour: 20, ratingAvg: 4.9, ratingCount: 977, hue: 280, hue2: 320, aisles: ["Dog Food", "Cat Food", "Toys & Accessories", "Pet Care"] },
  { slug: "green-grocer", name: "Green Grocer Co.", category: "grocery", tagline: "Organic produce & natural foods", deliveryFeeCents: 449, minimumCents: 1500, opensAtHour: 7, closesAtHour: 21, ratingAvg: 4.6, ratingCount: 1533, hue: 95, hue2: 140, aisles: ["Produce", "Dairy & Eggs", "Pantry", "Beverages"] },
  { slug: "night-owl-convenience", name: "Night Owl Convenience", category: "convenience", tagline: "Late-night snacks & essentials", deliveryFeeCents: 249, minimumCents: 700, opensAtHour: 0, closesAtHour: 24, ratingAvg: 4.2, ratingCount: 642, hue: 250, hue2: 290, aisles: ["Snacks", "Beverages", "Frozen"] },
];

const PRODUCTS: ProductSeed[] = [
  // FreshMart Grocery
  { storeSlug: "freshmart-grocery", name: "Organic Bananas", brand: "FreshMart", aisle: "Produce", priceCents: 69, salePriceCents: null, unitLabel: "lb", unitSize: 1, stock: 120, hue: 45, hue2: 60, description: "Organic bananas, sold by the pound.", isDeal: false },
  { storeSlug: "freshmart-grocery", name: "Hass Avocados (4 ct)", brand: "FreshMart", aisle: "Produce", priceCents: 499, salePriceCents: 399, unitLabel: "bag", unitSize: 4, stock: 40, hue: 110, hue2: 140, description: "Bag of four ripe Hass avocados.", isDeal: true },
  { storeSlug: "freshmart-grocery", name: "Whole Milk 1 gal", brand: "DairyPure", aisle: "Dairy & Eggs", priceCents: 429, salePriceCents: null, unitLabel: "gal", unitSize: 1, stock: 60, hue: 210, hue2: 230, description: "Whole milk, one gallon jug.", isDeal: false },
  { storeSlug: "freshmart-grocery", name: "Free-Range Eggs 12 ct", brand: "DairyPure", aisle: "Dairy & Eggs", priceCents: 549, salePriceCents: 449, unitLabel: "dozen", unitSize: 12, stock: 80, hue: 40, hue2: 55, description: "Brown free-range eggs, 12 count.", isDeal: true },
  { storeSlug: "freshmart-grocery", name: "Sourdough Bread Loaf", brand: "Golden Crust", aisle: "Bakery", priceCents: 599, salePriceCents: null, unitLabel: "loaf", unitSize: 1, stock: 25, hue: 30, hue2: 45, description: "Fresh-baked sourdough loaf.", isDeal: false },
  { storeSlug: "freshmart-grocery", name: "Butter Croissants 4 ct", brand: "Golden Crust", aisle: "Bakery", priceCents: 649, salePriceCents: 549, unitLabel: "pack", unitSize: 4, stock: 30, hue: 35, hue2: 50, description: "Flaky butter croissants, 4 pack.", isDeal: true },
  { storeSlug: "freshmart-grocery", name: "Spaghetti Pasta 16 oz", brand: "PastaNostra", aisle: "Pantry", priceCents: 199, salePriceCents: null, unitLabel: "oz", unitSize: 16, stock: 100, hue: 45, hue2: 60, description: "Classic spaghetti, 16 oz box.", isDeal: false },
  { storeSlug: "freshmart-grocery", name: "Marinara Sauce 24 oz", brand: "PastaNostra", aisle: "Pantry", priceCents: 349, salePriceCents: 279, unitLabel: "oz", unitSize: 24, stock: 55, hue: 0, hue2: 20, description: "Tomato basil marinara sauce.", isDeal: true },
  { storeSlug: "freshmart-grocery", name: "Orange Juice 52 oz", brand: "CitrusValley", aisle: "Beverages", priceCents: 399, salePriceCents: null, unitLabel: "oz", unitSize: 52, stock: 45, hue: 35, hue2: 50, description: "Pulp-free orange juice.", isDeal: false },
  { storeSlug: "freshmart-grocery", name: "Cold Brew Coffee 11 oz", brand: "DailyGrind", aisle: "Beverages", priceCents: 349, salePriceCents: 299, unitLabel: "oz", unitSize: 11, stock: 70, hue: 25, hue2: 40, description: "Ready-to-drink cold brew coffee.", isDeal: true },
  { storeSlug: "freshmart-grocery", name: "Sea Salt Potato Chips", brand: "CrunchCo", aisle: "Snacks", priceCents: 379, salePriceCents: null, unitLabel: "oz", unitSize: 8, stock: 90, hue: 45, hue2: 65, description: "Kettle-cooked sea salt chips.", isDeal: false },
  { storeSlug: "freshmart-grocery", name: "Mixed Nuts Trail Mix 14 oz", brand: "CrunchCo", aisle: "Snacks", priceCents: 699, salePriceCents: 559, unitLabel: "oz", unitSize: 14, stock: 35, hue: 30, hue2: 50, description: "Nuts, seeds and dried fruit mix.", isDeal: true },
  { storeSlug: "freshmart-grocery", name: "Baby Spinach 5 oz", brand: "FreshMart", aisle: "Produce", priceCents: 329, salePriceCents: null, unitLabel: "oz", unitSize: 5, stock: 50, hue: 120, hue2: 150, description: "Washed baby spinach clamshell.", isDeal: false },
  { storeSlug: "freshmart-grocery", name: "Greek Yogurt 32 oz", brand: "DairyPure", aisle: "Dairy & Eggs", priceCents: 529, salePriceCents: 429, unitLabel: "oz", unitSize: 32, stock: 48, hue: 200, hue2: 220, description: "Plain non-fat Greek yogurt tub.", isDeal: true },
  // Value Foods
  { storeSlug: "value-foods", name: "Long Grain Rice 5 lb", brand: "ValuePantry", aisle: "Pantry", priceCents: 449, salePriceCents: 349, unitLabel: "lb", unitSize: 5, stock: 80, hue: 45, hue2: 60, description: "Long grain white rice, 5 lb bag.", isDeal: true },
  { storeSlug: "value-foods", name: "Rolled Oats 42 oz", brand: "ValuePantry", aisle: "Pantry", priceCents: 399, salePriceCents: null, unitLabel: "oz", unitSize: 42, stock: 65, hue: 40, hue2: 55, description: "Old-fashioned rolled oats canister.", isDeal: false },
  { storeSlug: "value-foods", name: "Frozen Mixed Vegetables 32 oz", brand: "FrostField", aisle: "Frozen", priceCents: 279, salePriceCents: 219, unitLabel: "oz", unitSize: 32, stock: 75, hue: 130, hue2: 160, description: "Corn, peas, carrots and green beans.", isDeal: true },
  { storeSlug: "value-foods", name: "Chicken Breast Fillets 2 lb", brand: "FrostField", aisle: "Frozen", priceCents: 899, salePriceCents: null, unitLabel: "lb", unitSize: 2, stock: 30, hue: 20, hue2: 35, description: "Boneless skinless chicken breast, frozen.", isDeal: false },
  { storeSlug: "value-foods", name: "All-Purpose Flour 5 lb", brand: "ValuePantry", aisle: "Pantry", priceCents: 379, salePriceCents: 299, unitLabel: "lb", unitSize: 5, stock: 60, hue: 45, hue2: 60, description: "Enriched all-purpose flour.", isDeal: true },
  { storeSlug: "value-foods", name: "Dish Soap 19 oz", brand: "SparkleHome", aisle: "Household", priceCents: 329, salePriceCents: null, unitLabel: "oz", unitSize: 19, stock: 55, hue: 190, hue2: 210, description: "Concentrated dish soap.", isDeal: false },
  { storeSlug: "value-foods", name: "Paper Towels 6 rolls", brand: "SparkleHome", aisle: "Household", priceCents: 899, salePriceCents: 719, unitLabel: "rolls", unitSize: 6, stock: 40, hue: 210, hue2: 230, description: "Select-a-size paper towels.", isDeal: true },
  { storeSlug: "value-foods", name: "Honeycrisp Apples", brand: "OrchardBest", aisle: "Produce", priceCents: 249, salePriceCents: null, unitLabel: "lb", unitSize: 1, stock: 90, hue: 0, hue2: 25, description: "Sweet-tart Honeycrisp apples by the pound.", isDeal: false },
  { storeSlug: "value-foods", name: "Vanilla Ice Cream 1.5 qt", brand: "FrostField", aisle: "Frozen", priceCents: 449, salePriceCents: 359, unitLabel: "qt", unitSize: 1, stock: 45, hue: 45, hue2: 60, description: "Classic vanilla ice cream tub.", isDeal: true },
  { storeSlug: "value-foods", name: "Laundry Detergent 100 oz", brand: "SparkleHome", aisle: "Household", priceCents: 1199, salePriceCents: null, unitLabel: "oz", unitSize: 100, stock: 28, hue: 220, hue2: 250, description: "Liquid laundry detergent, 64 loads.", isDeal: false },
  // Corner Market
  { storeSlug: "corner-market", name: "Sparkling Water 12 pk", brand: "FizzCo", aisle: "Beverages", priceCents: 549, salePriceCents: 449, unitLabel: "cans", unitSize: 12, stock: 60, hue: 190, hue2: 215, description: "Lime sparkling water, 12 cans.", isDeal: true },
  { storeSlug: "corner-market", name: "Granola Bars 6 ct", brand: "CrunchCo", aisle: "Snacks", priceCents: 429, salePriceCents: null, unitLabel: "bars", unitSize: 6, stock: 85, hue: 35, hue2: 55, description: "Chewy granola bars variety pack.", isDeal: false },
  { storeSlug: "corner-market", name: "Hand Soap Refill 32 oz", brand: "SparkleHome", aisle: "Household", priceCents: 499, salePriceCents: 399, unitLabel: "oz", unitSize: 32, stock: 38, hue: 160, hue2: 185, description: "Gentle hand soap refill.", isDeal: true },
  { storeSlug: "corner-market", name: "Toothpaste 5.5 oz", brand: "BrightSmile", aisle: "Personal Care", priceCents: 379, salePriceCents: null, unitLabel: "oz", unitSize: 5, stock: 70, hue: 200, hue2: 225, description: "Cavity protection toothpaste.", isDeal: false },
  { storeSlug: "corner-market", name: "Chocolate Chip Cookies 13 oz", brand: "Golden Crust", aisle: "Snacks", priceCents: 399, salePriceCents: 319, unitLabel: "oz", unitSize: 13, stock: 52, hue: 25, hue2: 40, description: "Chocolate chip cookies family pack.", isDeal: true },
  { storeSlug: "corner-market", name: "Iced Tea 64 oz", brand: "CitrusValley", aisle: "Beverages", priceCents: 329, salePriceCents: null, unitLabel: "oz", unitSize: 64, stock: 44, hue: 35, hue2: 50, description: "Sweet iced tea half gallon.", isDeal: false },
  // MediCare Pharmacy
  { storeSlug: "medicare-pharmacy", name: "Multivitamin Gummies 120 ct", brand: "VitaDaily", aisle: "Vitamins", priceCents: 1499, salePriceCents: 1199, unitLabel: "ct", unitSize: 120, stock: 42, hue: 280, hue2: 310, description: "Daily multivitamin gummies for adults.", isDeal: true },
  { storeSlug: "medicare-pharmacy", name: "Vitamin D3 1000 IU 90 ct", brand: "VitaDaily", aisle: "Vitamins", priceCents: 999, salePriceCents: null, unitLabel: "ct", unitSize: 90, stock: 58, hue: 45, hue2: 65, description: "Vitamin D3 softgels.", isDeal: false },
  { storeSlug: "medicare-pharmacy", name: "Hand Cream 6 oz", brand: "SoftSkin", aisle: "Personal Care", priceCents: 799, salePriceCents: 639, unitLabel: "oz", unitSize: 6, stock: 36, hue: 320, hue2: 345, description: "Intensive moisture hand cream.", isDeal: true },
  { storeSlug: "medicare-pharmacy", name: "Adhesive Bandages 120 ct", brand: "FirstCare", aisle: "First Aid", priceCents: 649, salePriceCents: null, unitLabel: "ct", unitSize: 120, stock: 64, hue: 0, hue2: 20, description: "Assorted adhesive bandages.", isDeal: false },
  { storeSlug: "medicare-pharmacy", name: "Antiseptic Wipes 40 ct", brand: "FirstCare", aisle: "First Aid", priceCents: 549, salePriceCents: 439, unitLabel: "ct", unitSize: 40, stock: 47, hue: 190, hue2: 215, description: "Antiseptic cleansing wipes.", isDeal: true },
  { storeSlug: "medicare-pharmacy", name: "Cough Drops Honey 30 ct", brand: "SoothCo", aisle: "Cold & Flu", priceCents: 399, salePriceCents: null, unitLabel: "ct", unitSize: 30, stock: 73, hue: 40, hue2: 55, description: "Honey lemon cough drops.", isDeal: false },
  { storeSlug: "medicare-pharmacy", name: "Electrolyte Drink Mix 18 ct", brand: "HydraPlus", aisle: "Cold & Flu", priceCents: 899, salePriceCents: 719, unitLabel: "ct", unitSize: 18, stock: 39, hue: 200, hue2: 230, description: "Electrolyte powder packets.", isDeal: true },
  { storeSlug: "medicare-pharmacy", name: "Sunscreen SPF 50 8 oz", brand: "SunShield", aisle: "Personal Care", priceCents: 1099, salePriceCents: null, unitLabel: "oz", unitSize: 8, stock: 33, hue: 45, hue2: 65, description: "Broad spectrum SPF 50 sunscreen.", isDeal: false },
  // Paws Pet Supply
  { storeSlug: "paws-pet-supply", name: "Grain-Free Dog Food 15 lb", brand: "Pawsome", aisle: "Dog Food", priceCents: 3499, salePriceCents: 2799, unitLabel: "lb", unitSize: 15, stock: 22, hue: 30, hue2: 50, description: "Salmon & sweet potato dry dog food.", isDeal: true },
  { storeSlug: "paws-pet-supply", name: "Puppy Training Treats 16 oz", brand: "Pawsome", aisle: "Dog Food", priceCents: 899, salePriceCents: null, unitLabel: "oz", unitSize: 16, stock: 51, hue: 35, hue2: 55, description: "Soft training treats for puppies.", isDeal: false },
  { storeSlug: "paws-pet-supply", name: "Indoor Cat Food 7 lb", brand: "WhiskerBest", aisle: "Cat Food", priceCents: 2199, salePriceCents: 1759, unitLabel: "lb", unitSize: 7, stock: 31, hue: 270, hue2: 300, description: "Indoor adult cat dry food.", isDeal: true },
  { storeSlug: "paws-pet-supply", name: "Clumping Cat Litter 28 lb", brand: "WhiskerBest", aisle: "Cat Food", priceCents: 1599, salePriceCents: null, unitLabel: "lb", unitSize: 28, stock: 26, hue: 210, hue2: 235, description: "Unscented clumping litter.", isDeal: false },
  { storeSlug: "paws-pet-supply", name: "Squeaky Plush Toy", brand: "PlayPaw", aisle: "Toys & Accessories", priceCents: 999, salePriceCents: 799, unitLabel: "toy", unitSize: 1, stock: 44, hue: 330, hue2: 355, description: "Durable squeaky plush dog toy.", isDeal: true },
  { storeSlug: "paws-pet-supply", name: "Pet Shampoo 16 oz", brand: "PlayPaw", aisle: "Pet Care", priceCents: 899, salePriceCents: null, unitLabel: "oz", unitSize: 16, stock: 37, hue: 180, hue2: 205, description: "Gentle oatmeal pet shampoo.", isDeal: false },
  { storeSlug: "paws-pet-supply", name: "Dental Chews 24 ct", brand: "Pawsome", aisle: "Pet Care", priceCents: 1299, salePriceCents: 1039, unitLabel: "ct", unitSize: 24, stock: 29, hue: 120, hue2: 145, description: "Daily dental chews for dogs.", isDeal: true },
  // Green Grocer
  { storeSlug: "green-grocer", name: "Organic Kale Bunch", brand: "GreenGrocer", aisle: "Produce", priceCents: 299, salePriceCents: null, unitLabel: "bunch", unitSize: 1, stock: 48, hue: 120, hue2: 150, description: "Fresh organic kale bunch.", isDeal: false },
  { storeSlug: "green-grocer", name: "Organic Quinoa 16 oz", brand: "GreenGrocer", aisle: "Pantry", priceCents: 599, salePriceCents: 479, unitLabel: "oz", unitSize: 16, stock: 41, hue: 45, hue2: 65, description: "Pre-washed organic quinoa.", isDeal: true },
  { storeSlug: "green-grocer", name: "Almond Milk 64 oz", brand: "PlantPure", aisle: "Dairy & Eggs", priceCents: 449, salePriceCents: null, unitLabel: "oz", unitSize: 64, stock: 57, hue: 40, hue2: 60, description: "Unsweetened almond milk.", isDeal: false },
  { storeSlug: "green-grocer", name: "Organic Blueberries 6 oz", brand: "GreenGrocer", aisle: "Produce", priceCents: 499, salePriceCents: 399, unitLabel: "oz", unitSize: 6, stock: 38, hue: 250, hue2: 275, description: "Organic blueberries clamshell.", isDeal: true },
  { storeSlug: "green-grocer", name: "Cold-Pressed Olive Oil 16 oz", brand: "PlantPure", aisle: "Pantry", priceCents: 1299, salePriceCents: null, unitLabel: "oz", unitSize: 16, stock: 24, hue: 80, hue2: 105, description: "Extra virgin olive oil.", isDeal: false },
  { storeSlug: "green-grocer", name: "Kombucha Ginger 16 oz", brand: "PlantPure", aisle: "Beverages", priceCents: 399, salePriceCents: 319, unitLabel: "oz", unitSize: 16, stock: 62, hue: 35, hue2: 55, description: "Ginger flavored kombucha.", isDeal: true },
  { storeSlug: "green-grocer", name: "Free-Range Brown Eggs 12 ct", brand: "GreenGrocer", aisle: "Dairy & Eggs", priceCents: 699, salePriceCents: null, unitLabel: "dozen", unitSize: 12, stock: 44, hue: 35, hue2: 50, description: "Pasture-raised brown eggs.", isDeal: false },
  // Night Owl
  { storeSlug: "night-owl-convenience", name: "Energy Drink 4 pk", brand: "NightFuel", aisle: "Beverages", priceCents: 799, salePriceCents: 639, unitLabel: "cans", unitSize: 4, stock: 66, hue: 260, hue2: 290, description: "Citrus energy drink 4 pack.", isDeal: true },
  { storeSlug: "night-owl-convenience", name: "Microwave Popcorn 6 ct", brand: "CrunchCo", aisle: "Snacks", priceCents: 499, salePriceCents: null, unitLabel: "bags", unitSize: 6, stock: 58, hue: 45, hue2: 65, description: "Butter microwave popcorn.", isDeal: false },
  { storeSlug: "night-owl-convenience", name: "Frozen Pizza Pepperoni", brand: "FrostField", aisle: "Frozen", priceCents: 699, salePriceCents: 559, unitLabel: "pizza", unitSize: 1, stock: 34, hue: 0, hue2: 25, description: "Pepperoni frozen pizza.", isDeal: true },
  { storeSlug: "night-owl-convenience", name: "Trail Mix Singles 8 ct", brand: "CrunchCo", aisle: "Snacks", priceCents: 599, salePriceCents: null, unitLabel: "packs", unitSize: 8, stock: 49, hue: 30, hue2: 50, description: "Single-serve trail mix packs.", isDeal: false },
  { storeSlug: "night-owl-convenience", name: "Sparkling Lemonade 2 L", brand: "FizzCo", aisle: "Beverages", priceCents: 299, salePriceCents: 239, unitLabel: "L", unitSize: 2, stock: 71, hue: 50, hue2: 70, description: "Sparkling lemonade 2 liter bottle.", isDeal: true },
];

function slugify(s: string): string { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

async function upsert(model: mongoose.Model<mongoose.Document>, seedKey: string, doc: Record<string, unknown>) {
  await model.updateOne({ seedKey }, { $setOnInsert: { ...doc, seedKey } }, { upsert: true });
  const found = await model.findOne({ seedKey }).lean();
  return found as unknown as Record<string, unknown>;
}

async function main() {
  const uri = env().MONGODB_URI;
  const dbName = new URL(uri).pathname.replace("/", "");
  if (!dbName.endsWith("_ref") || process.env.NODE_ENV === "production") {
    throw new Error(`Refusing to seed unexpected database: ${dbName}`);
  }
  await connectDB();
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const customer = await upsert(User, "user:demo-customer", { email: "demo@cartly.test", name: "Demo Customer", passwordHash, role: "customer", phone: "(555) 010-1234", preferences: { emailOffers: true, smsUpdates: false, priorityDelivery: false } });
  await upsert(User, "user:demo-shopper", { email: "shopper@cartly.test", name: "Sam Shopper", passwordHash, role: "shopper", phone: "(555) 010-5678", preferences: { emailOffers: false, smsUpdates: true, priorityDelivery: false } });
  // a few extra fictional customers for a lived-in world
  const extraNames = [["maya@cartly.test", "Maya Patel"], ["jordan@cartly.test", "Jordan Lee"], ["priya@cartly.test", "Priya Nair"]];
  for (const [email, name] of extraNames) {
    await upsert(User, `user:${email}`, { email, name, passwordHash, role: "customer", phone: "", preferences: { emailOffers: true, smsUpdates: false, priorityDelivery: false } });
  }

  const addr1 = await upsert(Address, "addr:demo-home", { userId: customer._id, label: "Home", street: "123 Maple Street", apt: "Apt 4B", city: "Springfield", state: "IL", zip: "62701", instructions: "Leave at door", isDefault: true });
  await upsert(Address, "addr:demo-office", { userId: customer._id, label: "Office", street: "400 Work Avenue", apt: "Suite 200", city: "Springfield", state: "IL", zip: "62704", instructions: "Reception desk", isDefault: false });
  void addr1;

  const storeBySlug = new Map<string, Record<string, unknown>>();
  for (const s of STORES) {
    const doc = await upsert(Store, `store:${s.slug}`, { ...s });
    storeBySlug.set(s.slug, doc);
  }

  const productByKey = new Map<string, Record<string, unknown>>();
  for (const p of PRODUCTS) {
    const store = storeBySlug.get(p.storeSlug);
    if (!store) continue;
    const key = `product:${p.storeSlug}:${slugify(p.name)}`;
    const doc = await upsert(Product, key, { storeId: store._id, name: p.name, brand: p.brand, aisle: p.aisle, priceCents: p.priceCents, salePriceCents: p.salePriceCents, unitLabel: p.unitLabel, unitSize: p.unitSize, stock: p.stock, hue: p.hue, hue2: p.hue2, description: p.description, isDeal: p.isDeal });
    productByKey.set(key, doc);
  }
  const prod = (storeSlug: string, name: string) => productByKey.get(`product:${storeSlug}:${slugify(name)}`);

  // Recipes (ingredients all from FreshMart so recipe-to-cart works in one store)
  const recipes: { slug: string; name: string; description: string; minutes: number; servings: number; hue: number; hue2: number; ingredients: (Record<string, unknown> | undefined)[] }[] = [
    { slug: "classic-spaghetti-night", name: "Classic Spaghetti Night", description: "Spaghetti with marinara and a fresh spinach side — pantry-simple and ready in half an hour.", minutes: 30, servings: 4, hue: 0, hue2: 30, ingredients: [prod("freshmart-grocery", "Spaghetti Pasta 16 oz"), prod("freshmart-grocery", "Marinara Sauce 24 oz"), prod("freshmart-grocery", "Baby Spinach 5 oz"), prod("freshmart-grocery", "Sourdough Bread Loaf")] },
    { slug: "weekend-brunch-board", name: "Weekend Brunch Board", description: "Eggs, yogurt, fruit and croissants for a slow Saturday morning.", minutes: 25, servings: 4, hue: 40, hue2: 65, ingredients: [prod("freshmart-grocery", "Free-Range Eggs 12 ct"), prod("freshmart-grocery", "Greek Yogurt 32 oz"), prod("freshmart-grocery", "Organic Bananas"), prod("freshmart-grocery", "Butter Croissants 4 ct"), prod("freshmart-grocery", "Orange Juice 52 oz")] },
    { slug: "pantry-staple-rice-bowls", name: "Pantry Rice Bowls", description: "Rice bowls built from Value Foods staples — budget friendly and meal-prep ready.", minutes: 35, servings: 4, hue: 45, hue2: 70, ingredients: [prod("value-foods", "Long Grain Rice 5 lb"), prod("value-foods", "Frozen Mixed Vegetables 32 oz"), prod("value-foods", "Chicken Breast Fillets 2 lb"), prod("value-foods", "Honeycrisp Apples")] },
  ];
  for (const r of recipes) {
    await upsert(Recipe, `recipe:${r.slug}`, { name: r.name, slug: r.slug, description: r.description, minutes: r.minutes, servings: r.servings, hue: r.hue, hue2: r.hue2, ingredientProductIds: r.ingredients.filter(Boolean).map((x) => x!._id) });
  }

  // Favorites + list for demo customer
  const favBanana = prod("freshmart-grocery", "Organic Bananas");
  const favEggs = prod("freshmart-grocery", "Free-Range Eggs 12 ct");
  const favStore = storeBySlug.get("freshmart-grocery");
  if (favBanana) await upsert(Favorite, `fav:demo:product:${favBanana._id}`, { userId: customer._id, kind: "product", targetId: favBanana._id });
  if (favEggs) await upsert(Favorite, `fav:demo:product:${favEggs._id}`, { userId: customer._id, kind: "product", targetId: favEggs._id });
  if (favStore) await upsert(Favorite, `fav:demo:store:${favStore._id}`, { userId: customer._id, kind: "store", targetId: favStore._id });

  const weeklyItems = [favBanana, favEggs, prod("freshmart-grocery", "Whole Milk 1 gal"), prod("freshmart-grocery", "Spaghetti Pasta 16 oz")].filter(Boolean).map((p) => ({ productId: p!._id, quantity: 1 }));
  await upsert(ShoppingList, "list:demo-weekly", { userId: customer._id, name: "Weekly essentials", description: "Staples we reorder most weeks.", items: weeklyItems });

  // Past orders for demo customer (delivered, rated + unrated) — exercises reorder/suggestions/rating
  const fresh = storeBySlug.get("freshmart-grocery")!;
  function orderItems(list: { p: Record<string, unknown> | undefined; qty: number; pref?: string }[]) {
    return list.filter((x) => x.p).map((x) => {
      const p = x.p!;
      const sale = (p.salePriceCents as number | null) ?? null;
      const price = Number(p.priceCents);
      const unit = sale !== null && sale < price ? sale : price;
      return { productId: p._id, name: String(p.name), brand: String(p.brand ?? ""), unitPriceCents: unit, quantity: x.qty, lineTotalCents: unit * x.qty, substitutionPref: x.pref ?? "replace" };
    });
  }
  const now = Date.now();
  const mkOrder = (seedKey: string, items: ReturnType<typeof orderItems>, daysAgo: number, rating: number | null, isPriority = false) => {
    const subtotal = items.reduce((s, i) => s + i.lineTotalCents, 0);
    const deliveryFee = Number(fresh.deliveryFeeCents ?? 399);
    const serviceFee = 199; const priorityFee = isPriority ? 399 : 0;
    const tax = Math.floor((subtotal * 8) / 100); const tip = 400;
    return upsert(Order, seedKey, {
      userId: customer._id, storeId: fresh._id, storeName: String(fresh.name), items,
      addressId: addr1._id, addressLabel: "Home — 123 Maple Street, Springfield",
      deliveryWindow: "Today 4–6 PM", status: "delivered",
      subtotalCents: subtotal, deliveryFeeCents: deliveryFee, serviceFeeCents: serviceFee, priorityFeeCents: priorityFee,
      taxCents: tax, tipCents: tip, totalCents: subtotal + deliveryFee + serviceFee + priorityFee + tax + tip,
      paymentLast4: "4242", isPriority, rating, ratingComment: rating ? "Great delivery, everything fresh." : "",
      statusChangedAt: new Date(now - daysAgo * 86400000), createdAt: new Date(now - daysAgo * 86400000),
    });
  };
  await mkOrder("order:demo-1", orderItems([
    { p: prod("freshmart-grocery", "Organic Bananas"), qty: 2 },
    { p: prod("freshmart-grocery", "Free-Range Eggs 12 ct"), qty: 1 },
    { p: prod("freshmart-grocery", "Whole Milk 1 gal"), qty: 1 },
    { p: prod("freshmart-grocery", "Spaghetti Pasta 16 oz"), qty: 2, pref: "refund" },
  ]), 21, 5);
  await mkOrder("order:demo-2", orderItems([
    { p: prod("freshmart-grocery", "Organic Bananas"), qty: 1 },
    { p: prod("freshmart-grocery", "Free-Range Eggs 12 ct"), qty: 1 },
    { p: prod("freshmart-grocery", "Hass Avocados (4 ct)"), qty: 1, pref: "ask" },
    { p: prod("freshmart-grocery", "Greek Yogurt 32 oz"), qty: 1 },
  ]), 9, null, true);
  await mkOrder("order:demo-3", orderItems([
    { p: prod("freshmart-grocery", "Organic Bananas"), qty: 3 },
    { p: prod("freshmart-grocery", "Whole Milk 1 gal"), qty: 2 },
    { p: prod("freshmart-grocery", "Butter Croissants 4 ct"), qty: 1 },
  ]), 3, 4);

  // Demo cart (one FreshMart item) so cart drawer is alive on first login
  await upsert(Cart, `cart:demo`, { userId: customer._id, storeId: fresh._id, items: favBanana ? [{ productId: favBanana._id, quantity: 2, substitutionPref: "replace" }] : [], budgetCents: 6000 });

  const counts: [string, number][] = [
    ["users", await User.countDocuments({})],
    ["addresses", await Address.countDocuments({})],
    ["stores", await Store.countDocuments({})],
    ["products", await Product.countDocuments({})],
    ["recipes", await Recipe.countDocuments({})],
    ["orders", await Order.countDocuments({})],
    ["favorites", await Favorite.countDocuments({})],
    ["lists", await ShoppingList.countDocuments({})],
    ["carts", await Cart.countDocuments({})],
  ];
  console.log("Seed complete (idempotent, seedKey upserts):");
  for (const [k, v] of counts) console.log(`  ${k}: ${v}`);
  console.log(`Demo customer: demo@cartly.test / ${DEMO_PASSWORD}`);
  console.log(`Demo shopper:  shopper@cartly.test / ${DEMO_PASSWORD}`);
  await mongoose.disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
