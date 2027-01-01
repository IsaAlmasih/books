"use client";

import { useState } from "react";
import styles from "./BalanceEditor.module.css";

// Показывает остаток и позволяет его поправить прямо в таблице.
// Смена остатка идёт через корректирующую транзакцию на /api/materials/adjust
export default function BalanceEditor({ material, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const balance = Number(material.balance) || 0;

  function start() {
    setEditing(true);
    setValue(String(balance));
    setError(null);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const r = await fetch("/api/materials/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: material.id, new_balance: Number(value) }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Ошибка сохранения");
      setEditing(false);
      if (onSaved) onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <span className={styles.wrap}>
        <span className={styles.value}>{balance}</span>
        <button className={styles.btn} onClick={start} title="Изменить остаток">
          ✎
        </button>
      </span>
    );
  }

  return (
    <span className={styles.wrap}>
      <input
        className={styles.input}
        type="number"
        step="any"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus
      />
      <button className={styles.ok} onClick={save} disabled={saving}>
        ✓
      </button>
      <button className={styles.cancel} onClick={() => setEditing(false)}>
        ✕
      </button>
      {error && <span className={styles.err}>{error}</span>}
    </span>
  );
}
