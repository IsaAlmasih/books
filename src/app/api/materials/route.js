import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool } from "@/lib/db";

// Список материалов + категории для селекта формы
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const [rows, cats] = await Promise.all([
    pool.query(`SELECT * FROM materials ORDER BY id DESC`),
    pool.query(`SELECT id, name FROM categories ORDER BY name`),
  ]);

  return NextResponse.json({ rows: rows.rows, categories: cats.rows });
}

// Создание материала (+ опциональный начальный приход)
export async function POST(req) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const name = (body.name || "").trim();
  const category_id = Number(body.category_id);
  const unit = (body.unit || "шт").trim();
  const min_balance = Number(body.min_balance) || 0;
  const price =
    body.price === "" || body.price == null ? null : Number(body.price);
  const initialQty =
    body.initial_qty === "" || body.initial_qty == null
      ? 0
      : Number(body.initial_qty);

  if (!name) {
    return NextResponse.json({ error: "Укажите название" }, { status: 400 });
  }
  if (!category_id) {
    return NextResponse.json({ error: "Выберите категорию" }, { status: 400 });
  }
  if (initialQty < 0) {
    return NextResponse.json(
      { error: "Начальный остаток не может быть отрицательным" },
      { status: 400 },
    );
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Защита от дублей: материал с таким именем уже есть?
    const dup = await client.query(
      `SELECT id FROM materials WHERE lower(name) = lower($1) LIMIT 1`,
      [name],
    );
    if (dup.rows.length > 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "Материал с таким названием уже есть" },
        { status: 409 },
      );
    }

    const res = await client.query(
      `INSERT INTO materials (name, category_id, unit, min_balance, price)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [name, category_id, unit, min_balance, price],
    );
    const materialId = res.rows[0].id;

    if (initialQty > 0) {
      await client.query(
        `INSERT INTO transactions (material_id, type, qty, unit_price, created_by)
         VALUES ($1, 'in', $2, $3, $4)`,
        [materialId, initialQty, price, session.userId ?? 1],
      );
    }

    await client.query("COMMIT");
    return NextResponse.json({ ok: true, id: materialId }, { status: 201 });
  } catch (e) {
    await client.query("ROLLBACK");
    console.error(e);
    return NextResponse.json({ error: "Ошибка сохранения" }, { status: 500 });
  } finally {
    client.release();
  }
}
