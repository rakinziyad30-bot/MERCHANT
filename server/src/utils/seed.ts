import bcrypt from "bcrypt";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "../config/database.js";

const CATEGORIES = [
  {
    name: "Apparel",
    slug: "apparel",
    description: "Minimalist everyday silhouettes and technical outerwear.",
    imageUrl:
      "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Footwear",
    slug: "footwear",
    description: "Architectural sneakers, leather boots, and studio mules.",
    imageUrl:
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Home & Objects",
    slug: "home-objects",
    description: "Sculptural ceramics, tactile textiles, and desk objects.",
    imageUrl:
      "https://images.unsplash.com/photo-1513519245088-029295025049?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Audio & Tech",
    slug: "audio-tech",
    description: "Precision industrial electronics and acoustic hardware.",
    imageUrl:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Accessories",
    slug: "accessories",
    description: "Carry goods, modular bags, and small leather essentials.",
    imageUrl:
      "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Wellness",
    slug: "wellness",
    description: "Botanical skincare, incense, and mindful daily rituals.",
    imageUrl:
      "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=900&q=80",
  },
];

async function upsertUser(
  fullName: string,
  email: string,
  password: string,
  role: "OWNER" | "CUSTOMER"
): Promise<number> {
  const [existing] = await db.query<RowDataPacket[]>(
    "SELECT id FROM users WHERE email = ? LIMIT 1",
    [email]
  );
  if (existing.length > 0) {
    return Number(existing[0].id);
  }
  const hash = await bcrypt.hash(password, 10);
  const [res] = await db.execute<ResultSetHeader>(
    "INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)",
    [fullName, email, hash, role]
  );
  return res.insertId;
}

async function seed() {
  console.log("[MERCHANT Seed] Starting database seed...");

  // 1. Seed Categories
  const categoryIds = new Map<string, number>();
  for (const cat of CATEGORIES) {
    await db.execute(
      `INSERT INTO categories (name, slug, description, image_url)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), image_url = VALUES(image_url)`,
      [cat.name, cat.slug, cat.description, cat.imageUrl]
    );
    const [rows] = await db.query<RowDataPacket[]>(
      "SELECT id FROM categories WHERE slug = ? LIMIT 1",
      [cat.slug]
    );
    categoryIds.set(cat.slug, Number(rows[0].id));
  }

  // 2. Seed Demo Accounts
  const ownerId = await upsertUser(
    "Elena Vance",
    "owner@merchant.demo",
    "Merchant123!",
    "OWNER"
  );
  await upsertUser(
    "Marcus Chen",
    "customer@merchant.demo",
    "Merchant123!",
    "CUSTOMER"
  );

  // 3. Seed Demo Stores
  const storesSeed = [
    {
      name: "Atelier Kanso",
      slug: "atelier-kanso",
      description:
        "Architectural wardrobe essentials crafted from Japanese organic cotton, heavyweight merino, and matte technical weaves.",
      logoUrl:
        "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=300&q=80",
      bannerUrl:
        "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=80",
    },
    {
      name: "Forma Objects",
      slug: "forma-objects",
      description:
        "Tactile living objects, raw stoneware ceramics, and precision acoustic instruments for quiet workspaces.",
      logoUrl:
        "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=300&q=80",
      bannerUrl:
        "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1400&q=80",
    },
    {
      name: "Nordic Loom",
      slug: "nordic-loom",
      description:
        "Independent footwear and modular carry studio built around durability, repairability, and clean lines.",
      logoUrl:
        "https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=300&q=80",
      bannerUrl:
        "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?auto=format&fit=crop&w=1400&q=80",
    },
  ];

  const storeIds = new Map<string, number>();
  for (const store of storesSeed) {
    const [existing] = await db.query<RowDataPacket[]>(
      "SELECT id FROM stores WHERE slug = ? LIMIT 1",
      [store.slug]
    );
    if (existing.length > 0) {
      storeIds.set(store.slug, Number(existing[0].id));
    } else {
      const [res] = await db.execute<ResultSetHeader>(
        `INSERT INTO stores (owner_id, name, slug, description, logo_url, banner_url, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [ownerId, store.name, store.slug, store.description, store.logoUrl, store.bannerUrl]
      );
      storeIds.set(store.slug, res.insertId);
    }
  }

  // 4. Seed Demo Products
  const productsSeed = [
    {
      storeSlug: "atelier-kanso",
      categorySlug: "apparel",
      name: "Heavyweight Boxy Overshirt",
      slug: "heavyweight-boxy-overshirt",
      description:
        "Cut from 420gsm Japanese organic cotton twill with concealed corozo buttons and architectural drop shoulders.",
      price: 165.0,
      stock: 24,
      imageUrl:
        "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80",
      isFeatured: true,
    },
    {
      storeSlug: "atelier-kanso",
      categorySlug: "apparel",
      name: "Merino Ribbed Mockneck",
      slug: "merino-ribbed-mockneck",
      description:
        "Fine-gauge Australian merino wool knit engineered for breathable layering across transitional weather.",
      price: 138.0,
      stock: 18,
      imageUrl:
        "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80",
      isFeatured: false,
    },
    {
      storeSlug: "atelier-kanso",
      categorySlug: "accessories",
      name: "Waxed Canvas Field Tote",
      slug: "waxed-canvas-field-tote",
      description:
        "Water-repellent 18oz dry-waxed canvas carryall with vegetable-tanned bridle straps and padded 16-inch sleeve.",
      price: 120.0,
      stock: 30,
      imageUrl:
        "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=80",
      isFeatured: true,
    },
    {
      storeSlug: "atelier-kanso",
      categorySlug: "apparel",
      name: "Pleated Wide Wool Trouser",
      slug: "pleated-wide-wool-trouser",
      description:
        "Relaxed tailored silhouette in cold-weather virgin wool flannel with internal drawstring waist.",
      price: 195.0,
      stock: 14,
      imageUrl:
        "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80",
      isFeatured: false,
    },
    {
      storeSlug: "forma-objects",
      categorySlug: "home-objects",
      name: "Hand-Thrown Stoneware Carafe",
      slug: "hand-thrown-stoneware-carafe",
      description:
        "Matte iron-speckled stoneware carafe fired in small batches, designed for pour-over service or floral stems.",
      price: 78.0,
      stock: 22,
      imageUrl:
        "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=900&q=80",
      isFeatured: true,
    },
    {
      storeSlug: "forma-objects",
      categorySlug: "audio-tech",
      name: "Reference Studio Headphones M1",
      slug: "reference-studio-headphones-m1",
      description:
        "CNC-milled anodized aluminum earcups with 45mm planar drivers and replaceable lambskin memory cushions.",
      price: 289.0,
      stock: 12,
      imageUrl:
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
      isFeatured: true,
    },
    {
      storeSlug: "forma-objects",
      categorySlug: "wellness",
      name: "Hinoki & Vetiver Room Mist",
      slug: "hinoki-vetiver-room-mist",
      description:
        "Distilled Japanese cypress, smoked vetiver root, and wild cedarwood housed in UV-protective amber glass.",
      price: 54.0,
      stock: 40,
      imageUrl:
        "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=900&q=80",
      isFeatured: false,
    },
    {
      storeSlug: "forma-objects",
      categorySlug: "home-objects",
      name: "Brushed Steel Desk Tray",
      slug: "brushed-steel-desk-tray",
      description:
        "Precision-bent 304 stainless steel valet tray with natural cork base liner to organize everyday tools.",
      price: 62.0,
      stock: 35,
      imageUrl:
        "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80",
      isFeatured: false,
    },
    {
      storeSlug: "nordic-loom",
      categorySlug: "footwear",
      name: "Mono Suede Court Trainer",
      slug: "mono-suede-court-trainer",
      description:
        "Italian calf suede upper stitched onto a custom recycled Vibram cupsole with tonal waxed cotton laces.",
      price: 215.0,
      stock: 16,
      imageUrl:
        "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80",
      isFeatured: true,
    },
    {
      storeSlug: "nordic-loom",
      categorySlug: "footwear",
      name: "Weatherproof Chelsea Boot",
      slug: "weatherproof-chelsea-boot",
      description:
        "Goodyear-welted full-grain matte leather boot built with storm-sealed elastic gussets and lugged traction.",
      price: 275.0,
      stock: 10,
      imageUrl:
        "https://images.unsplash.com/photo-1638247025967-b4e38f787b76?auto=format&fit=crop&w=900&q=80",
      isFeatured: true,
    },
    {
      storeSlug: "nordic-loom",
      categorySlug: "accessories",
      name: "Modular Ripstop Crossbody",
      slug: "modular-ripstop-crossbody",
      description:
        "Ultralight Cordura ripstop sling featuring magnetic Fidlock buckle and weather-sealed YKK AquaGuard zips.",
      price: 94.0,
      stock: 28,
      imageUrl:
        "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80",
      isFeatured: false,
    },
    {
      storeSlug: "nordic-loom",
      categorySlug: "audio-tech",
      name: "Minimalist Field Speaker",
      slug: "minimalist-field-speaker",
      description:
        "IP67-rated portable Bluetooth acoustic monitor with 20-hour battery life and tactile rotary volume dial.",
      price: 149.0,
      stock: 19,
      imageUrl:
        "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80",
      isFeatured: false,
    },
  ];

  for (const prod of productsSeed) {
    const storeId = storeIds.get(prod.storeSlug);
    const categoryId = categoryIds.get(prod.categorySlug) ?? null;
    if (!storeId) continue;

    await db.execute(
      `INSERT INTO products
        (store_id, category_id, name, slug, description, price, stock, status, image_url, is_featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
       ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        description = VALUES(description),
        price = VALUES(price),
        image_url = VALUES(image_url),
        is_featured = VALUES(is_featured)`,
      [
        storeId,
        categoryId,
        prod.name,
        prod.slug,
        prod.description,
        prod.price,
        prod.stock,
        prod.imageUrl,
        prod.isFeatured ? 1 : 0,
      ]
    );
  }

  console.log("[MERCHANT Seed] Completed successfully!");
  console.log("  Demo OWNER:    owner@merchant.demo / Merchant123!");
  console.log("  Demo CUSTOMER: customer@merchant.demo / Merchant123!");
  await db.end();
}

seed().catch(async (err) => {
  console.error("[MERCHANT Seed] Failed:", err);
  await db.end();
  process.exit(1);
});
