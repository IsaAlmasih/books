import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { pool } from "@/lib/db";

// Установка остатка: создаёт корректирующую транзакцию на разницу
export async function POST(req) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = Number(body.id);
    const newBalance = Number(body.new_balance);

    if (!id || Number.isNaN(newBalance)) {
      return NextResponse.json(
        { error: "Нужны материал и новый остаток" },
        { status: 400 },
      );
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // текущий остаток по транзакциям
      const cur = await client.query(
        `SELECT COALESCE(SUM(CASE WHEN t.type = 'in' THEN t.qty
                                  WHEN t.type = 'out' THEN -t.qty END), 0) AS balance
           FROM transactions t
          WHERE t.material_id = $1`,
        [id],
      );
      const current = Number(cur.rows[0].balance) || 0;
      const diff = newBalance - current;

      // ничего не изменилось — просто выходим
      if (Math.abs(diff) < 1e-9) {
        await client.query("COMMIT");
        return NextResponse.json({ ok: true, balance: current });
      }

      const type = diff > 0 ? "in" : "out";
      await client.query(
        `INSERT INTO transactions (material_id, type, qty, date, comment, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          id,
          type,
          Math.abs(diff),
          new Date().toISOString().slice(0, 10),
          `Корректировка остатка: было ${current}, стало ${newBalance}`,
          session.id, // сверить с тем, как у тебя в других роутах
        ],
      );

      await client.query("COMMIT");
      return NextResponse.json({ ok: true, balance: newBalance });
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Не удалось изменить остаток: " + e.message },
      { status: 500 },
    );
  }
}
