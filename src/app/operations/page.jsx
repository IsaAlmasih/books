"use client";

import { useEffect, useState } from "react";
import styles from "./styles.module.css";

export default function OperationsPage() {
  const [categories, setCategories] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [form, setForm] = useState({
    type: "in",
    categoryId: "",
    materialId: "",
    qty: "",
    comment: "",
  });
  const [msg, setMsg] = useState(null);

  // ПОКА МОКИ — заменим на fetch('/api/categories') и '/api/materials?categoryId='
  useEffect(() => {
    setCategories([
      { id: 1, name: "Крепёж" },
      { id: 2, name: "Расходники" },
    ]);
  }, []);

  useEffect(() => {
    if (!form.categoryId) {
      setMaterials([]);
      return;
    }
    // МОК: потом /api/materials?categoryId=...
    setMaterials(
      form.categoryId === "1"
        ? [
            { id: 1, name: "Саморезы 3,5×35", unit: "шт" },
            { id: 2, name: "Дюбель-гвоздь 6×40", unit: "шт" },
          ]
        : [{ id: 4, name: "Перчатки х/б", unit: "пар" }],
    );
    setForm((f) => ({ ...f, materialId: "" }));
  }, [form.categoryId]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setMsg(null);
    // ПОКА МОК — потом POST /api/transactions
    setMsg({
      ok: true,
      text: `Записано: ${form.type === "in" ? "приход" : "расход"} ${form.qty} — ${form.comment || "без комментария"}`,
    });
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Новая операция</h1>

      <div className={styles.typeSwitch}>
        <button
          className={`${styles.typeBtn} ${form.type === "in" ? styles.typeActive : ""}`}
          onClick={() => setForm((f) => ({ ...f, type: "in" }))}
        >
          Приход
        </button>
        <button
          className={`${styles.typeBtn} ${form.type === "out" ? styles.typeActiveOut : ""}`}
          onClick={() => setForm((f) => ({ ...f, type: "out" }))}
        >
          Расход
        </button>
      </div>

      <form className={styles.form} onSubmit={submit}>
        <label>
          Категория
          <select value={form.categoryId} onChange={set("categoryId")} required>
            <option value="">— выберите —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Материал
          <select
            value={form.materialId}
            onChange={set("materialId")}
            required
            disabled={!form.categoryId}
          >
            <option value="">— выберите —</option>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Количество {materials.find((m) => m.id === +form.materialId)?.unit}
          <input
            type="number"
            step="0.001"
            min="0.001"
            value={form.qty}
            onChange={set("qty")}
            required
            placeholder="0"
          />
        </label>

        <label>
          Комментарий
          <input
            type="text"
            value={form.comment}
            onChange={set("comment")}
            placeholder="например: закупка в Леруа / выдано бригаде"
          />
        </label>

        {msg && (
          <div className={msg.ok ? styles.ok : styles.err}>{msg.text}</div>
        )}

        <button className={styles.submit}>Записать</button>
      </form>
    </div>
  );
}
