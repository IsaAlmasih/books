import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req) {
  const session = await getSession();
  if (!session)
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const { type, materialId, qty, comment } = await req.json();

  if (!["in", "out"].includes(type)) {
    return NextResponse.json(
      { error: "Неверный тип операции" },
      { status: 400 },
    );
  }

  // Главная проверка прав: материал должен лежать в категории пользователя
  const access =
    session.role === "admin"
      ? { sql: "SELECT id FROM materials WHERE id = $1", args: [materialId] }
      : {
          sql: `SELECT m.id FROM materials m
              JOIN categories c ON c.id = m.category_id
              WHERE m.id = $1 AND c.owner_id = $2`,
          args: [materialId, session.uid],
        };

  const { rows } = await pool.query(access.sql, access.args);
  if (!rows[0])
    return NextResponse.json(
      { error: "Нет доступа к этому материалу" },
      { status: 403 },
    );

  await pool.query(
    `INSERT INTO transactions (material_id, type, qty, created_by, comment)
     VALUES ($1, $2, $3, $4, $5)`,
    [materialId, type, qty, session.uid, comment || null],
  );

  return NextResponse.json({ ok: true });
}
