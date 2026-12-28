import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool } from "@/lib/db";

// Люди, категории и текущие назначения
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const [users, categories, assignments] = await Promise.all([
      pool.query(
        `SELECT id, COALESCE(name, login) AS name FROM users ORDER BY name`,
      ),
      pool.query(`SELECT id, name FROM categories ORDER BY name`),
      pool.query(`SELECT category_id, user_id FROM category_assignments`),
    ]);
    return NextResponse.json({
      users: users.rows,
      categories: categories.rows,
      assignments: assignments.rows,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Не удалось загрузить назначения: " + e.message },
      { status: 500 },
    );
  }
}

// Переназначение: заменяем состав ответственных у категории целиком
export async function POST(req) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const category_id = Number(body.category_id);
    const user_ids = (body.user_ids || []).map(Number).filter(Boolean);

    if (!category_id) {
      return NextResponse.json(
        { error: "Выберите категорию" },
        { status: 400 },
      );
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `DELETE FROM category_assignments WHERE category_id = $1`,
        [category_id],
      );
      for (const uid of user_ids) {
        await client.query(
          `INSERT INTO category_assignments (category_id, user_id)
           VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [category_id, uid],
        );
      }
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }

    return NextResponse.json({ ok: true, assigned: user_ids.length });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Ошибка сохранения: " + e.message },
      { status: 500 },
    );
  }
}
