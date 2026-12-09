import { NextResponse } from "next/server";
import { checkDatabaseConnection } from "@/lib/db";


export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    await checkDatabaseConnection();
    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        timestamp,
      },
      { status: 200 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal terhubung ke database.";
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        timestamp,
        message,
      },
      { status: 500 }
    );
  }
}