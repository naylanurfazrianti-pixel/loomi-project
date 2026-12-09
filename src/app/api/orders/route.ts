import { NextResponse } from "next/server";
import { ensureProductsTable, Order, OrderItem, pool } from "@/lib/db";

function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `LM-${y}${m}${d}-${rand}`;
}

export async function GET() {
  try {
    await ensureProductsTable();
    const result = await pool.query<Order>(
      "SELECT id, order_number, customer_name, customer_contact, customer_address, payment_method, items_json, total_amount, notes, created_at FROM orders ORDER BY id DESC;"
    );
    return NextResponse.json({ orders: result.rows }, { status: 200 });
  } catch (error) {
    console.error("Error GET /api/orders:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data pesanan." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await ensureProductsTable();
    const body = await request.json();

    const customerName =
      typeof body.customer_name === "string" ? body.customer_name.trim() : "";
    const customerContact =
      typeof body.customer_contact === "string"
        ? body.customer_contact.trim()
        : "";
    const customerAddress =
      typeof body.customer_address === "string"
        ? body.customer_address.trim()
        : "";
    const paymentMethod =
      typeof body.payment_method === "string"
        ? body.payment_method.trim()
        : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    const items: OrderItem[] = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerContact || !customerAddress || !paymentMethod) {
      return NextResponse.json(
        {
          error:
            "Nama, kontak, alamat pengiriman, dan metode pembayaran wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        { error: "Keranjang / daftar pesanan masih kosong." },
        { status: 400 }
      );
    }

    const totalAmount = items.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    );
    const orderNumber = generateOrderNumber();

    const insertResult = await pool.query<Order>(
      `INSERT INTO orders (order_number, customer_name, customer_contact, customer_address, payment_method, items_json, total_amount, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, order_number, customer_name, customer_contact, customer_address, payment_method, items_json, total_amount, notes, created_at;`,
      [
        orderNumber,
        customerName,
        customerContact,
        customerAddress,
        paymentMethod,
        JSON.stringify(items),
        totalAmount,
        notes || null,
      ]
    );

    return NextResponse.json({ order: insertResult.rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Error POST /api/orders:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan pesanan ke database." },
      { status: 500 }
    );
  }
}