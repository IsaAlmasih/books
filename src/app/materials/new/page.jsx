"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
// общие стили сайдбара и каркаса лежат в materials/styles.module.css
import shellStyles from "../styles.module.css";
// локальные стили формы — в своей папке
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
  const [menuOpen, setMenuOpen] = useState(false);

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

  const sidebar = (
    <>
      <aside
        className={`${shellStyles.sidebar} ${
          menuOpen ? shellStyles.sidebarOpen : ""
        }`}
      >
        <div className={shellStyles.brand}>Учёт материалов</div>
        <nav className={shellStyles.nav}>
          <Link
            href="/dashboard"
            className={shellStyles.navItem}
            onClick={() => setMenuOpen(false)}
          >
            Главная
          </Link>
          <Link
            href="/materials"
            className={shellStyles.navItem}
            onClick={() => setMenuOpen(false)}
          >
            Материалы
          </Link>
          <Link
            href="/assignments"
            className={shellStyles.navItem}
            onClick={() => setMenuOpen(false)}
          >
            Назначения
          </Link>
          <Link
            href="/categories"
            className={shellStyles.navItem}
            onClick={() => setMenuOpen(false)}
          >
            Категории
          </Link>
          <Link
            href="/categories/assign"
            className={shellStyles.navItem}
            onClick={() => setMenuOpen(false)}
          >
            Назначение категорий
          </Link>
        </nav>
      </aside>
      <div
        className={`${shellStyles.overlay} ${
          menuOpen ? shellStyles.overlayOpen : ""
        }`}
        onClick={() => setMenuOpen(false)}
      />
    </>
  );

  const burger = (
    <button
      className={shellStyles.burger}
      onClick={() => setMenuOpen((v) => !v)}
      aria-label="Меню"
    >
      <span />
      <span />
      <span />
    </button>
  );

  return (
    <div className={shellStyles.shell}>
      {sidebar}
      {burger}

      <div className={shellStyles.main}>
        <div className={shellStyles.page}>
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
      </div>
    </div>
  );
}
