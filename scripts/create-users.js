// Запуск: node scripts/create-users.js
// Добавляет пятерых пользователей с одинаковым паролем по умолчанию.
// Повторный запуск безопасен: существующие логины пропускаются.
require("dotenv").config({ path: ".env.local" });

const { DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD } = process.env;

if (!DB_HOST || !DB_NAME || !DB_USER || !DB_PASSWORD) {
  console.error(
    "Переменные DB_* не найдены. Проверь .env.local: есть ли там DB_PASSWORD",
  );
  process.exit(1);
}

const bcrypt = require("bcryptjs");
const { Pool } = require("pg");

const pool = new Pool({
  host: DB_HOST,
  port: DB_PORT,
  database: DB_NAME,
  user: DB_USER,
  password: DB_PASSWORD,
});

// Пароль по умолчанию для всех пятерых — потом каждый попросит свой
const DEFAULT_PASSWORD = "Qwerty2026";

const USERS = [
  { login: "anna", name: "Анна Смирнова", role: "user" },
  { login: "pavel", name: "Павел Орлов", role: "user" },
  { login: "maria", name: "Мария Кузнецова", role: "user" },
  { login: "sergey", name: "Сергей Гаврилов", role: "user" },
  { login: "olga", name: "Ольга Петрова", role: "user" },
];

async function main() {
  const hash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  for (const u of USERS) {
    const exists = await pool.query(`SELECT id FROM users WHERE login = $1`, [
      u.login,
    ]);
    if (exists.rows.length > 0) {
      console.log(`— ${u.login} уже есть, пропускаю`);
      continue;
    }
    await pool.query(
      `INSERT INTO users (login, password_hash, name, role)
       VALUES ($1, $2, $3, $4)`,
      [u.login, hash, u.name, u.role],
    );
    console.log(`+ ${u.name} (${u.login})`);
  }

  console.log(`\nПароль по умолчанию для всех: ${DEFAULT_PASSWORD}`);
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
