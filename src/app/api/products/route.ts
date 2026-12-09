import { NextResponse } from "next/server";
import { ensureProductsTable, pool, Product } from "@/lib/db";

export async function GET() {
  try {
    await ensureProductsTable();
    const result = await pool.query<Product>(
      "SELECT id, name, price, description, image_url, created_at FROM products ORDER BY id ASC;"
    );
    return NextResponse.json({ products: result.rows }, { status: 200 });
  } catch (error) {
    console.error("Error GET /api/products:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data produk dari database." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await ensureProductsTable();
    const body = await request.json();

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const imageUrl =
      typeof body.image_url === "string" && body.image_url.trim() !== ""
        ? body.image_url.trim()
        : null;
    const price = Number(body.price);

    if (!name) {
      return NextResponse.json(
        { error: "Nama produk wajib diisi." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(price) || price <= 0) {
      return NextResponse.json(
        { error: "Harga harus berupa angka bulat positif." },
        { status: 400 }
      );
    }

    const insertResult = await pool.query<Product>(
      `INSERT INTO products (name, price, description, image_url)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, price, description, image_url, created_at;`,
      [name, price, description || null, imageUrl]
    );

    return NextResponse.json(
      { product: insertResult.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error POST /api/products:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan produk baru ke database." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    await ensureProductsTable();
    const body = await request.json();

    const id = Number(body.id);
    const imageUrl =
      typeof body.image_url === "string" && body.image_url.trim() !== ""
        ? body.image_url.trim()
        : null;

    if (!Number.isInteger(id) || id <= 0 || !imageUrl) {
      return NextResponse.json(
        { error: "ID produk dan file foto wajib diisi." },
        { status: 400 }
      );
    }

    const updateResult = await pool.query<Product>(
      `UPDATE products
       SET image_url = $1
       WHERE id = $2
       RETURNING id, name, price, description, image_url, created_at;`,
      [imageUrl, id]
    );

    if (updateResult.rowCount === 0) {
      return NextResponse.json(
        { error: "Produk tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { product: updateResult.rows[0] },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error PATCH /api/products:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui foto produk." },
      { status: 500 }
    );
  }
}