"use client";
import { useEffect, useState } from "react";

const themes = [
  { id: "champagne", name: "Champagne Noir", color: "#d8b878" },
  { id: "rose", name: "Rosé Velvet", color: "#d9849b" },
  { id: "sapphire", name: "Sapphire Night", color: "#8fb4f0" },
  { id: "emerald", name: "Emerald Club", color: "#72c7a4" },
];

export default function ThemePicker() {
  const [theme, setTheme] = useState("champagne");

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme || "champagne");
  }, []);

  function choose(id: string) {
    setTheme(id);
    document.documentElement.dataset.theme = id;
    try { localStorage.setItem("lumora-theme", id); } catch {}
  }

  return (
    <div className="theme-picker" role="group" aria-label="Color theme">
      {themes.map((t) => (
        <button key={t.id} type="button" aria-pressed={theme === t.id} onClick={() => choose(t.id)}>
          <i style={{ background: t.color }} />
          {t.name}
        </button>
      ))}
    </div>
  );
}