"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./styles.module.css";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ login: "", password: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    if (res.ok) {
      router.push("/dashboard");
      router.refresh(); // чтобы middleware и серверные части увидели новую cookie
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Не удалось войти");
      setBusy(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <form className={styles.card} onSubmit={submit}>
        <h1 className={styles.title}>Учёт материалов</h1>
        <p className={styles.subtitle}>Вход в систему</p>

        <label>
          Логин
          <input
            type="text"
            value={form.login}
            onChange={set("login")}
            autoComplete="username"
            required
          />
        </label>

        <label>
          Пароль
          <input
            type="password"
            value={form.password}
            onChange={set("password")}
            autoComplete="current-password"
            required
          />
        </label>

        {error && <div className={styles.err}>{error}</div>}

        <button className={styles.submit} disabled={busy}>
          {busy ? "Входим…" : "Войти"}
        </button>
      </form>
    </div>
  );
}
