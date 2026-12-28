import { Pool } from "pg";
console.log(
  "[db-check] DATABASE_URL:",
  process.env.DATABASE_URL ? "ЕСТЬ" : "НЕТ",
);


const connectionString = process.env.DATABASE_URL;

export const pool = connectionString
  ? new Pool({ connectionString, max: 10 })
  : new Pool({
      // запасной вариант для локальной работы: берёт старые DB_* из .env.local
      host: process.env.DB_HOST || "localhost",
      port: +(process.env.DB_PORT || 5432),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      max: 10,
    });

// Быстрая проверка при старте: node -r dotenv/config src/lib/db-check.js
// (или просто выполни запрос вручную после запуска)
