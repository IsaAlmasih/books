import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool } from "@/lib/db";

// Список материалов (обычный или архивный) + категории для формы
export async function GET(req) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const archived = searchParams.get("archived") === "1";
    const archFilter = archived ? "m.is_archived = true" : "NOT m.is_archived";

    const [materials, categories] = await Promise.all([
      pool.query(
        `SELECT m.id, m.name, m.unit, m.price,
                m.category_id, m.is_archived, m.archived_at,
                c.name AS category_name,
                COALESCE(SUM(CASE WHEN t.type = 'in' THEN t.qty
                                  WHEN t.type = 'out' THEN -t.qty END), 0) AS balance
           FROM materials m
           LEFT JOIN categories c ON c.id = m.category_id
           LEFT JOIN transactions t ON t.material_id = m.id
          WHERE ${archFilter}
          GROUP BY m.id, c.name
          ORDER BY m.name`,
      ),
      pool.query(`SELECT id, name FROM categories ORDER BY name`),
    ]);
    return NextResponse.json({
      rows: materials.rows,
      categories: categories.rows,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Не удалось загрузить материалы: " + e.message },
      { status: 500 },
    );
  }
}

// Создание материала (+ начальный приход с датой)
export async function POST(req) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = (body.name || "").trim();
    const category_id = Number(body.category_id);
    const qty = Number(body.qty) || 0;
    const price = Number(body.price) || 0;
    // если дату не передали — считаем приход сегодняшним
    const tDate = body.date || new Date().toISOString().slice(0, 10);

    if (!name || !category_id) {
      return NextResponse.json(
        { error: "Название и категория обязательны" },
        { status: 400 },
      );
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const res = await client.query(
        `INSERT INTO materials (name, category_id, unit, price)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [name, category_id, body.unit || "шт", price],
      );
      const materialId = res.rows[0].id;

      if (qty > 0) {
        await client.query(
          `INSERT INTO transactions (material_id, type, qty, price, date, created_by)
           VALUES ($1, 'in', $2, $3, $4, $5)`,
          [materialId, qty, price, tDate, session.id],
        );
      }

      await client.query("COMMIT");
      return NextResponse.json({ ok: true, id: materialId }, { status: 201 });
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Не удалось сохранить материал: " + e.message },
      { status: 500 },
    );
  }
}

// Отправка в архив и возврат из архива
export async function PATCH(req) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!id) {
      return NextResponse.json(
        { error: "Не указан материал" },
        { status: 400 },
      );
    }

    const toArchive = body.archived !== false;
    const res = await pool.query(
      `UPDATE materials
          SET is_archived = $1,
              archived_at = CASE WHEN $1 THEN now() ELSE NULL END
        WHERE id = $2
        RETURNING id, archived_at`,
      [toArchive, id],
    );
    if (res.rows.length === 0) {
      return NextResponse.json(
        { error: "Материал не найден" },
        { status: 404 },
      );
    }
    return NextResponse.json({
      ok: true,
      archived_at: res.rows[0].archived_at,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Ошибка сохранения: " + e.message },
      { status: 500 },
    );
  }
}

// Жёсткое удаление (на крайний случай — стирает и историю транзакций)
export async function DELETE(req) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));

  if (!id) {
    return NextResponse.json({ error: "Не указан материал" }, { status: 400 });
  }

  try {
    await pool.query(`DELETE FROM transactions WHERE material_id = $1`, [id]);
    const res = await pool.query(
      `DELETE FROM materials WHERE id = $1 RETURNING id`,
      [id],
    );
    if (res.rows.length === 0) {
      return NextResponse.json(
        { error: "Материал не найден" },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Ошибка удаления: " + e.message },
      { status: 500 },
    );
  }
}
