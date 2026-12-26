// Запуск: node scripts/create-admin.js <логин> <пароль> "Имя"
// Создаёт или обновляет админа: пароль и имя по переданным аргументам.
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

const [login, password, name] = process.argv.slice(2);
if (!login || !password || !name) {
  console.error(
    'Использование: node scripts/create-admin.js <логин> <пароль> "Имя"',
  );
  process.exit(1);
}

(async () => {
  const pool = new Pool({
    host: DB_HOST,
    port: DB_PORT,
    database: DB_NAME,
    user: DB_USER,
    password: DB_PASSWORD,
  });

  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (login, password_hash, name, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (login) DO UPDATE SET password_hash = $2, name = $3, role = 'admin'
     RETURNING id, login, name, role`,
    [login, hash, name],
  );

  console.log("Готово:", rows[0]);
  await pool.end();
})();
