import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool } from "@/lib/db";

// Список категорий: сколько материалов и кто ответственный
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const cats = await pool.query(
    `SELECT c.*, COUNT(m.id) AS materials_count,
            COALESCE(u.name, u.login) AS responsible_name
     FROM categories c
     LEFT JOIN materials m ON m.category_id = c.id
     LEFT JOIN users u ON u.id = c.responsible_id
     GROUP BY c.id, u.name, u.login
     ORDER BY c.name`,
  );
  return NextResponse.json({ rows: cats.rows });
}

// Создание категории
export async function POST(req) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const name = (body.name || "").trim();
  const comment = (body.comment || "").trim() || null;

  if (!name) {
    return NextResponse.json({ error: "Укажите название" }, { status: 400 });
  }

  try {
    const res = await pool.query(
      `INSERT INTO categories (name, comment, owner_id) VALUES ($1, $2, $3) RETURNING id`,
      [name, comment, session.uid],
    );
    return NextResponse.json({ ok: true, id: res.rows[0].id }, { status: 201 });
  } catch (e) {
    // 23505 — unique constraint: категория с таким именем уже есть
    if (e.code === "23505") {
      return NextResponse.json(
        { error: "Категория с таким названием уже есть" },
        { status: 409 },
      );
    }
    console.error(e);
    return NextResponse.json({ error: "Ошибка сохранения" }, { status: 500 });
  }
}

// Назначение ответственного за категорию
export async function PATCH(req) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const category_id = Number(body.category_id);
  // пустая строка в селекте = снять ответственного
  const responsible_id =
    body.responsible_id === "" || body.responsible_id == null
      ? null
      : Number(body.responsible_id);

  if (!category_id) {
    return NextResponse.json({ error: "Выберите категорию" }, { status: 400 });
  }

  try {
    const res = await pool.query(
      `UPDATE categories SET responsible_id = $1 WHERE id = $2 RETURNING id`,
      [responsible_id, category_id],
    );
    if (res.rows.length === 0) {
      return NextResponse.json(
        { error: "Категория не найдена" },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Ошибка сохранения" }, { status: 500 });
  }
}

// Удаление категории; материалы остаются без категории
export async function DELETE(req) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));

  if (!id) {
    return NextResponse.json(
      { error: "Не указана категория" },
      { status: 400 },
    );
  }

  try {
    // сначала отвязываем материалы: category_id = NULL
    await pool.query(
      `UPDATE materials SET category_id = NULL WHERE category_id = $1`,
      [id],
    );
    const res = await pool.query(
      `DELETE FROM categories WHERE id = $1 RETURNING id`,
      [id],
    );
    if (res.rows.length === 0) {
      return NextResponse.json(
        { error: "Категория не найдена" },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Ошибка удаления" }, { status: 500 });
  }
}
