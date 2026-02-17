/**
 * Seed script — populates Supabase with dummy data for development.
 *
 * Usage:  npx tsx scripts/seed.ts
 *
 * Uses the same env vars from .env (EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_KEY).
 * When you switch .env to the real website project, just don't run this script again.
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

// ── Load .env manually ─────────────────────────────────────────────
const envPath = resolve(__dirname, "..", ".env");
const envContent = readFileSync(envPath, "utf-8");
const env: Record<string, string> = {};
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eqIdx = trimmed.indexOf("=");
  if (eqIdx === -1) continue;
  env[trimmed.slice(0, eqIdx)] = trimmed.slice(eqIdx + 1);
}

const supabaseUrl = env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = env.EXPO_PUBLIC_SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_KEY in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// ── Placeholder images (free, no auth needed) ──────────────────────
const SLIDER_IMAGES = [
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80",
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80",
];

// Leave logo & cover null so the app uses local assets/images/ files
const LOGO_URL = null;
const COVER_IMAGE = null;

const PRODUCT_IMAGES: Record<string, string[]> = {
  starters: [
    "https://images.unsplash.com/photo-1541014741259-de529411b96a?w=400&q=80",
    "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=400&q=80",
    "https://images.unsplash.com/photo-1562967914-608f82629710?w=400&q=80",
    "https://images.unsplash.com/photo-1548340748-6d2b7d7da280?w=400&q=80",
    "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=400&q=80",
  ],
  burgers: [
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80",
    "https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=400&q=80",
    "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=400&q=80",
    "https://images.unsplash.com/photo-1572802419224-296b0aeee0d9?w=400&q=80",
    "https://images.unsplash.com/photo-1550547660-d9450f859349?w=400&q=80",
  ],
  rolls: [
    "https://images.unsplash.com/photo-1611270629569-8b357cb88da9?w=400&q=80",
    "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=400&q=80",
    "https://images.unsplash.com/photo-1606755456206-b25206cde27e?w=400&q=80",
    "https://images.unsplash.com/photo-1617196034183-421b4917c92d?w=400&q=80",
    "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=400&q=80",
  ],
  pasta: [
    "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&q=80",
    "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=400&q=80",
  ],
  rice: [
    "https://images.unsplash.com/photo-1596097635121-14b63a7a6e23?w=400&q=80",
    "https://images.unsplash.com/photo-1645696301019-35adcc85b5e0?w=400&q=80",
  ],
  drinks: [
    "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&q=80",
    "https://images.unsplash.com/photo-1499638673689-79a0b5115d87?w=400&q=80",
    "https://images.unsplash.com/photo-1534353473418-4cfa6c56fd38?w=400&q=80",
  ],
};

// ── Seed data ──────────────────────────────────────────────────────

async function seed() {
  console.log("🌱 Seeding database...\n");

  // 1. Create a user (store owner)
  const { data: user, error: userErr } = await supabase
    .from("users")
    .insert({
      customer_name: "Foodies Cafe Admin",
      store_name: "Foodies Cafe",
      email: "admin@foodiescafe.pk",
      password: "demo1234",
      phone: "03001234567",
      role: "admin",
      is_active: true,
    })
    .select()
    .single();

  if (userErr) {
    console.error("❌ Failed to create user:", userErr.message);
    console.log("   (If user already exists, run the cleanup script first)");
    process.exit(1);
  }
  console.log("✅ User created:", user.id);
  const userId = user.id;

  // 2. Create website configuration
  const { error: configErr } = await supabase
    .from("website_configurations")
    .insert({
      user_id: userId,
      store_name: "Foodies Cafe",
      store_slug: "foodies-cafe",
      logo_url: LOGO_URL,
      cover_image_url: COVER_IMAGE,
      description: "Delicious food, delivered fresh to your door",
      allow_takeaway: true,
      allow_delivery: true,
      is_store_open: true,
      opening_time: "10:00",
      closing_time: "23:00",
      timezone: "Asia/Karachi",
      address: "F-7 Markaz",
      city: "Islamabad",
      state: "ICT",
      country: "Pakistan",
      support_phone: "+923001234567",
      support_email: "hello@foodiescafe.pk",
      whatsapp_number: "+923001234567",
      currency_code: "PKR",
      currency_symbol: "Rs.",
      tax_percentage: 0,
      delivery_fee: 100,
      minimum_order_amount: 500,
      free_delivery_above: 2000,
      theme_color: "#65B741",
      slider_images: SLIDER_IMAGES,
      maintenance_mode: false,
    });

  if (configErr) {
    console.error("❌ Failed to create website config:", configErr.message);
    process.exit(1);
  }
  console.log("✅ Website configuration created (slug: foodies-cafe)");

  // 3. Create categories
  const categoryDefs = [
    { name: "Starters", sort_order: 1, key: "starters" },
    { name: "Burgers", sort_order: 2, key: "burgers" },
    { name: "Rolls", sort_order: 3, key: "rolls" },
    { name: "Pasta", sort_order: 4, key: "pasta" },
    { name: "Rice", sort_order: 5, key: "rice" },
    { name: "Drinks", sort_order: 6, key: "drinks" },
  ];

  const { data: categories, error: catErr } = await supabase
    .from("categories")
    .insert(
      categoryDefs.map((c) => ({
        user_id: userId,
        name: c.name,
        sort_order: c.sort_order,
        enable_for_pos: true,
        enable_for_web: true,
      }))
    )
    .select();

  if (catErr || !categories) {
    console.error("❌ Failed to create categories:", catErr?.message);
    process.exit(1);
  }
  console.log(`✅ ${categories.length} categories created`);

  // Map category name -> id
  const catMap: Record<string, string> = {};
  categories.forEach((c: { id: string; name: string }) => {
    catMap[c.name] = c.id;
  });

  // 4. Create products
  const productDefs = [
    // Starters
    { cat: "Starters", key: "starters", name: "Chicken Wings", desc: "Crispy fried chicken wings with dipping sauce", price: 450, idx: 0 },
    { cat: "Starters", key: "starters", name: "Loaded Fries", desc: "Crispy fries topped with cheese and jalapenos", price: 350, idx: 1 },
    { cat: "Starters", key: "starters", name: "Mozzarella Sticks", desc: "Golden fried cheese sticks with marinara", price: 400, idx: 2 },
    { cat: "Starters", key: "starters", name: "Onion Rings", desc: "Crispy battered onion rings", price: 300, idx: 3 },
    { cat: "Starters", key: "starters", name: "Garlic Bread", desc: "Toasted bread with garlic butter and herbs", price: 250, idx: 4 },

    // Burgers
    { cat: "Burgers", key: "burgers", name: "Classic Beef Burger", desc: "Juicy beef patty with lettuce, tomato and cheese", price: 550, idx: 0 },
    { cat: "Burgers", key: "burgers", name: "Chicken Crunch Burger", desc: "Crispy chicken fillet with coleslaw", price: 500, idx: 1 },
    { cat: "Burgers", key: "burgers", name: "Smash Burger", desc: "Double smashed patty with special sauce", price: 650, idx: 2 },
    { cat: "Burgers", key: "burgers", name: "Zinger Burger", desc: "Spicy fried chicken fillet burger", price: 480, idx: 3 },
    { cat: "Burgers", key: "burgers", name: "Mushroom Swiss Burger", desc: "Beef patty with mushrooms and swiss cheese", price: 600, idx: 4 },

    // Rolls
    { cat: "Rolls", key: "rolls", name: "Chicken Shawarma", desc: "Grilled chicken wrap with garlic sauce", price: 350, idx: 0 },
    { cat: "Rolls", key: "rolls", name: "Beef Seekh Kebab Roll", desc: "Seekh kebab wrapped in paratha", price: 380, idx: 1 },
    { cat: "Rolls", key: "rolls", name: "Falafel Wrap", desc: "Crispy falafel with tahini and veggies", price: 320, idx: 2 },
    { cat: "Rolls", key: "rolls", name: "Chicken Paratha Roll", desc: "Spicy chicken tikka in flaky paratha", price: 400, idx: 3 },
    { cat: "Rolls", key: "rolls", name: "Paneer Tikka Roll", desc: "Grilled cottage cheese in a soft wrap", price: 350, idx: 4 },

    // Pasta
    { cat: "Pasta", key: "pasta", name: "Creamy Alfredo Pasta", desc: "Fettuccine in rich creamy alfredo sauce", price: 550, idx: 0 },
    { cat: "Pasta", key: "pasta", name: "Spicy Arrabiata Penne", desc: "Penne in spicy tomato chili sauce", price: 500, idx: 1 },

    // Rice
    { cat: "Rice", key: "rice", name: "Chicken Biryani", desc: "Aromatic basmati rice with spiced chicken", price: 450, idx: 0 },
    { cat: "Rice", key: "rice", name: "Beef Pulao", desc: "Tender beef cooked with fragrant rice", price: 500, idx: 1 },

    // Drinks
    { cat: "Drinks", key: "drinks", name: "Fresh Lime Soda", desc: "Refreshing lime soda with mint", price: 150, idx: 0 },
    { cat: "Drinks", key: "drinks", name: "Mango Lassi", desc: "Creamy mango yogurt drink", price: 200, idx: 1 },
    { cat: "Drinks", key: "drinks", name: "Iced Coffee", desc: "Cold brewed coffee with cream", price: 250, idx: 2 },
  ];

  const { data: products, error: prodErr } = await supabase
    .from("products")
    .insert(
      productDefs.map((p) => ({
        user_id: userId,
        category_id: catMap[p.cat],
        name: p.name,
        description: p.desc,
        base_price: p.price,
        image_url: PRODUCT_IMAGES[p.key]?.[p.idx] || null,
        is_active: true,
        enable_for_pos: true,
        enable_for_web: true,
        discount_percentage: 0,
        tax_rate: 0,
      }))
    )
    .select();

  if (prodErr || !products) {
    console.error("❌ Failed to create products:", prodErr?.message);
    process.exit(1);
  }
  console.log(`✅ ${products.length} products created`);

  // 5. Create variants for burgers (Small / Regular / Large)
  const burgerProducts = products.filter(
    (p: { category_id: string }) => p.category_id === catMap["Burgers"]
  );

  const variantInserts: {
    product_id: string;
    user_id: string;
    name: string;
    price: number;
    sort_order: number;
  }[] = [];

  for (const burger of burgerProducts) {
    const base = burger.base_price;
    variantInserts.push(
      { product_id: burger.id, user_id: userId, name: "Regular", price: base, sort_order: 1 },
      { product_id: burger.id, user_id: userId, name: "Large", price: base + 150, sort_order: 2 },
      { product_id: burger.id, user_id: userId, name: "Double", price: base + 300, sort_order: 3 }
    );
  }

  // Variants for drinks too
  const drinkProducts = products.filter(
    (p: { category_id: string }) => p.category_id === catMap["Drinks"]
  );
  for (const drink of drinkProducts) {
    const base = drink.base_price;
    variantInserts.push(
      { product_id: drink.id, user_id: userId, name: "Regular", price: base, sort_order: 1 },
      { product_id: drink.id, user_id: userId, name: "Large", price: base + 80, sort_order: 2 }
    );
  }

  if (variantInserts.length > 0) {
    const { error: varErr } = await supabase
      .from("product_variants")
      .insert(variantInserts);

    if (varErr) {
      console.error("❌ Failed to create variants:", varErr.message);
    } else {
      console.log(`✅ ${variantInserts.length} product variants created`);
    }
  }

  // 6. Create a test customer
  const { error: custErr } = await supabase.from("customers").insert({
    phone: "03001111111",
    email: "test@foodiescafe.pk",
    full_name: "Test Customer",
    password: "test1234",
    user_id: userId,
    login_type: "web",
  });

  if (custErr) {
    console.error("⚠️  Customer creation skipped:", custErr.message);
  } else {
    console.log("✅ Test customer created (phone: 03001111111, pass: test1234)");
  }

  console.log("\n🎉 Seed complete! Reload your app to see the data.");
  console.log("   Store slug: foodies-cafe");
  console.log("   Theme color: #65B741 (green)");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
