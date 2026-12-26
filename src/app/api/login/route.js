import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { pool } from "@/lib/db"; // твой pg-pool, подключим на шаге БД
import { createSession } from "@/lib/auth";

export async function POST(req) {
  const { login, password } = await req.json();

  const { rows } = await pool.query(
    "SELECT id, password_hash, role FROM users WHERE login = $1",
    [login],
  );
  const user = rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return NextResponse.json(
      { error: "Неверный логин или пароль" },
      { status: 401 },
    );
  }

  await createSession(user.id, user.role);
  return NextResponse.json({ ok: true });
}
