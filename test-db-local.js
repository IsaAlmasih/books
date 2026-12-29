const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: +(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

pool
  .query("SELECT id, login FROM users ORDER BY id")
  .then((r) => {
    if (r.rows.length === 0) {
      console.log("Пользователей в локальной базе НЕТ");
    } else {
      console.log(r.rows.map((x) => `${x.id}: ${x.login}`).join("\n"));
    }
    pool.end();
  })
  .catch((e) => {
    console.error("ОШИБКА:", e.message);
    pool.end();
  });
