const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: +(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

(async () => {
  const u = await pool.query("SELECT id, login, role FROM users ORDER BY id");
  console.log(
    "ПОЛЬЗОВАТЕЛИ (" + u.rows.length + "):",
    u.rows.map((r) => r.login).join(", "),
  );

  const c = await pool.query(
    "SELECT id, name, description FROM categories ORDER BY id",
  );
  console.log("КАТЕГОРИИ (" + c.rows.length + "):");
  c.rows.forEach((r) =>
    console.log(`  - ${r.name} | описание: ${r.description ? "есть" : "НЕТ"}`),
  );

  const a = await pool.query(
    `SELECT u.login, c.name AS category
     FROM category_assignments ca
     JOIN users u ON u.id = ca.user_id
     JOIN categories c ON c.id = ca.category_id
     ORDER BY u.login`,
  );
  console.log("НАЗНАЧЕНИЯ (" + a.rows.length + "):");
  a.rows.forEach((r) => console.log(`  - ${r.login} → ${r.category}`));

  await pool.end();
})().catch((e) => {
  console.error("ОШИБКА:", e.message);
  process.exit(1);
});
