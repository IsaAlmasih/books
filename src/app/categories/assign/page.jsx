"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import styles from "../../materials/styles.module.css";


export default function CategoryAssignPage() {
  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState("");
  const [checked, setChecked] = useState({});
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const load = useCallback(() => {
    fetch("/api/materials")
      .then(async (r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        setRows(d.rows || []);
        setCategories(d.categories || []);
      })
      .catch(() => setError("Не удалось загрузить материалы"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // при выборе категории сразу отмечаем материалы, у которых она уже стоит
  function pickCategory(v) {
    setCategoryId(v);
    setSaved(false);
    const next = {};
    if (v) {
      rows.forEach((m) => {
        if (String(m.category_id) === v) next[m.id] = true;
      });
    }
    setChecked(next);
  }

  function toggle(id) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
    setSaved(false);
  }

  async function apply() {
    const ids = Object.keys(checked)
      .filter((k) => checked[k])
      .map(Number);
    if (!ids.length) {
      setError("Отметьте хотя бы один материал");
      return;
    }
    setError(null);
    try {
      const r = await fetch("/api/categories/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category_id: categoryId ? Number(categoryId) : null,
          ids,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Ошибка сохранения");
      setSaved(true);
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
            href="/categories/assign"
            className={styles.navItem}
            onClick={() => setMenuOpen(false)}
          >
            Назначение категорий
          </Link>
        </nav>
      </aside>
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
          <h1 className={styles.title}>Назначение категорий</h1>

          {error && <div className={styles.err}>{error}</div>}
          {saved && <div className={styles.ok}>Категория назначена</div>}

          <div className={styles.toolbar}>
            <select
              className={styles.select}
              value={categoryId}
              onChange={(e) => pickCategory(e.target.value)}
            >
              <option value="">— Без категории —</option>
              {categories.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
            <button className={styles.add} onClick={apply}>
              Применить к отмеченным
            </button>
          </div>

          <table className={styles.table}>
            <thead>
              <tr>
                <th></th>
                <th>Материал</th>
                <th>Текущая категория</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={!!checked[m.id]}
                      onChange={() => toggle(m.id)}
                    />
                  </td>
                  <td>{m.name}</td>
                  <td>{m.category_name || "—"}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={3} className={styles.empty}>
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
