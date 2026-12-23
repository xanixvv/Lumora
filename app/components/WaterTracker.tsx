
"use client";

import { useEffect, useState } from "react";
import { Minus, Plus, Droplets, Check, LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const DAILY_GOAL = 8;
const GLASS_SIZE_ML = 250;

function getLocalDateKey() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function WaterTracker() {
  const [glasses, setGlasses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const progress = Math.min((glasses / DAILY_GOAL) * 100, 100);
  const remaining = Math.max(DAILY_GOAL - glasses, 0);
  const totalMl = glasses * GLASS_SIZE_ML;

  useEffect(() => {
    let active = true;

    async function loadWaterLog() {
      try {
        const supabase = createClient();

        const { data: { user }, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("Please sign in to log your water.");

        const { data, error: fetchError } = await supabase
          .from("water_logs")
          .select("glasses")
          .eq("user_id", user.id)
          .eq("log_date", getLocalDateKey())
          .maybeSingle();

        if (fetchError) throw fetchError;

        if (active) {
          setGlasses(data?.glasses ?? 0);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Couldn't load your water log."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadWaterLog();

    return () => {
      active = false;
    };
  }, []);

  async function updateGlasses(nextValue: number) {
    if (saving || loading) return;

    const nextGlasses = Math.max(0, nextValue);
    const previousGlasses = glasses;

    if (nextGlasses === previousGlasses) return;

    setGlasses(nextGlasses);
    setSaving(true);
    setError("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please sign in again.");

      const { error: saveError } = await supabase
        .from("water_logs")
        .upsert(
          {
            user_id: user.id,
            log_date: getLocalDateKey(),
            glasses: nextGlasses,
            glass_size_ml: GLASS_SIZE_ML,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,log_date" }
        );

      if (saveError) throw saveError;
    } catch (err) {
      setGlasses(previousGlasses);
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't save your water log."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="water-tracker">
      <div className="water-tracker-header">
        <div>
          <span className="water-eyebrow">
            <Droplets size={13} />
            DAILY WELLNESS
          </span>
          <h3>Stay hydrated.</h3>
          <p>A little water goes a long way.</p>
        </div>

        <div className="water-goal-pill">
          <span>DAILY GOAL</span>
          <strong>{DAILY_GOAL} glasses</strong>
        </div>
      </div>

      <div className="water-tracker-content">
        <div className="water-glass-area">
          <div
            className="water-glass"
            role="img"
            aria-label={`${Math.round(progress)} percent of your water goal completed`}
          >
            <svg
              viewBox="0 0 150 190"
              className="water-glass-svg"
              aria-hidden="true"
            >
              <defs>
                <clipPath id="lumora-water-glass-clip">
                  <path d="M35 23 L115 23 L105 165 Q75 177 45 165 Z" />
                </clipPath>

                <linearGradient
                  id="lumora-water-gradient"
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#b6d8d1" />
                  <stop offset="100%" stopColor="#789f9b" />
                </linearGradient>
              </defs>

              <g clipPath="url(#lumora-water-glass-clip)">
                <rect
                  className="water-glass-fill"
                  x="30"
                  y={165 - (progress / 100) * 142}
                  width="90"
                  height={(progress / 100) * 142 + 5}
                  fill="url(#lumora-water-gradient)"
                />
                <path
                  className="water-glass-shine"
                  d="M45 35 L49 35 L56 150 L52 150 Z"
                  fill="white"
                  opacity=".35"
                />
              </g>

              <path
                d="M35 23 L115 23 L105 165 Q75 177 45 165 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d="M31 23 Q75 17 119 23"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M53 174 Q75 181 97 174"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                opacity=".25"
              />
            </svg>

            <span className="water-glass-percent">
              {Math.round(progress)}%
            </span>
          </div>

          <div className="water-glass-caption">
            <Droplets size={13} />
            250 ml per glass
          </div>
        </div>

        <div className="water-tracker-details">
          <span className="water-progress-label">TODAY'S INTAKE</span>

          <div className="water-count">
            {loading ? "—" : glasses}
            <span> / {DAILY_GOAL}</span>
          </div>

          <p className="water-total">
            {loading ? "Loading..." : `${totalMl.toLocaleString()} ml consumed`}
          </p>

          <div className="water-progress-track">
            <div
              className="water-progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="water-progress-caption">
            <span>{Math.round(progress)}% completed</span>
            <span>
              {remaining === 0
                ? "Goal reached"
                : `${remaining} to go`}
            </span>
          </div>

          <div className="water-counter-controls">
            <button
              type="button"
              className="water-counter-button water-minus"
              onClick={() => updateGlasses(glasses - 1)}
              disabled={loading || saving || glasses === 0}
              aria-label="Remove one glass"
            >
              <Minus size={17} />
            </button>

            <button
              type="button"
              className="water-counter-button water-add"
              onClick={() => updateGlasses(glasses + 1)}
              disabled={loading || saving}
            >
              {saving ? (
                <LoaderCircle size={17} className="water-spinner" />
              ) : (
                <Plus size={17} />
              )}
              <span>Add a glass</span>
            </button>
          </div>

          {glasses >= DAILY_GOAL && !loading && (
            <div className="water-goal-reached">
              <Check size={14} />
              You've reached your daily goal. Well done!
            </div>
          )}

          {error && (
            <p className="water-error" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
