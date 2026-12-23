
"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Cigarette,
  Wine,
  Check,
  X,
  Flame,
  CalendarDays,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

type Kind = "smoking" | "alcohol";

type Log = {
  log_date: string;
  substance: Kind;
  clean: boolean;
  amount: number;
};

const items: {
  id: Kind;
  label: string;
  subtitle: string;
  unit: string;
  accent: string;
  description: string;
}[] = [
  {
    id: "smoking",
    label: "Smoke-free",
    subtitle: "Your journey away from cigarettes",
    unit: "cigarettes",
    accent: "sage",
    description: "One day at a time. Every smoke-free day matters.",
  },
  {
    id: "alcohol",
    label: "Alcohol-free",
    subtitle: "Your relationship with alcohol",
    unit: "drinks",
    accent: "amber",
    description: "Celebrate the clarity that comes with each choice.",
  },
];

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getStats(logs: Log[], kind: Kind) {
  const relevant = logs.filter((log) => log.substance === kind);
  const cleanDates = new Set(
    relevant.filter((log) => log.clean).map((log) => log.log_date)
  );

  const today = dateKey(new Date());
  const todayLogged = relevant.some((log) => log.log_date === today);

  const cursor = new Date();
  if (!todayLogged) cursor.setDate(cursor.getDate() - 1);

  let currentStreak = 0;

  while (cleanDates.has(dateKey(cursor))) {
    currentStreak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const totalDays = cleanDates.size;
  const bestStreak = (() => {
    const dates = [...cleanDates].sort();
    let best = 0;
    let current = 0;
    let previous: Date | null = null;

    for (const value of dates) {
      const date = new Date(`${value}T12:00:00`);
      const consecutive =
        previous !== null &&
        Math.round(
          (date.getTime() - previous.getTime()) / 86400000
        ) === 1;

      current = consecutive ? current + 1 : 1;
      best = Math.max(best, current);
      previous = date;
    }

    return best;
  })();

  return { currentStreak, totalDays, bestStreak };
}

function SobrietyArtwork({ kind }: { kind: Kind }) {
  if (kind === "smoking") {
    return (
      <svg viewBox="0 0 260 150" role="img" aria-label="Smoke-free illustration">
        <defs>
          <linearGradient id="smokeBody" x1="0" x2="1">
            <stop offset="0%" stopColor="#c3c9b3" />
            <stop offset="100%" stopColor="#e5e5d7" />
          </linearGradient>
        </defs>
        <path
          d="M70 104 C48 84 65 68 86 73 C99 46 136 52 141 79 C171 67 193 90 180 108"
          fill="none"
          stroke="#9aab8b"
          strokeWidth="2"
          strokeLinecap="round"
          opacity=".45"
        />
        <rect x="53" y="88" width="137" height="21" rx="10.5" fill="url(#smokeBody)" />
        <rect x="166" y="88" width="24" height="21" rx="4" fill="#b88d70" />
        <path
          d="M116 78 C104 62 123 53 113 36 M138 75 C128 57 148 48 139 27"
          fill="none"
          stroke="#9eaa96"
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".65"
        />
        <circle cx="49" cy="47" r="3" fill="#9cad8d" />
        <circle cx="207" cy="65" r="4" fill="#9cad8d" />
        <path d="M50 119 L190 119" stroke="#7c8c70" strokeWidth="2" strokeLinecap="round" opacity=".3" />
        <path d="M121 18 L121 5 M115 11 L127 11" stroke="#7b906c" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 260 150" role="img" aria-label="Alcohol-free illustration">
      <defs>
        <linearGradient id="glassFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ead9b6" stopOpacity=".9" />
          <stop offset="100%" stopColor="#c6a36f" stopOpacity=".65" />
        </linearGradient>
      </defs>
      <path
        d="M83 28 H177 L166 89 Q160 108 130 108 Q100 108 94 89 Z"
        fill="url(#glassFill)"
        stroke="#a78b61"
        strokeWidth="2"
      />
      <path d="M92 48 H169 L164 85 Q159 99 130 99 Q101 99 96 85 Z" fill="#d9c49e" opacity=".6" />
      <path d="M130 108 V130 M108 132 H152" stroke="#9c835c" strokeWidth="3" strokeLinecap="round" />
      <path d="M107 45 Q130 53 153 45" stroke="#fff8e8" strokeWidth="3" fill="none" opacity=".7" />
      <circle cx="91" cy="24" r="4" fill="#b4a17c" />
      <circle cx="177" cy="37" r="3" fill="#b4a17c" />
      <path d="M60 105 C48 93 55 78 67 76 M198 99 C212 86 205 72 194 68" fill="none" stroke="#a9ad91" strokeWidth="2" strokeLinecap="round" />
      <path d="M130 12 V3 M124 8 L136 8" stroke="#a78b61" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function Sobriety() {
  const [enabled, setEnabled] = useState(false);
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Kind | null>(null);
  const [error, setError] = useState("");

  const today = useMemo(() => dateKey(new Date()), []);

  useEffect(() => {
    let active = true;

    async function load() {
      const db = createClient();

      const [{ data: userData }, { data, error: logError }] =
        await Promise.all([
          db.auth.getUser(),
          db
            .from("sobriety_logs")
            .select("log_date, substance, clean, amount")
            .order("log_date", { ascending: false }),
        ]);

      if (!active) return;

      setEnabled(Boolean(userData.user?.user_metadata?.sobriety));

      if (logError) {
        setError("Could not load your sobriety history.");
      } else {
        setLogs((data ?? []) as Log[]);
      }

      setLoading(false);
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  async function toggleTracking(next: boolean) {
    setEnabled(next);
    setError("");

    const { error } = await createClient().auth.updateUser({
      data: { sobriety: next },
    });

    if (error) {
      setEnabled(!next);
      setError("Could not update your tracking preference.");
    }
  }

  async function save(
    substance: Kind,
    clean: boolean,
    amount = 0
  ) {
    setSaving(substance);
    setError("");

    const row: Log = {
      log_date: dateKey(new Date()),
      substance,
      clean,
      amount,
    };

    const { error } = await createClient()
      .from("sobriety_logs")
      .upsert(row, {
        onConflict: "user_id,log_date,substance",
      });

    if (error) {
      setError("Your entry could not be saved. Please try again.");
    } else {
      setLogs((current) => [
        ...current.filter(
          (log) =>
            !(
              log.substance === substance &&
              log.log_date === row.log_date
            )
        ),
        row,
      ]);
    }

    setSaving(null);
  }

  return (
    <section className="sobriety">
      <div className="sobriety-heading">
        <div>
          <span className="sobriety-eyebrow">
            <ShieldCheck size={14} /> PERSONAL WELLBEING
          </span>
          <h2>Track your sobriety.</h2>
          <p>
            Progress isn't about perfection. It's about showing up
            for yourself, again and again.
          </p>
        </div>

        <label className="sobriety-toggle">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => toggleTracking(event.target.checked)}
          />
          <span className="sobriety-toggle-track" />
          <span>{enabled ? "Tracking on" : "Track sobriety"}</span>
        </label>
      </div>

      {error && (
        <p className="sobriety-error" role="alert">
          {error}
        </p>
      )}

      {!enabled ? (
        <div className="sobriety-intro">
          <div className="sobriety-intro-icon">
            <Sparkles size={23} />
          </div>
          <div>
            <strong>A space to recognise your progress.</strong>
            <p>
              Turn on sobriety tracking to record smoke-free and
              alcohol-free days privately in your account.
            </p>
          </div>
        </div>
      ) : loading ? (
        <div className="sobriety-loading">Loading your progress...</div>
      ) : (
        <div className="sobriety-grid">
          {items.map((item) => {
            const todayLog = logs.find(
              (log) =>
                log.substance === item.id &&
                log.log_date === today
            );

            const stats = getStats(logs, item.id);
            const isSaving = saving === item.id;

            return (
              <article
                className={`sobriety-card sobriety-${item.accent}`}
                key={item.id}
              >
                <div className="sobriety-card-top">
                  <div>
                    <span className="sobriety-card-kicker">
                      YOUR JOURNEY
                    </span>
                    <h3>{item.label}</h3>
                    <p>{item.subtitle}</p>
                  </div>

                  <div className="sobriety-card-icon">
                    {item.id === "smoking" ? (
                      <Cigarette size={21} />
                    ) : (
                      <Wine size={21} />
                    )}
                  </div>
                </div>

                <div className="sobriety-artwork">
                  <SobrietyArtwork kind={item.id} />
                </div>

                <div className="sobriety-streak">
                  <div>
                    <span>CURRENT STREAK</span>
                    <strong>{stats.currentStreak}</strong>
                    <small>
                      {stats.currentStreak === 1 ? "day" : "days"}
                    </small>
                  </div>
                  <div className="sobriety-flame">
                    <Flame size={22} />
                  </div>
                </div>

                <div className="sobriety-mini-stats">
                  <div>
                    <CalendarDays size={15} />
                    <span>
                      <strong>{stats.totalDays}</strong> clean days
                    </span>
                  </div>
                  <div>
                    <Check size={15} />
                    <span>
                      <strong>{stats.bestStreak}</strong> best streak
                    </span>
                  </div>
                </div>

                <div className="sobriety-today">
                  <span className="sobriety-today-label">
                    TODAY'S CHECK-IN
                  </span>

                  {todayLog ? (
                    <div
                      className={`sobriety-status ${
                        todayLog.clean ? "is-clean" : "not-clean"
                      }`}
                    >
                      {todayLog.clean ? (
                        <Check size={16} />
                      ) : (
                        <X size={16} />
                      )}
                      {todayLog.clean
                        ? "You've marked today clean."
                        : `Logged ${todayLog.amount} ${item.unit}.`}
                    </div>
                  ) : (
                    <p>{item.description}</p>
                  )}

                  <div className="sobriety-actions">
                    <button
                      type="button"
                      className="sobriety-clean-button"
                      disabled={isSaving}
                      onClick={() => save(item.id, true)}
                    >
                      <Check size={16} />
                      Clean today
                    </button>

                    <button
                      type="button"
                      className="sobriety-log-button"
                      disabled={isSaving}
                      onClick={() =>
                        save(
                          item.id,
                          false,
                          Math.max(1, todayLog?.amount || 1)
                        )
                      }
                    >
                      <X size={15} />
                      Log a slip
                    </button>
                  </div>

                  {todayLog?.clean === false && (
                    <label className="sobriety-amount">
                      Amount today
                      <input
                        type="number"
                        min={1}
                        value={todayLog.amount}
                        onChange={(event) => {
                          const value = Math.max(
                            1,
                            Math.round(Number(event.target.value)) || 1
                          );

                          setLogs((current) =>
                            current.map((log) =>
                              log.substance === item.id &&
                              log.log_date === today
                                ? { ...log, amount: value }
                                : log
                            )
                          );
                        }}
                        onBlur={() => {
                          const amount =
                            logs.find(
                              (log) =>
                                log.substance === item.id &&
                                log.log_date === today
                            )?.amount ?? 1;

                          save(item.id, false, amount);
                        }}
                      />
                      <small>{item.unit}</small>
                    </label>
                  )}
                </div>

                {isSaving && (
                  <div className="sobriety-saving">Saving entry...</div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
