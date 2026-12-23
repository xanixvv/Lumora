
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Moon,
  Sun,
  Clock3,
  Star,
  Save,
  LoaderCircle,
  Sparkles,
  BedDouble,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type SleepLog = {
  id: string;
  sleep_date: string;
  sleep_started_at: string;
  woke_at: string;
  duration_minutes: number;
  quality: number | null;
  notes: string | null;
};

const SLEEP_GOAL_MINUTES = 8 * 60;

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toLocalInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${remainingMinutes}m`;
  if (remainingMinutes === 0) return `${hours}h`;

  return `${hours}h ${remainingMinutes}m`;
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatSleepDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export default function SleepTracker() {
  const [bedtime, setBedtime] = useState("");
  const [wakeTime, setWakeTime] = useState("");
  const [quality, setQuality] = useState(3);
  const [notes, setNotes] = useState("");
  const [history, setHistory] = useState<SleepLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const duration = useMemo(() => {
    if (!bedtime || !wakeTime) return 0;

    const start = new Date(bedtime).getTime();
    const end = new Date(wakeTime).getTime();

    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      return 0;
    }

    return Math.round((end - start) / 60000);
  }, [bedtime, wakeTime]);

  const progress = Math.min(
    100,
    Math.round((duration / SLEEP_GOAL_MINUTES) * 100)
  );

  useEffect(() => {
    let active = true;

    async function loadSleep() {
      setLoading(true);
      setError("");

      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!active) return;

      if (authError || !user) {
        setError("Please sign in to use your sleep tracker.");
        setLoading(false);
        return;
      }

      const today = dateKey(new Date());

      const { data, error: fetchError } = await supabase
        .from("sleep_logs")
        .select(
          "id, sleep_date, sleep_started_at, woke_at, duration_minutes, quality, notes"
        )
        .eq("user_id", user.id)
        .order("sleep_date", { ascending: false })
        .limit(7);

      if (!active) return;

      if (fetchError) {
        setError(fetchError.message);
        setLoading(false);
        return;
      }

      const logs = (data || []) as SleepLog[];
      setHistory(logs);

      const todayLog = logs.find((log) => log.sleep_date === today);

      if (todayLog) {
        setBedtime(toLocalInputValue(new Date(todayLog.sleep_started_at)));
        setWakeTime(toLocalInputValue(new Date(todayLog.woke_at)));
        setQuality(todayLog.quality || 3);
        setNotes(todayLog.notes || "");
      } else {
        const now = new Date();
        const defaultWake = new Date(now);
        defaultWake.setHours(7, 0, 0, 0);

        const defaultBed = new Date(defaultWake);
        defaultBed.setDate(defaultBed.getDate() - 1);
        defaultBed.setHours(23, 0, 0, 0);

        setBedtime(toLocalInputValue(defaultBed));
        setWakeTime(toLocalInputValue(defaultWake));
      }

      setLoading(false);
    }

    loadSleep();

    return () => {
      active = false;
    };
  }, []);

  async function saveSleep() {
    setError("");
    setMessage("");

    if (!bedtime || !wakeTime) {
      setError("Enter both your bedtime and wake-up time.");
      return;
    }

    const start = new Date(bedtime);
    const end = new Date(wakeTime);

    if (
      !Number.isFinite(start.getTime()) ||
      !Number.isFinite(end.getTime()) ||
      end <= start
    ) {
      setError("Your wake-up time must be later than your bedtime.");
      return;
    }

    const durationMinutes = Math.round(
      (end.getTime() - start.getTime()) / 60000
    );

    if (durationMinutes > 1440) {
      setError("Please enter a sleep session of 24 hours or less.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Please sign in again to save your sleep.");
      }

      const sleepDate = dateKey(end);

      const { data, error: saveError } = await supabase
        .from("sleep_logs")
        .upsert(
          {
            user_id: user.id,
            sleep_date: sleepDate,
            sleep_started_at: start.toISOString(),
            woke_at: end.toISOString(),
            duration_minutes: durationMinutes,
            quality,
            notes: notes.trim() || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,sleep_date" }
        )
        .select(
          "id, sleep_date, sleep_started_at, woke_at, duration_minutes, quality, notes"
        )
        .single();

      if (saveError) throw saveError;

      const savedLog = data as SleepLog;

      setHistory((current) => {
        const updated = [
          savedLog,
          ...current.filter((item) => item.sleep_date !== sleepDate),
        ];

        return updated
          .sort((a, b) => b.sleep_date.localeCompare(a.sleep_date))
          .slice(0, 7);
      });

      setMessage("Your sleep record has been saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save your sleep record."
      );
    } finally {
      setSaving(false);
    }
  }

  const averageSleep = history.length
    ? Math.round(
        history.reduce((total, item) => total + item.duration_minutes, 0) /
          history.length
      )
    : 0;

  return (
    <section className="sleep-tracker">
      <div className="sleep-heading">
        <div>
          <div className="sleep-eyebrow">
            <Moon size={13} />
            REST & RECOVERY
          </div>
          <h2>Your sleep</h2>
          <p>Give your body the recovery it deserves.</p>
        </div>

        <div className="sleep-heading-icon">
          <Moon size={23} />
        </div>
      </div>

      {loading ? (
        <div className="sleep-loading">
          <LoaderCircle size={20} className="sleep-spinner" />
          Loading your sleep records...
        </div>
      ) : (
        <>
          <div className="sleep-main-grid">
            <div className="sleep-duration-panel">
              <div className="sleep-duration-top">
                <span>YOUR SLEEP DURATION</span>
                <BedDouble size={17} />
              </div>

              <div className="sleep-duration-value">
                {formatDuration(duration)}
              </div>

              <div className="sleep-goal-copy">
                {duration >= SLEEP_GOAL_MINUTES
                  ? "You've reached your 8-hour sleep goal."
                  : duration > 0
                    ? `${formatDuration(
                        SLEEP_GOAL_MINUTES - duration
                      )} away from your 8-hour goal`
                    : "Enter your sleep and wake-up times below."}
              </div>

              <div className="sleep-progress-track">
                <div
                  className="sleep-progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="sleep-progress-labels">
                <span>{progress}% of daily goal</span>
                <span>8 hours</span>
              </div>

              <div className="sleep-stats">
                <div>
                  <Moon size={15} />
                  <span>Bedtime</span>
                  <strong>
                    {bedtime ? formatTime(new Date(bedtime).toISOString()) : "—"}
                  </strong>
                </div>

                <div>
                  <Sun size={15} />
                  <span>Wake-up</span>
                  <strong>
                    {wakeTime ? formatTime(new Date(wakeTime).toISOString()) : "—"}
                  </strong>
                </div>
              </div>
            </div>

            <div className="sleep-entry-panel">
              <div className="sleep-entry-heading">
                <div>
                  <h3>Log your sleep</h3>
                  <p>Enter when you went to bed and woke up.</p>
                </div>
                <Clock3 size={19} />
              </div>

              <label className="sleep-field">
                <span>
                  <Moon size={14} /> Bedtime
                </span>
                <input
                  type="datetime-local"
                  value={bedtime}
                  onChange={(event) => setBedtime(event.target.value)}
                  disabled={saving}
                />
              </label>

              <label className="sleep-field">
                <span>
                  <Sun size={14} /> Wake-up time
                </span>
                <input
                  type="datetime-local"
                  value={wakeTime}
                  onChange={(event) => setWakeTime(event.target.value)}
                  disabled={saving}
                />
              </label>

              <div className="sleep-quality">
                <span>How well did you sleep?</span>
                <div className="sleep-stars">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      type="button"
                      key={value}
                      onClick={() => setQuality(value)}
                      className={value <= quality ? "selected" : ""}
                      aria-label={`Rate sleep ${value} out of 5`}
                      disabled={saving}
                    >
                      <Star size={19} fill="currentColor" />
                    </button>
                  ))}
                </div>
              </div>

              <label className="sleep-field sleep-notes-field">
                <span>Notes (optional)</span>
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="How are you feeling this morning?"
                  rows={2}
                  disabled={saving}
                />
              </label>

              {error && <div className="sleep-feedback error">{error}</div>}
              {message && (
                <div className="sleep-feedback success">{message}</div>
              )}

              <button
                type="button"
                className="sleep-save-button"
                onClick={saveSleep}
                disabled={saving || loading || duration <= 0}
              >
                {saving ? (
                  <LoaderCircle size={16} className="sleep-spinner" />
                ) : (
                  <Save size={16} />
                )}
                {saving ? "Saving..." : "Save sleep record"}
              </button>
            </div>
          </div>

          <div className="sleep-history">
            <div className="sleep-history-heading">
              <div>
                <h3>Recent sleep</h3>
                <p>Your latest sleep records.</p>
              </div>

              <div className="sleep-average">
                <Sparkles size={14} />
                <span>
                  {history.length
                    ? `${formatDuration(averageSleep)} average`
                    : "No average yet"}
                </span>
              </div>
            </div>

            {history.length === 0 ? (
              <div className="sleep-empty">
                Your sleep history will appear here after your first entry.
              </div>
            ) : (
              <div className="sleep-history-list">
                {history.map((item) => (
                  <div className="sleep-history-row" key={item.id}>
                    <div className="sleep-history-date">
                      <div className="sleep-history-icon">
                        <Moon size={16} />
                      </div>
                      <div>
                        <strong>{formatSleepDate(item.sleep_date)}</strong>
                        <span>
                          {formatTime(item.sleep_started_at)} –{" "}
                          {formatTime(item.woke_at)}
                        </span>
                      </div>
                    </div>

                    <div className="sleep-history-duration">
                      {formatDuration(item.duration_minutes)}
                    </div>

                    <div className="sleep-history-rating">
                      {item.quality
                        ? `${item.quality}/5`
                        : "Not rated"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
