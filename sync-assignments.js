const { Pool } = require("pg");

console.log("Скрипт запущен");

const source = new Pool({
  connectionString: process.env.SERVER_DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const target = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: +(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function main() {
  const { rows } = await source.query(
    `SELECT u.login, c.name AS category
     FROM category_assignments ca
     JOIN users u ON u.id = ca.user_id
     JOIN categories c ON c.id = ca.category_id`,
  );
  console.log(`На сервере назначений: ${rows.length}`);

  let ok = 0,
    skipped = 0;
  for (const r of rows) {
    const u = await target.query("SELECT id FROM users WHERE login = $1", [
      r.login,
    ]);
    const c = await target.query("SELECT id FROM categories WHERE name = $1", [
      r.category,
    ]);
    if (u.rows.length === 0 || c.rows.length === 0) {
      console.log(`ПРОПУСК: ${r.login} → ${r.category} (не найдено локально)`);
      skipped++;
      continue;
    }
    await target.query(
      `INSERT INTO category_assignments (user_id, category_id)
       VALUES ($1, $2) ON CONFLICT (user_id, category_id) DO NOTHING`,
      [u.rows[0].id, c.rows[0].id],
    );
    ok++;
  }
  console.log(`Перенесено: ${ok}, пропущено: ${skipped}`);
}

main()
  .then(() => Promise.all([source.end(), target.end()]))
  .catch((e) => {
    console.error("ОШИБКА:", e.message);
    process.exit(1);
  });
