"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import styles from "./styles.module.css";

export default function MaterialsPage() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const load = useCallback(() => {
    fetch("/api/materials")
      .then(async (r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => setRows(d.rows || []))
      .catch(() => setError("Не удалось загрузить материалы"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Удаление материала (архивация с возможностью вернуть)
  async function handleArchive(m) {
    const toArchive = !m.is_archived;
    if (
      toArchive &&
      !confirm(
        "Удалить материал? Он пропадёт из списка, а историю приходов и расходов можно будет вернуть.",
      )
    ) {
      return;
    }
    setError(null);
    try {
      const r = await fetch("/api/materials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: m.id, archived: toArchive }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Ошибка сохранения");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const sidebar = (
    <>
      <aside
        className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ""}`}
      >
        <div className={styles.brand}>Учёт материалов</div>
        <nav className={styles.nav}>
          <Link
            href="/dashboard"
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

  return (
    <div className={styles.shell}>
      {sidebar}
      {burger}

      <div className={styles.main}>
        <div className={styles.page}>
          <h1 className={styles.title}>Материалы</h1>

          {error && <div className={styles.err}>{error}</div>}

          <div className={styles.toolbar}>
            <Link href="/materials/new" className={styles.add}>
              + Новый материал
            </Link>
          </div>

          <table className={styles.table}>
            <thead>
              <tr>
                <th>Название</th>
                <th>Категория</th>
                <th className={styles.num}>Ед.</th>
                <th className={styles.num}>Остаток</th>
                <th className={styles.num}>Мин.</th>
                <th className={styles.num}>Цена</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id}>
                  <td>{m.name}</td>
                  <td>{m.category_name || "—"}</td>
                  <td className={styles.num}>{m.unit || "—"}</td>
                  <td className={styles.num}>{Number(m.balance) || 0}</td>
                  <td className={styles.num}>{m.min_balance || "—"}</td>
                  <td className={styles.num}>{m.price ?? "—"}</td>
                  <td>
                    <button
                      className={styles.deleteBtn}
                      onClick={() => handleArchive(m)}
                    >
                      {m.is_archived ? "Восстановить" : "Удалить"}
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className={styles.empty}>
                    Материалов пока нет
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
