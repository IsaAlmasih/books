"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "./styles.module.css";

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState("all");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetch("/api/dashboard")
      .then(async (r) => {
        if (!r.ok) throw new Error("Ошибка загрузки");
        return r.json();
      })
      .then(setData)
      .catch(() =>
        setError(
          "Не удалось загрузить данные. Проверь, что сервер БД запущен.",
        ),
      );
  }, []);

  const sidebar = (
    <>
      <aside
        className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ""}`}
      >
        <div className={styles.brand}>Учёт материалов</div>
        <nav className={styles.nav}>
          <Link
            href="/"
            className={styles.navItem}
            onClick={() => setMenuOpen(false)}
          >
            Главная
          </Link>
          <Link
            href="/materials"
            className={styles.navItem}
            onClick={() => setMenuOpen(false)}
          >
            Материалы
          </Link>
          <Link
            href="/categories"
            className={styles.navItem}
            onClick={() => setMenuOpen(false)}
          >
            Категории
          </Link>
          <Link
            href="/assignments"
            className={styles.navItem}
            onClick={() => setMenuOpen(false)}
          >
            Назначения
          </Link>
        </nav>
      </aside>
      {/* подложка под выдвижное меню: тап — закрыть */}
      <div
        className={`${styles.overlay} ${menuOpen ? styles.overlayOpen : ""}`}
        onClick={() => setMenuOpen(false)}
      />
    </>
  );

  const burger = (
    <button
      className={styles.burger}
      onClick={() => setMenuOpen((v) => !v)}
      aria-label="Меню"
    >
      <span />
      <span />
      <span />
    </button>
  );

  if (error)
    return (
      <div className={styles.shell}>
        {sidebar}
        {burger}
        <div className={styles.main}>
          <div className={styles.err}>{error}</div>
        </div>
      </div>
    );

  if (!data)
    return (
      <div className={styles.shell}>
        {sidebar}
        {burger}
        <div className={styles.main}>
          <div className={styles.empty}>Загрузка…</div>
        </div>
      </div>
    );

  const rows = data.rows
    .filter((m) => category === "all" || m.category_name === category)
    .map((m) => ({
      ...m,
      balance: Number(m.balance),
      min: Number(m.min_balance),
      isLow: Number(m.balance) < Number(m.min_balance),
      isNegative: Number(m.balance) < 0,
    }))
    .sort((a, b) => a.balance - b.balance);

  const categories = ["all", ...data.categories.map((c) => c.name)];
  const lowCount = rows.filter((r) => r.isLow).length;

  const badge = (r) =>
    r.isNegative ? (
      <span className={`${styles.badge} ${styles.badgeDanger}`}>в минус</span>
    ) : r.isLow ? (
      <span className={`${styles.badge} ${styles.badgeWarn}`}>
        ниже минимума
      </span>
    ) : (
      <span className={`${styles.badge} ${styles.badgeOk}`}>в наличии</span>
    );

  return (
    <div className={styles.shell}>
      {sidebar}
      {burger}

      <div className={styles.main}>
        <div className={styles.page}>
          <header className={styles.header}>
            <h1 className={styles.title}>Остатки материалов</h1>
            <div className={styles.filters}>
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`${styles.chip} ${category === c ? styles.chipActive : ""}`}
                >
                  {c === "all" ? "Все категории" : c}
                </button>
              ))}
            </div>
          </header>

          {lowCount > 0 && (
            <div className={styles.alert}>
              Внимание: {lowCount} позиц. ниже минимума — пора оприходовать
              закупку
            </div>
          )}

          {/* Десктоп: таблица */}
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Материал</th>
                <th>Категория</th>
                <th className={styles.num}>Остаток</th>
                <th className={styles.num}>Минимум</th>
                <th>Статус</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className={r.isNegative ? styles.rowNegative : ""}
                >
                  <td className={styles.name}>{r.name}</td>
                  <td>{r.category_name}</td>
                  <td
                    className={`${styles.num} ${r.isNegative ? styles.negative : ""}`}
                  >
                    {r.balance} {r.unit}
                  </td>
                  <td className={styles.num}>
                    {r.min} {r.unit}
                  </td>
                  <td>{badge(r)}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className={styles.empty}>
                    Материалов пока нет
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Мобильные: карточки */}
          <div className={styles.cards}>
            {rows.map((r) => (
              <div
                key={r.id}
                className={`${styles.card} ${r.isNegative ? styles.cardNegative : ""}`}
              >
                <div className={styles.cardTop}>
                  <span className={styles.cardName}>{r.name}</span>
                  {badge(r)}
                </div>
                <div className={styles.cardRow}>
                  <span className={styles.cardLabel}>Категория</span>
                  <span>{r.category_name}</span>
                </div>
                <div className={styles.cardRow}>
                  <span className={styles.cardLabel}>Остаток</span>
                  <span className={r.isNegative ? styles.negative : ""}>
                    {r.balance} {r.unit}
                  </span>
                </div>
                <div className={styles.cardRow}>
                  <span className={styles.cardLabel}>Минимум</span>
                  <span>
                    {r.min} {r.unit}
                  </span>
                </div>
              </div>
            ))}
            {rows.length === 0 && (
              <div className={styles.empty}>Материалов пока нет</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
