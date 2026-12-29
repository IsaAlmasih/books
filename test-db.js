const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: +(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

pool
  .query("SELECT COUNT(*) AS categories FROM categories")
  .then((r) => {
    console.log("Локальная база живая, категорий:", r.rows[0].categories);
    pool.end();
  })
  .catch((e) => {
    console.error("ОШИБКА:", e.message);
    pool.end();
  });
