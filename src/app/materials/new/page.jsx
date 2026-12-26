"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./styles.module.css";

const UNITS = ["шт", "л", "кг", "м", "м²", "упак"];

export default function NewMaterialPage() {
  const router = useRouter();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    name: "",
    category_id: "",
    unit: "шт",
    min_balance: "",
    price: "",
    initial_qty: "",
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/materials")
      .then(async (r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => setCategories(d.categories || []))
      .catch(() => setError("Не удалось загрузить категории"));
  }, []);

  const set = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const r = await fetch("/api/materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Ошибка сохранения");
      router.push("/dashboard");
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Новый материал</h1>

      {error && <div className={styles.err}>{error}</div>}

      <form className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.label}>
          Название
          <input
            className={styles.input}
            value={form.name}
            onChange={set("name")}
            placeholder="Например: Саморез 4x50"
            required
          />
        </label>

        <label className={styles.label}>
          Категория
          <select
            className={styles.input}
            value={form.category_id}
            onChange={set("category_id")}
            required
          >
            <option value="">— выберите —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <div className={styles.row}>
          <label className={styles.label}>
            Единица
            <select
              className={styles.input}
              value={form.unit}
              onChange={set("unit")}
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.label}>
            Минимум
            <input
              className={styles.input}
              type="number"
              min="0"
              step="any"
              value={form.min_balance}
              onChange={set("min_balance")}
              placeholder="0"
            />
          </label>
        </div>

        <div className={styles.row}>
          <label className={styles.label}>
            Цена за единицу
            <input
              className={styles.input}
              type="number"
              min="0"
              step="any"
              value={form.price}
              onChange={set("price")}
              placeholder="0"
            />
          </label>

          <label className={styles.label}>
            Начальный остаток
            <input
              className={styles.input}
              type="number"
              min="0"
              step="any"
              value={form.initial_qty}
              onChange={set("initial_qty")}
              placeholder="0"
            />
          </label>
        </div>

        <button className={styles.submit} disabled={saving}>
          {saving ? "Сохраняю…" : "Добавить материал"}
        </button>
      </form>
    </div>
  );
}
