import { Pool } from "pg";

export interface Product {
  id: number;
  name: string;
  price: number;
  description: string | null;
  image_url: string | null;
  created_at: string;
}

export interface OrderItem {
  product_id: number;
  name: string;
  variant: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_contact: string;
  customer_address: string;
  payment_method: string;
  items_json: string;
  total_amount: number;
  notes: string | null;
  created_at: string;
}

const connectionString =
  process.env.DATABASE_URL || process.env.POSTGRES_URL;

const globalForPg = globalThis as unknown as {
  pgPool?: Pool;
};

function createPool(): Pool {
  if (!connectionString) {
    throw new Error("DATABASE_URL tidak ditemukan di environment variable.");
  }

  const useSsl =
    connectionString.includes("sslmode=require") ||
    connectionString.includes("neon.tech") ||
    connectionString.includes("supabase.co") ||
    process.env.NODE_ENV === "production";

  return new Pool({
    connectionString,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
  });
}

export const pool = globalForPg.pgPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalForPg.pgPool = pool;
}

const INITIAL_PRODUCTS: Array<{
  name: string;
  price: number;
  description: string;
  image_url: string | null;
}> = [
  {
    name: "Pin CORTIS Edition",
    price: 13000,
    description:
      "Pin custom bertema CORTIS ukuran 44mm dengan finishing glossy, cocok untuk totebag atau pouch.",
    image_url: null,
  },
  {
    name: "Pin SEVENTEEN Carat Vibe",
    price: 13000,
    description:
      "Pin desain SEVENTEEN ukuran 44mm/58mm, cetak tajam dengan warna cerah dan peniti kuat.",
    image_url: null,
  },
  {
    name: "Pin BTS Member Series",
    price: 13000,
    description:
      "Pin custom bertema BTS untuk koleksi harian maupun perlengkapan nonton konser.",
    image_url: null,
  },
  {
    name: "Pin TXT Star Concept",
    price: 13000,
    description:
      "Pin ilustrasi bertema TXT ukuran 44mm dengan permukaan halus dan tahan pudar.",
    image_url: null,
  },
  {
    name: "Custom Pin Badge (Desain Bebas)",
    price: 13500,
    description:
      "Bisa custom pin badge pakai foto bias, ilustrasi sendiri, atau logo event ukuran 44mm & 58mm.",
    image_url: null,
  },
];

let initPromise: Promise<void> | null = null;

export async function ensureProductsTable(): Promise<void> {
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS products (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          price INTEGER NOT NULL,
          description TEXT,
          image_url TEXT,
          created_at TIMESTAMP DEFAULT NOW()
        );
      `);

      await pool.query(`
        ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS orders (
          id SERIAL PRIMARY KEY,
          order_number VARCHAR(100) NOT NULL DEFAULT '',
          customer_name VARCHAR(255) NOT NULL,
          customer_contact VARCHAR(255) NOT NULL,
          customer_address TEXT NOT NULL DEFAULT '',
          payment_method VARCHAR(100) NOT NULL,
          items_json TEXT NOT NULL,
          total_amount INTEGER NOT NULL,
          notes TEXT,
          created_at TIMESTAMP DEFAULT NOW()
        );
      `);

      await pool.query(`
        ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_number VARCHAR(100) NOT NULL DEFAULT '';
      `);
      await pool.query(`
        ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_address TEXT NOT NULL DEFAULT '';
      `);

      const countResult = await pool.query<{ count: string }>(
        "SELECT COUNT(*)::text AS count FROM products;"
      );
      const currentCount = parseInt(countResult.rows[0]?.count ?? "0", 10);

      if (currentCount === 0) {
        for (const item of INITIAL_PRODUCTS) {
          await pool.query(
            `INSERT INTO products (name, price, description, image_url) VALUES ($1, $2, $3, $4);`,
            [item.name, item.price, item.description, item.image_url]
          );
        }
      }
    } catch (error) {
      initPromise = null;
      throw error;
    }
  })();

  return initPromise;
}

export async function checkDatabaseConnection(): Promise<void> {
  await pool.query("SELECT 1;");
}