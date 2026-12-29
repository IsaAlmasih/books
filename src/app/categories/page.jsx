"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import styles from "./styles.module.css";

export default function CategoriesPage() {
  const [rows, setRows] = useState([]);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const load = useCallback(() => {
    fetch("/api/categories")
      .then(async (r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => setRows(d.rows || []))
      .catch(() => setError("Не удалось загрузить категории"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAddCategory(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const r = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, comment }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Ошибка сохранения");
      setName("");
      setComment("");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (
      !confirm("Удалить категорию? Материалы из неё останутся без категории.")
    )
      return;
    setError(null);
    try {
      const r = await fetch(`/api/categories?id=${id}`, { method: "DELETE" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Ошибка удаления");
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
          <h1 className={styles.title}>Категории</h1>
          <p className={styles.subtitle}>Добавьте категорию для материалов.</p>

          {error && <div className={styles.err}>{error}</div>}

          <form className={styles.form} onSubmit={handleAddCategory}>
            <input
              className={styles.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Клининг"
              required
            />
            <input
              className={styles.input}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Комментарий (необязательно)"
            />
            <button className={styles.submit} disabled={saving}>
              {saving ? "Добавляю…" : "Добавить"}
            </button>
          </form>

          <table className={styles.table}>
            <thead>
              <tr>
                <th>Название</th>
                <th>Комментарий</th>
                <th className={styles.num}>Материалов</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.comment || "—"}</td>
                  <td className={styles.num}>{c.materials_count}</td>
                  <td>
                    <button
                      className={styles.deleteBtn}
                      onClick={() => handleDelete(c.id)}
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={4} className={styles.empty}>
                    Категорий пока нет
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
