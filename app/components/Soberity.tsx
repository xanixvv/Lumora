"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Kind = "smoking" | "alcohol";
type Log = { log_date: string; substance: Kind; clean: boolean; amount: number };
const items = [
  { id: "smoking" as Kind, label: "Smoking", unit: "cigarettes" },
  { id: "alcohol" as Kind, label: "Alcohol", unit: "glasses" },
];
const key = (d: Date) => d.toLocaleDateString("en-CA");

function streak(logs: Log[], kind: Kind) {
  const clean = new Set(logs.filter((l) => l.substance === kind && l.clean).map((l) => l.log_date));
  const d = new Date();
  // today not ticked yet: keep counting from yesterday
  if (!logs.some((l) => l.substance === kind && l.log_date === key(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (clean.has(key(d))) { n++; d.setDate(d.getDate() - 1); }
  return { n, total: clean.size };
}

export default function Sobriety() {
  const [on, setOn] = useState(false);
  const [logs, setLogs] = useState<Log[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const db = createClient();
    (async () => {
      const { data } = await db.auth.getUser();
      setOn(Boolean(data.user?.user_metadata?.sobriety));
      const res = await db.from("sobriety_logs").select("log_date, substance, clean, amount");
      if (res.error) setError("Could not load your sobriety log.");
      else setLogs(res.data as Log[]);
    })();
  }, []);

  async function toggle(next: boolean) {
    setOn(next);
    const { error } = await createClient().auth.updateUser({ data: { sobriety: next } });
    if (error) setError("Could not save that setting.");
  }

  async function save(substance: Kind, clean: boolean, amount = 0) {
    const row: Log = { log_date: key(new Date()), substance, clean, amount };
    const { error } = await createClient().from("sobriety_logs").upsert(row, { onConflict: "user_id,log_date,substance" });
    if (error) return setError("Could not save. Please try again.");
    setError("");
    setLogs((all) => [...all.filter((l) => !(l.substance === substance && l.log_date === row.log_date)), row]);
  }

  return (
    <section className="sober">
      <style>{`.sober{margin:16px 0}.sober-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-top:12px}
      .sober-card{padding:22px}.sober h3{font:400 1.35rem var(--serif)}.sober-row{display:flex;gap:8px;margin:14px 0;flex-wrap:wrap}
      .sober button{padding:8px 16px;border-radius:999px;border:1px solid var(--line)}.sober button[aria-pressed=true]{background:var(--ink);color:var(--cream)}
      .sober input[type=number]{width:80px;padding:6px 10px}.sober small{color:var(--muted)}`}</style>
      <label>
        <input type="checkbox" checked={on} onChange={(e) => toggle(e.target.checked)} /> Track sobriety
      </label>
      {error && <p role="alert">{error}</p>}
      {on && (
        <div className="sober-grid">
          {items.map((item) => {
            const today = logs.find((l) => l.substance === item.id && l.log_date === key(new Date()));
            const s = streak(logs, item.id);
            return (
              <div className="sober-card" key={item.id}>
                <h3>{item.label}</h3>
                <p><strong>{s.n}</strong> day streak <small>· {s.total} clean days in total</small></p>
                <div className="sober-row">
                  <button type="button" aria-pressed={today?.clean === true} onClick={() => save(item.id, true)}>✓ Clean today</button>
                  <button type="button" aria-pressed={today?.clean === false} onClick={() => save(item.id, false, today?.amount || 1)}>✗ I had some</button>
                </div>
                {today?.clean === false && (
                  <label>
                    <input type="number" min={1} key={today.amount} defaultValue={today.amount}
                      onBlur={(e) => save(item.id, false, Math.max(1, Math.round(Number(e.target.value)) || 1))} /> {item.unit} today
                  </label>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
