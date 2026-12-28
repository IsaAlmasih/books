import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool } from "@/lib/db";

// Массовое назначение категории материалам (и переназначение)
export async function POST(req) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const ids = (body.ids || []).map(Number).filter(Boolean);
    const category_id =
      body.category_id === null || body.category_id === ""
        ? null
        : Number(body.category_id);

    if (!ids.length) {
      return NextResponse.json(
        { error: "Не выбраны материалы" },
        { status: 400 },
      );
    }

    // если категория указана — проверяем, что она существует
    if (category_id !== null) {
      const c = await pool.query(`SELECT id FROM categories WHERE id = $1`, [
        category_id,
      ]);
      if (c.rows.length === 0) {
        return NextResponse.json(
          { error: "Категория не найдена" },
          { status: 400 },
        );
      }
    }

    const res = await pool.query(
      `UPDATE materials SET category_id = $1 WHERE id = ANY($2::int[])`,
      [category_id, ids],
    );

    return NextResponse.json({ ok: true, updated: res.rowCount });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Ошибка назначения: " + e.message },
      { status: 500 },
    );
  }
}
