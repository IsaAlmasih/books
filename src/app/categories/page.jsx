"use client";

import { useEffect, useState, useCallback } from "react";
import styles from "./styles.module.css";

export default function CategoriesPage() {
  const [rows, setRows] = useState([]);
  const [users, setUsers] = useState([]);
  const [name, setName] = useState("");
  const [assign, setAssign] = useState({ category_id: "", responsible_id: "" });
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [assigning, setAssigning] = useState(false);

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
    fetch("/api/users")
      .then(async (r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => setUsers(d.rows || []))
      .catch(() => {});
  }, [load]);

  async function handleAddCategory(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const r = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Ошибка сохранения");
      setName("");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleAssign(e) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setAssigning(true);
    try {
      const r = await fetch("/api/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(assign),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Ошибка сохранения");
      load();
      const cat = rows.find((c) => String(c.id) === String(assign.category_id));
      const who = users.find(
        (u) => String(u.id) === String(assign.responsible_id),
      );
      setNotice(
        who
          ? `Ответственный за «${cat?.name}» — ${who.name}`
          : `С категории «${cat?.name}» ответственный снят`,
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setAssigning(false);
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Категории</h1>

      {error && <div className={styles.err}>{error}</div>}
      {notice && <div className={styles.notice}>{notice}</div>}

      <form className={styles.form} onSubmit={handleAddCategory}>
        <input
          className={styles.input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Например: Крепёж"
          required
        />
        <button className={styles.submit} disabled={saving}>
          {saving ? "Добавляю…" : "Добавить"}
        </button>
      </form>

      <form className={styles.form} onSubmit={handleAssign}>
        <select
          className={styles.input}
          value={assign.category_id}
          onChange={(e) =>
            setAssign((f) => ({ ...f, category_id: e.target.value }))
          }
          required
        >
          <option value="">— категория —</option>
          {rows.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className={styles.input}
          value={assign.responsible_id}
          onChange={(e) =>
            setAssign((f) => ({ ...f, responsible_id: e.target.value }))
          }
        >
          <option value="">— без ответственного —</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        <button className={styles.submit} disabled={assigning}>
          {assigning ? "Назначаю…" : "Назначить"}
        </button>
      </form>

      <table className={styles.table}>
        <thead>
          <tr>
            <th>Название</th>
            <th>Ответственный</th>
            <th className={styles.num}>Материалов</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td>
              <td>{c.responsible_name || "—"}</td>
              <td className={styles.num}>{c.materials_count}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={3} className={styles.empty}>
                Категорий пока нет
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
