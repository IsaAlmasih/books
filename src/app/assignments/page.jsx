"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import styles from "../materials/styles.module.css";

export default function AssignmentsPage() {
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [categoryId, setCategoryId] = useState("");
  const [checked, setChecked] = useState({});
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const load = useCallback(() => {
    fetch("/api/assignments")
      .then(async (r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        setUsers(d.users || []);
        setCategories(d.categories || []);
        setAssignments(d.assignments || []);
      })
      .catch(() => setError("Не удалось загрузить назначения"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // при выборе категории отмечаем людей, уже назначенных на неё
  function pickCategory(v) {
    setCategoryId(v);
    setSaved(false);
    const next = {};
    if (v) {
      assignments.forEach((a) => {
        if (String(a.category_id) === v) next[a.user_id] = true;
      });
    }
    setChecked(next);
  }

  function toggle(id) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
    setSaved(false);
  }

  async function apply() {
    if (!categoryId) {
      setError("Сначала выберите категорию");
      return;
    }
    const user_ids = Object.keys(checked)
      .filter((k) => checked[k])
      .map(Number);
    setError(null);
    try {
      const r = await fetch("/api/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category_id: Number(categoryId), user_ids }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Ошибка сохранения");
      setSaved(true);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  // кто на какие категории назначен — для колонки-сводки
  const catsByUser = {};
  assignments.forEach((a) => {
    const c = categories.find((x) => x.id === a.category_id);
    if (c) {
      catsByUser[a.user_id] = catsByUser[a.user_id] || [];
      catsByUser[a.user_id].push(c.name);
    }
  });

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
          <h1 className={styles.title}>Назначения</h1>

          {error && <div className={styles.err}>{error}</div>}
          {saved && <div className={styles.ok}>Назначения сохранены</div>}

          <div className={styles.toolbar}>
            <select
              className={styles.select}
              value={categoryId}
              onChange={(e) => pickCategory(e.target.value)}
            >
              <option value="">— Выберите категорию —</option>
              {categories.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
            <button className={styles.add} onClick={apply}>
              Сохранить назначения
            </button>
          </div>

          <table className={styles.table}>
            <thead>
              <tr>
                <th></th>
                <th>Человек</th>
                <th>Отвечает за категории</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={!!checked[u.id]}
                      onChange={() => toggle(u.id)}
                    />
                  </td>
                  <td>{u.name || `Пользователь #${u.id}`}</td>
                  <td>{(catsByUser[u.id] || []).join(", ") || "—"}</td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={3} className={styles.empty}>
                    Пользователей нет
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
