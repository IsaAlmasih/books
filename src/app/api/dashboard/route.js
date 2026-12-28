import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const [rows, cats] = await Promise.all([
    pool.query(
      `SELECT m.id, m.name, m.unit, m.min_balance, m.price,
              m.is_archived,
              c.name AS category_name,
              COALESCE(SUM(CASE WHEN t.type = 'in' THEN t.qty
                                WHEN t.type = 'out' THEN -t.qty END), 0) AS balance
       FROM materials m
       LEFT JOIN categories c ON c.id = m.category_id
       LEFT JOIN transactions t ON t.material_id = m.id
       WHERE NOT m.is_archived
       GROUP BY m.id, c.name
       ORDER BY m.id DESC`,
    ),
    pool.query(`SELECT * FROM categories ORDER BY name`),
  ]);

  return NextResponse.json({ rows: rows.rows, categories: cats.rows });
}
