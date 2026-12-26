import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const users = await pool.query(
    `SELECT id, COALESCE(name, login) AS name FROM users ORDER BY id`,
  );
  return NextResponse.json({ rows: users.rows });
}
