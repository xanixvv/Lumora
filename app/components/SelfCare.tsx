
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Check,
  Trash2,
  Pencil,
  X,
  Sun,
  Moon,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Heart,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type SelfCareItem = {
  id: string;
  title: string;
  period: "AM" | "PM";
  position: number;
};

const getDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function SelfCare() {
  const supabase = createClient();

  const [items, setItems] = useState<SelfCareItem[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(
    new Set()
  );

  const [selectedDate, setSelectedDate] = useState(
    getDateKey(new Date())
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [period, setPeriod] = useState<"AM" | "PM">("AM");

  const today = getDateKey(new Date());

  const loadSelfCare = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [
        { data: itemData, error: itemError },
        { data: completionData, error: completionError },
      ] = await Promise.all([
        supabase
          .from("self_care_items")
          .select("id, title, period, position")
          .eq("is_active", true)
          .order("position", { ascending: true })
          .order("created_at", { ascending: true }),

        supabase
          .from("self_care_completions")
          .select("item_id")
          .eq("completion_date", selectedDate),
      ]);

      if (itemError) throw itemError;
      if (completionError) throw completionError;

      setItems((itemData || []) as SelfCareItem[]);

      setCompletedIds(
        new Set((completionData || []).map((item) => item.item_id))
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load your self-care routines."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedDate, supabase]);

  useEffect(() => {
    loadSelfCare();
  }, [loadSelfCare]);

  const morningItems = items.filter((item) => item.period === "AM");
  const eveningItems = items.filter((item) => item.period === "PM");

  const completed = items.filter((item) =>
    completedIds.has(item.id)
  ).length;

  const progress = items.length
    ? Math.round((completed / items.length) * 100)
    : 0;

  function resetForm() {
    setTitle("");
    setPeriod("AM");
    setEditingId(null);
    setShowForm(false);
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!title.trim() || saving) return;

    setSaving(true);
    setError("");

    try {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please sign in again.");

      if (editingId) {
        const { error: updateError } = await supabase
          .from("self_care_items")
          .update({
            title: title.trim(),
            period,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingId);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("self_care_items")
          .insert({
            user_id: user.id,
            title: title.trim(),
            period,
            position: items.filter(
              (item) => item.period === period
            ).length,
          });

        if (insertError) throw insertError;
      }

      resetForm();
      await loadSelfCare();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save your routine."
      );
    } finally {
      setSaving(false);
    }
  }

  function startEditing(item: SelfCareItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setPeriod(item.period);
    setShowForm(true);
  }

  async function handleDelete(item: SelfCareItem) {
    const confirmed = window.confirm(
      `Delete "${item.title}" and its completion history?`
    );

    if (!confirmed) return;

    setError("");

    const previousItems = items;
    setItems((current) =>
      current.filter((entry) => entry.id !== item.id)
    );

    try {
      const { error: deleteError } = await supabase
        .from("self_care_items")
        .delete()
        .eq("id", item.id);

      if (deleteError) throw deleteError;

      setCompletedIds((current) => {
        const next = new Set(current);
        next.delete(item.id);
        return next;
      });
    } catch (err) {
      setItems(previousItems);
      setError(
        err instanceof Error
          ? err.message
          : "Could not delete activity."
      );
    }
  }

  async function toggleCompletion(item: SelfCareItem) {
    if (saving) return;

    const wasCompleted = completedIds.has(item.id);
    const next = new Set(completedIds);

    if (wasCompleted) {
      next.delete(item.id);
    } else {
      next.add(item.id);
    }

    setCompletedIds(next);
    setError("");

    try {
      if (wasCompleted) {
        const { error: deleteError } = await supabase
          .from("self_care_completions")
          .delete()
          .eq("item_id", item.id)
          .eq("completion_date", selectedDate);

        if (deleteError) throw deleteError;
      } else {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("Please sign in again.");

        const { error: insertError } = await supabase
          .from("self_care_completions")
          .insert({
            item_id: item.id,
            user_id: user.id,
            completion_date: selectedDate,
          });

        if (insertError) throw insertError;
      }
    } catch (err) {
      setCompletedIds(completedIds);
      setError(
        err instanceof Error
          ? err.message
          : "Could not update your check-in."
      );
    }
  }

  function changeDate(offset: number) {
    const date = new Date(`${selectedDate}T12:00:00`);
    date.setDate(date.getDate() + offset);

    const nextDate = getDateKey(date);

    if (nextDate <= today) {
      setSelectedDate(nextDate);
    }
  }

  const formattedDate = new Date(
    `${selectedDate}T12:00:00`
  ).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  function renderRoutine(
    routineItems: SelfCareItem[],
    routinePeriod: "AM" | "PM"
  ) {
    const isMorning = routinePeriod === "AM";
    const routineCompleted = routineItems.filter((item) =>
      completedIds.has(item.id)
    ).length;

    return (
      <section
        className={`selfcare-routine-card ${
          isMorning ? "selfcare-morning" : "selfcare-evening"
        }`}
      >
        <div className="selfcare-routine-heading">
          <div className="selfcare-period-icon">
            {isMorning ? (
              <Sun size={23} />
            ) : (
              <Moon size={23} />
            )}
          </div>

          <div className="selfcare-period-info">
            <span>{isMorning ? "START YOUR DAY" : "END YOUR DAY"}</span>
            <h3>{isMorning ? "Morning ritual" : "Evening ritual"}</h3>
            <p>
              {isMorning
                ? "Take a moment to care for yourself."
                : "Slow down. Reflect. Recharge."}
            </p>
          </div>

          <div className="selfcare-routine-count">
            {routineCompleted}/{routineItems.length}
          </div>
        </div>

        <div className="selfcare-routine-progress">
          <div
            style={{
              width: `${
                routineItems.length
                  ? (routineCompleted / routineItems.length) * 100
                  : 0
              }%`,
            }}
          />
        </div>

        <div className="selfcare-items">
          {routineItems.length === 0 ? (
            <div className="selfcare-empty-routine">
              <Sparkles size={21} />
              <span>
                Your {isMorning ? "morning" : "evening"} routine
                starts here.
              </span>
              <button
                onClick={() => {
                  setPeriod(routinePeriod);
                  setEditingId(null);
                  setTitle("");
                  setShowForm(true);
                }}
              >
                Add your first activity
              </button>
            </div>
          ) : (
            routineItems.map((item) => {
              const done = completedIds.has(item.id);

              return (
                <div
                  key={item.id}
                  className={`selfcare-item ${
                    done ? "selfcare-item-done" : ""
                  }`}
                >
                  <button
                    className={`selfcare-checkbox ${
                      done ? "checked" : ""
                    }`}
                    onClick={() => toggleCompletion(item)}
                    aria-label={`Toggle ${item.title}`}
                  >
                    {done && <Check size={15} />}
                  </button>

                  <span className="selfcare-item-title">
                    {item.title}
                  </span>

                  <div className="selfcare-item-actions">
                    <button
                      onClick={() => startEditing(item)}
                      title="Edit activity"
                      aria-label={`Edit ${item.title}`}
                    >
                      <Pencil size={14} />
                    </button>

                    <button
                      onClick={() => handleDelete(item)}
                      title="Delete activity"
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="selfcare-page">
      <section className="selfcare-hero">
        <div className="selfcare-hero-content">
          <div className="selfcare-eyebrow">
            <Heart size={14} />
            MAKE YOURSELF A PRIORITY
          </div>

          <h2>Take care of you.</h2>

          <p>
            Your well-being deserves a place in your daily routine.
            Small moments of care make a meaningful difference.
          </p>

          <div className="selfcare-hero-date">
            <Sparkles size={14} />
            ONE DAY AT A TIME.
          </div>
        </div>

        <div className="selfcare-hero-decoration">
          <Heart size={75} strokeWidth={0.8} />
        </div>
      </section>

      <section className="selfcare-overview">
        <div className="selfcare-stat-card">
          <div className="selfcare-stat-icon">
            <Heart size={19} />
          </div>
          <span>Daily activities</span>
          <strong>{items.length}</strong>
          <small>Your self-care commitments</small>
        </div>

        <div className="selfcare-stat-card">
          <div className="selfcare-stat-icon">
            <CheckCircle2 size={19} />
          </div>
          <span>Completed today</span>
          <strong>{completed}</strong>
          <small>Little wins matter</small>
        </div>

        <div className="selfcare-stat-card">
          <div className="selfcare-stat-icon">
            <Sparkles size={19} />
          </div>
          <span>Daily progress</span>
          <strong>{progress}%</strong>
          <small>Keep showing up for yourself</small>
        </div>
      </section>

      <section className="selfcare-progress-card">
        <div className="selfcare-progress-heading">
          <div>
            <span>YOUR DAILY WELLNESS</span>
            <h3>A little care goes a long way.</h3>
          </div>
          <strong>{progress}%</strong>
        </div>

        <div className="selfcare-progress-track">
          <div style={{ width: `${progress}%` }} />
        </div>

        <div className="selfcare-progress-caption">
          <span>{completed} activities completed</span>
          <span>{items.length - completed} remaining</span>
        </div>
      </section>

      <section className="selfcare-date-card">
        <button
          onClick={() => changeDate(-1)}
          aria-label="Previous day"
        >
          <ChevronLeft size={19} />
        </button>

        <div>
          <span>YOUR CHECK-IN</span>
          <strong>{formattedDate}</strong>
          {selectedDate === today && (
            <small>TODAY</small>
          )}
        </div>

        <button
          onClick={() => changeDate(1)}
          disabled={selectedDate === today}
          aria-label="Next day"
        >
          <ChevronRight size={19} />
        </button>
      </section>

      {error && (
        <div className="selfcare-error">
          {error}
        </div>
      )}

      <div className="selfcare-section-heading">
        <div>
          <span>YOUR PERSONAL ROUTINES</span>
          <h3>Make time for yourself.</h3>
        </div>

        <button
          className="selfcare-add-button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setEditingId(null);
              setTitle("");
              setPeriod("AM");
              setShowForm(true);
            }
          }}
        >
          {showForm ? <X size={16} /> : <Plus size={16} />}
          {showForm ? "Close" : "Add activity"}
        </button>
      </div>

      {showForm && (
        <form className="selfcare-form" onSubmit={handleSave}>
          <div className="selfcare-form-heading">
            <div>
              <span>PERSONALISE YOUR ROUTINE</span>
              <h3>{editingId ? "Edit activity" : "New activity"}</h3>
            </div>
            <button type="button" onClick={resetForm}>
              <X size={17} />
            </button>
          </div>

          <label>ACTIVITY NAME</label>

          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Complete my skincare routine"
            maxLength={100}
            required
          />

          <label>WHEN DO YOU WANT TO DO THIS?</label>

          <div className="selfcare-period-options">
            <button
              type="button"
              className={period === "AM" ? "selected" : ""}
              onClick={() => setPeriod("AM")}
            >
              <Sun size={17} />
              Morning
            </button>

            <button
              type="button"
              className={period === "PM" ? "selected" : ""}
              onClick={() => setPeriod("PM")}
            >
              <Moon size={17} />
              Evening
            </button>
          </div>

          <div className="selfcare-form-actions">
            <button
              type="button"
              className="selfcare-cancel-button"
              onClick={resetForm}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="selfcare-submit-button"
              disabled={saving}
            >
              {saving ? (
                <LoaderCircle size={16} className="selfcare-spinner" />
              ) : editingId ? (
                <Check size={16} />
              ) : (
                <Plus size={16} />
              )}

              {saving
                ? "Saving..."
                : editingId
                  ? "Save changes"
                  : "Add to routine"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="selfcare-loading">
          <LoaderCircle size={22} className="selfcare-spinner" />
          Loading your routines...
        </div>
      ) : (
        <div className="selfcare-routines-grid">
          {renderRoutine(morningItems, "AM")}
          {renderRoutine(eveningItems, "PM")}
        </div>
      )}

      <div className="selfcare-footer-note">
        <Sparkles size={15} />
        You deserve the same care you give to everyone else.
      </div>
    </div>
  );
}
