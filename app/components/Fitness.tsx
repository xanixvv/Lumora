
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Plus,
  Dumbbell,
  Footprints,
  Bike,
  Waves,
  Clock3,
  Flame,
  Scale,
  TrendingUp,
  CalendarDays,
  X,
  ChevronRight,
  Zap,
  Check,
  BicepsFlexed,
  Trash2,
  Pencil,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import MuscleMap3D from "./MuscleMap3D";

import {
  createFitnessActivity,
  updateFitnessActivity,
  deleteFitnessActivity,
  createWeightEntry,
  updateWeightEntry,
  deleteWeightEntry,
} from "@/app/fitness/actions";

type MuscleGroup =
  | "Chest"
  | "Shoulders"
  | "Biceps"
  | "Triceps"
  | "Forearms"
  | "Abs"
  | "Obliques"
  | "Quads"
  | "Hamstrings"
  | "Glutes"
  | "Calves"
  | "Back"
  | "Lats";

type FitnessActivity = {
  id: string;
  name: string;
  type: string;
  duration: number;
  distance: number;
  calories: number;
  date: string;
  muscleGroups: MuscleGroup[];
};

type WeightEntry = {
  id: string;
  weight: number;
  date: string;
};

const muscleGroups: MuscleGroup[] = [
  "Chest",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Forearms",
  "Abs",
  "Obliques",
  "Quads",
  "Hamstrings",
  "Glutes",
  "Calves",
  "Back",
  "Lats",
];

const muscleDescriptions: Record<MuscleGroup, string> = {
  Chest: "Pushing movements and upper-body strength.",
  Shoulders: "Overhead movements and shoulder stability.",
  Biceps: "Elbow flexion and pulling movements.",
  Triceps: "Arm extension and pressing movements.",
  Forearms: "Grip strength and wrist control.",
  Abs: "Core stability and trunk control.",
  Obliques: "Rotation and lateral core stability.",
  Quads: "Knee extension and lower-body power.",
  Hamstrings: "Hip extension and knee flexion.",
  Glutes: "Hip extension and lower-body strength.",
  Calves: "Ankle movement and lower-leg power.",
  Back: "Upper-back strength and posture.",
  Lats: "Pulling movements and back width.",
};

const activityIcons: Record<string, typeof Dumbbell> = {
  Workout: Dumbbell,
  Running: Footprints,
  Cycling: Bike,
  Swimming: Waves,
  Walking: Footprints,
  Other: Activity,
};

function getTodayDate() {
  const today = new Date();

  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatDate(date: string) {
  if (!date) return "";

  const [year, month, day] = date.split("-").map(Number);

  if (!year || !month || !day) return date;

  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}


export default function Fitness() {
  const [activities, setActivities] = useState<FitnessActivity[]>([]);
  const [weights, setWeights] = useState<WeightEntry[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showActivityForm, setShowActivityForm] = useState(false);
  const [showWeightForm, setShowWeightForm] = useState(false);

  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [editingWeightId, setEditingWeightId] = useState<string | null>(null);

  const [activityName, setActivityName] = useState("");
  const [activityType, setActivityType] = useState("Workout");
  const [duration, setDuration] = useState("30");
  const [distance, setDistance] = useState("");
  const [calories, setCalories] = useState("");
  const [selectedGroups, setSelectedGroups] = useState<MuscleGroup[]>([]);

  const [weight, setWeight] = useState("");

  const [bodyView, setBodyView] = useState<"front" | "back">("front");
  const [selectedMuscle, setSelectedMuscle] =
    useState<MuscleGroup | null>(null);

  // LOAD FITNESS DATA
  useEffect(() => {
    let active = true;

    async function loadFitness() {
      setLoading(true);
      setError("");

      const supabase = createClient();

      const [activityResult, weightResult] = await Promise.all([
        supabase
          .from("fitness_activities")
          .select(
            "id, name, activity_type, duration, distance, calories, muscle_groups, activity_date"
          )
          .order("activity_date", { ascending: false })
          .order("created_at", { ascending: false }),

        supabase
          .from("weight_entries")
          .select("id, weight, recorded_on")
          .order("recorded_on", { ascending: true })
          .order("created_at", { ascending: true }),
      ]);

      if (!active) return;

      if (activityResult.error || weightResult.error) {
        setError(
          activityResult.error?.message ||
            weightResult.error?.message ||
            "Could not load fitness records."
        );
        setLoading(false);
        return;
      }

      setActivities(
        (activityResult.data || []).map((item) => ({
          id: item.id,
          name: item.name,
          type: item.activity_type,
          duration: Number(item.duration) || 0,
          distance: Number(item.distance) || 0,
          calories: Number(item.calories) || 0,
          date: item.activity_date,
          muscleGroups: Array.isArray(item.muscle_groups)
            ? item.muscle_groups.filter((muscle: string) =>
                muscleGroups.includes(muscle as MuscleGroup)
              )
            : [],
        }))
      );

      setWeights(
        (weightResult.data || []).map((item) => ({
          id: item.id,
          weight: Number(item.weight),
          date: item.recorded_on,
        }))
      );

      setLoading(false);
    }

    loadFitness();

    return () => {
      active = false;
    };
  }, []);

  const totalDuration = activities.reduce(
    (sum, item) => sum + item.duration,
    0
  );

  const totalCalories = activities.reduce(
    (sum, item) => sum + item.calories,
    0
  );

  const totalDistance = activities.reduce(
    (sum, item) => sum + item.distance,
    0
  );

  const muscleCounts = useMemo(() => {
    const counts = Object.fromEntries(
      muscleGroups.map((muscle) => [muscle, 0])
    ) as Record<MuscleGroup, number>;

    activities.forEach((activity) => {
      activity.muscleGroups.forEach((muscle) => {
        counts[muscle] += 1;
      });
    });

    return counts;
  }, [activities]);

  const trainedGroups = muscleGroups.filter(
    (muscle) => muscleCounts[muscle] > 0
  );

  const totalMuscleSessions = Object.values(muscleCounts).reduce(
    (sum, count) => sum + count,
    0
  );

  const selectedMuscleActivities = selectedMuscle
    ? activities.filter((activity) =>
        activity.muscleGroups.includes(selectedMuscle)
      )
    : [];

  function toggleMuscle(muscle: MuscleGroup) {
    setSelectedGroups((current) =>
      current.includes(muscle)
        ? current.filter((item) => item !== muscle)
        : [...current, muscle]
    );
  }

  function resetActivityForm() {
    setActivityName("");
    setActivityType("Workout");
    setDuration("30");
    setDistance("");
    setCalories("");
    setSelectedGroups([]);
    setEditingActivityId(null);
    setShowActivityForm(false);
  }

  function startEditActivity(item: FitnessActivity) {
    setEditingActivityId(item.id);
    setActivityName(item.name);
    setActivityType(item.type);
    setDuration(String(item.duration));
    setDistance(item.distance ? String(item.distance) : "");
    setCalories(item.calories ? String(item.calories) : "");
    setSelectedGroups(item.muscleGroups);
    setShowActivityForm(true);
  }

  async function saveActivity(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!activityName.trim() || Number(duration) <= 0) return;

    setError("");

    const payload = {
      name: activityName.trim(),
      type: activityType,
      duration: Number(duration),
      distance: Number(distance) || 0,
      calories: Number(calories) || 0,
      muscleGroups: selectedGroups,
      date: editingActivityId
        ? activities.find((item) => item.id === editingActivityId)?.date ||
          getTodayDate()
        : getTodayDate(),
    };

    try {
      if (editingActivityId) {
        const updated = await updateFitnessActivity({
          id: editingActivityId,
          ...payload,
        });

        setActivities((current) =>
          current.map((item) =>
            item.id === editingActivityId
              ? {
                  ...item,
                  name: updated.name,
                  type: updated.activity_type,
                  duration: Number(updated.duration) || 0,
                  distance: Number(updated.distance) || 0,
                  calories: Number(updated.calories) || 0,
                  muscleGroups: selectedGroups,
                }
              : item
          )
        );
      } else {
        const created = await createFitnessActivity(payload);

        setActivities((current) => [
          {
            id: created.id,
            name: created.name,
            type: created.activity_type,
            duration: Number(created.duration) || 0,
            distance: Number(created.distance) || 0,
            calories: Number(created.calories) || 0,
            date: created.activity_date,
            muscleGroups: selectedGroups,
          },
          ...current,
        ]);
      }

      resetActivityForm();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save activity."
      );
    }
  }

  async function removeActivity(id: string) {
    if (!window.confirm("Delete this activity?")) return;

    setError("");

    const previous = activities;

    setActivities((current) =>
      current.filter((item) => item.id !== id)
    );

    try {
      await deleteFitnessActivity(id);
    } catch (err) {
      setActivities(previous);
      setError(
        err instanceof Error ? err.message : "Could not delete activity."
      );
    }
  }

  function resetWeightForm() {
    setWeight("");
    setEditingWeightId(null);
    setShowWeightForm(false);
  }

  function startEditWeight(entry: WeightEntry) {
    setEditingWeightId(entry.id);
    setWeight(String(entry.weight));
    setShowWeightForm(true);
  }

  async function saveWeight(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const value = Number(weight);

    if (!value || value <= 0) return;

    setError("");

    const date = editingWeightId
      ? weights.find((item) => item.id === editingWeightId)?.date ||
        getTodayDate()
      : getTodayDate();

    try {
      if (editingWeightId) {
        const updated = await updateWeightEntry({
          id: editingWeightId,
          weight: value,
          date,
        });

        setWeights((current) =>
          current.map((item) =>
            item.id === editingWeightId
              ? {
                  ...item,
                  weight: Number(updated.weight),
                  date: updated.recorded_on,
                }
              : item
          )
        );
      } else {
        const created = await createWeightEntry({
          weight: value,
          date: getTodayDate(),
        });

        setWeights((current) => [
          ...current,
          {
            id: created.id,
            weight: Number(created.weight),
            date: created.recorded_on,
          },
        ]);
      }

      resetWeightForm();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save weight entry."
      );
    }
  }

  async function removeWeight(id: string) {
    if (!window.confirm("Delete this weight entry?")) return;

    setError("");

    const previous = weights;

    setWeights((current) =>
      current.filter((item) => item.id !== id)
    );

    try {
      await deleteWeightEntry(id);
    } catch (err) {
      setWeights(previous);
      setError(
        err instanceof Error ? err.message : "Could not delete weight entry."
      );
    }
  }

  const latestWeight = weights.length
    ? weights[weights.length - 1].weight
    : null;

  const firstWeight = weights.length
    ? weights[0].weight
    : null;

  const weightChange =
    latestWeight !== null && firstWeight !== null
      ? latestWeight - firstWeight
      : 0;

  if (loading) {
    return (
      <div className="fitness-page">
        <div className="section-card" style={{ padding: 30 }}>
          Loading your fitness records...
        </div>
      </div>
    );
  }

  return (
    <div className="fitness-page">

      {error && (
        <div
          style={{
            padding: "12px 16px",
            marginBottom: 16,
            borderRadius: 12,
            background: "var(--soft)",
            color: "var(--green)",
            fontSize: 13,
          }}
        >
          {error}
        </div>
      )}

      {/* FITNESS INTRO */}

      <section className="fitness-hero">
        <div>
          <div className="fitness-eyebrow">
            <Activity size={14} />
            YOUR FITNESS JOURNEY
          </div>

          <h2>Stronger, one day at a time.</h2>

          <p>
            Track your movement, build strength and understand
            your progress. Every session counts.
          </p>
        </div>

        <div className="fitness-hero-symbol">
          <Dumbbell size={48} strokeWidth={1.1} />
          <span>KEEP MOVING</span>
        </div>
      </section>

      {/* FITNESS STATS */}

      <section className="fitness-stats">
        <div className="fitness-stat-card">
          <div className="fitness-stat-icon blue">
            <Dumbbell size={18} />
          </div>
          <span>Activities logged</span>
          <strong>{activities.length}</strong>
          <small>Total recorded sessions</small>
        </div>

        <div className="fitness-stat-card">
          <div className="fitness-stat-icon green">
            <Clock3 size={18} />
          </div>
          <span>Active minutes</span>
          <strong>{totalDuration}</strong>
          <small>Across recorded activities</small>
        </div>

        <div className="fitness-stat-card">
          <div className="fitness-stat-icon orange">
            <Flame size={18} />
          </div>
          <span>Calories logged</span>
          <strong>{totalCalories}</strong>
          <small>Estimated activity calories</small>
        </div>

        <div className="fitness-stat-card">
          <div className="fitness-stat-icon purple">
            <Footprints size={18} />
          </div>
          <span>Distance</span>
          <strong>{totalDistance.toFixed(1)} km</strong>
          <small>Recorded distance</small>
        </div>
      </section>

      {/* MUSCLE ACTIVATION TRACKER */}

      <section className="muscle-tracker-card">
        <div className="muscle-tracker-header">
          <div>
            <div className="fitness-section-eyebrow">
              <BicepsFlexed size={14} />
              BODY INTELLIGENCE
            </div>

            <h3>Muscle activation</h3>

            <p>
              Your training, visualised. Every logged session updates
              your muscle map.
            </p>
          </div>

          <div className="muscle-session-count">
            <Zap size={15} />
            <strong>{totalMuscleSessions}</strong>
            <span>muscle hits</span>
          </div>
        </div>

        <div className="muscle-tracker-layout">

          {/* ANATOMICAL MAP */}

          <div className="muscle-anatomy-panel">
            <div className="muscle-view-switch">
              <button
                className={bodyView === "front" ? "active" : ""}
                onClick={() => {
                  setBodyView("front");
                  setSelectedMuscle(null);
                }}
              >
                Front
              </button>

              <button
                className={bodyView === "back" ? "active" : ""}
                onClick={() => {
                  setBodyView("back");
                  setSelectedMuscle(null);
                }}
              >
                Back
              </button>
            </div>

            <div className="muscle-body-stage">
              <div className="muscle-body-glow" />

              <MuscleMap3D
                view={bodyView}
                muscleCounts={muscleCounts}
                selectedMuscle={selectedMuscle}
                onSelect={setSelectedMuscle}
              />

              <span className="muscle-view-caption">
                {bodyView === "front" ? "ANTERIOR VIEW" : "POSTERIOR VIEW"}
              </span>
            </div>

            <div className="muscle-map-legend">
              <span>
                <i className="legend-dot inactive" />
                Not trained
              </span>
              <span>
                <i className="legend-dot low" />
                1 session
              </span>
              <span>
                <i className="legend-dot medium" />
                2–3 sessions
              </span>
              <span>
                <i className="legend-dot high" />
                4+ sessions
              </span>
            </div>
          </div>

          {/* MUSCLE DETAILS */}

          <div className="muscle-details-panel">
            <div className="muscle-details-top">
              <div>
                <span className="muscle-detail-eyebrow">
                  {selectedMuscle ? "SELECTED MUSCLE" : "TRAINING OVERVIEW"}
                </span>

                <h4>{selectedMuscle || "Your muscle groups"}</h4>
              </div>

              {selectedMuscle && (
                <button
                  className="muscle-clear-button"
                  onClick={() => setSelectedMuscle(null)}
                  aria-label="Clear selected muscle"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {selectedMuscle ? (
              <>
                <p className="muscle-description">
                  {muscleDescriptions[selectedMuscle]}
                </p>

                <div className="muscle-detail-stat">
                  <span>Recorded sessions</span>
                  <strong>{muscleCounts[selectedMuscle]}</strong>
                </div>

                <div className="muscle-history">
                  <span className="muscle-history-heading">
                    TRAINING HISTORY
                  </span>

                  {selectedMuscleActivities.length === 0 ? (
                    <p className="muscle-no-history">
                      No workouts recorded for this muscle yet.
                    </p>
                  ) : (
                    selectedMuscleActivities.map((activity) => (
                      <div
                        className="muscle-history-row"
                        key={activity.id}
                      >
                        <div className="muscle-history-icon">
                          <Dumbbell size={15} />
                        </div>

                        <div>
                          <strong>{activity.name}</strong>
                          <span>{formatDate(activity.date)}</span>
                        </div>

                        <span>{activity.duration} min</span>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <>
                <p className="muscle-description">
                  Select a muscle on the body map to explore its
                  training history.
                </p>

                <div className="muscle-overview-stats">
                  <div>
                    <strong>{trainedGroups.length}</strong>
                    <span>Groups trained</span>
                  </div>

                  <div>
                    <strong>{muscleGroups.length - trainedGroups.length}</strong>
                    <span>Not yet trained</span>
                  </div>
                </div>

                <div className="muscle-progress-heading">
                  <span>MUSCLE GROUP ACTIVITY</span>
                  <span>{trainedGroups.length}/{muscleGroups.length}</span>
                </div>

                <div className="muscle-progress-list">
                  {muscleGroups.map((muscle) => (
                    <button
                      key={muscle}
                      className="muscle-progress-item"
                      onClick={() => setSelectedMuscle(muscle)}
                    >
                      <span>{muscle}</span>

                      <div className="muscle-mini-track">
                        <div
                          className="muscle-mini-fill"
                          style={{
                            width: `${Math.min(
                              muscleCounts[muscle] * 25,
                              100
                            )}%`,
                          }}
                        />
                      </div>

                      <strong>{muscleCounts[muscle]}</strong>
                      <ChevronRight size={14} />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="muscle-tracker-footnote">
          <Activity size={14} />
          Muscle activity reflects logged sessions, not measured muscle
          growth or recovery.
        </div>
      </section>

      {/* BODY WEIGHT */}

      <section className="fitness-weight-card">
        <div className="fitness-weight-heading">
          <div>
            <div className="fitness-section-eyebrow">
              <Scale size={14} />
              BODY TRACKER
            </div>

            <h3>Body weight</h3>

            <p>Keep track of your measurements over time.</p>
          </div>

          <button
            className="fitness-add-button"
            onClick={() => {
              if (showWeightForm) {
                resetWeightForm();
              } else {
                setEditingWeightId(null);
                setWeight("");
                setShowWeightForm(true);
              }
            }}
          >
            <Plus size={15} />
            Log weight
          </button>
        </div>

        <div className="fitness-weight-overview">
          <div>
            <span className="fitness-weight-label">LATEST ENTRY</span>

            <div className="fitness-weight-value">
              {latestWeight !== null ? latestWeight.toFixed(1) : "--"}
              <small>kg</small>
            </div>
          </div>

          <div className="fitness-weight-change">
            <TrendingUp size={17} />
            <div>
              <strong>
                {weightChange > 0 ? "+" : ""}
                {weightChange.toFixed(1)} kg
              </strong>
              <span>Change across recorded entries</span>
            </div>
          </div>
        </div>

        {showWeightForm && (
          <form className="fitness-inline-form" onSubmit={saveWeight}>
            <div className="fitness-field">
              <label>WEIGHT (KG)</label>
              <input
                type="number"
                min="1"
                max="500"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="e.g. 65.5"
                required
                autoFocus
              />
            </div>

            <button type="submit" className="fitness-add-button">
              {editingWeightId ? "Update entry" : "Save entry"}
            </button>

            <button
              type="button"
              className="fitness-cancel-button"
              onClick={resetWeightForm}
            >
              <X size={15} />
            </button>
          </form>
        )}

        <div className="fitness-weight-history">
          <div className="fitness-history-heading">
            <span>RECENT ENTRIES</span>
            <span>{weights.length} records</span>
          </div>

          {weights.length === 0 ? (
            <p className="fitness-empty">
              Your weight entries will appear here.
            </p>
          ) : (
            [...weights].reverse().slice(0, 5).map((entry) => (
              <div className="fitness-weight-row" key={entry.id}>
                <span>{formatDate(entry.date)}</span>

                <strong>{entry.weight.toFixed(1)} kg</strong>

                <div style={{ display: "flex", gap: 7 }}>
                  <button
                    className="fitness-delete-button"
                    onClick={() => startEditWeight(entry)}
                    aria-label="Edit weight entry"
                    title="Edit weight"
                  >
                    <Pencil size={14} />
                  </button>

                  <button
                    className="fitness-delete-button"
                    onClick={() => removeWeight(entry.id)}
                    aria-label="Delete weight entry"
                    title="Delete weight"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <p className="fitness-disclaimer">
          Weight records are personal measurements, not a health assessment.
        </p>
      </section>

      {/* ACTIVITY LOG */}

      <section className="fitness-activity-card">
        <div className="fitness-activity-heading">
          <div>
            <div className="fitness-section-eyebrow">
              <Activity size={14} />
              MOVEMENT JOURNAL
            </div>

            <h3>Activity log</h3>

            <p>All the ways you've been moving.</p>
          </div>

          <button
            className="fitness-add-button"
            onClick={() => {
              if (showActivityForm) {
                resetActivityForm();
              } else {
                resetActivityForm();
                setShowActivityForm(true);
              }
            }}
          >
            <Plus size={15} />
            Log activity
          </button>
        </div>

        {showActivityForm && (
          <form className="fitness-activity-form" onSubmit={saveActivity}>
            <div className="fitness-field fitness-field-full">
              <label>ACTIVITY NAME</label>
              <input
                value={activityName}
                onChange={(e) => setActivityName(e.target.value)}
                placeholder="e.g. Upper body workout"
                required
                autoFocus
              />
            </div>

            <div className="fitness-field">
              <label>ACTIVITY TYPE</label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
              >
                <option>Workout</option>
                <option>Running</option>
                <option>Walking</option>
                <option>Cycling</option>
                <option>Swimming</option>
                <option>Other</option>
              </select>
            </div>

            <div className="fitness-field">
              <label>DURATION (MINUTES)</label>
              <input
                type="number"
                min="1"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                required
              />
            </div>

            <div className="fitness-field">
              <label>DISTANCE (KM)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={distance}
                onChange={(e) => setDistance(e.target.value)}
                placeholder="Optional"
              />
            </div>

            <div className="fitness-field">
              <label>CALORIES</label>
              <input
                type="number"
                min="0"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                placeholder="Optional estimate"
              />
            </div>

            <div className="fitness-field fitness-field-full">
              <label>MUSCLE GROUPS TRAINED</label>

              <p className="muscle-picker-description">
                Choose the muscle groups you worked. These selections
                update your body map automatically.
              </p>

              <div className="muscle-picker-grid">
                {muscleGroups.map((muscle) => {
                  const active = selectedGroups.includes(muscle);

                  return (
                    <button
                      type="button"
                      key={muscle}
                      className={`muscle-picker-chip ${active ? "selected" : ""}`}
                      onClick={() => toggleMuscle(muscle)}
                    >
                      {active ? <Check size={13} /> : <Plus size={13} />}
                      {muscle}
                    </button>
                  );
                })}
              </div>

              <span className="muscle-picker-count">
                {selectedGroups.length} muscle groups selected
              </span>
            </div>

            <div className="fitness-form-actions">
              <button
                type="button"
                className="fitness-cancel-button"
                onClick={resetActivityForm}
              >
                Cancel
              </button>

              <button type="submit" className="fitness-add-button">
                <Plus size={15} />
                {editingActivityId ? "Update activity" : "Save activity"}
              </button>
            </div>
          </form>
        )}

        <div className="fitness-activity-list">
          {activities.length === 0 ? (
            <div className="fitness-empty-state">
              <Activity size={28} />
              <strong>Your movement story starts here.</strong>
              <span>Log your first activity to see it appear here.</span>
            </div>
          ) : (
            activities.map((item) => {
              const Icon = activityIcons[item.type] || Activity;

              return (
                <div className="fitness-activity-row" key={item.id}>
                  <div className="fitness-activity-icon">
                    <Icon size={19} />
                  </div>

                  <div className="fitness-activity-info">
                    <strong>{item.name}</strong>
                    <span>
                      {item.type} · {formatDate(item.date)}
                    </span>

                    {item.muscleGroups.length > 0 && (
                      <div className="fitness-activity-muscles">
                        {item.muscleGroups.map((muscle) => (
                          <span key={muscle}>{muscle}</span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="fitness-activity-metrics">
                    <strong>{item.duration} min</strong>
                    {item.distance > 0 && (
                      <span>{item.distance} km</span>
                    )}
                  </div>

                  {item.calories > 0 && (
                    <div className="fitness-calories">
                      <Flame size={13} />
                      {item.calories}
                    </div>
                  )}

                  <button
                    className="fitness-delete-button"
                    onClick={() => startEditActivity(item)}
                    aria-label={`Edit ${item.name}`}
                    title="Edit activity"
                  >
                    <Pencil size={14} />
                  </button>

                  <button
                    className="fitness-delete-button"
                    onClick={() => removeActivity(item.id)}
                    aria-label={`Delete ${item.name}`}
                    title="Delete activity"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>

      <div className="fitness-note">
        <CalendarDays size={14} />
        Your fitness journey is built one recorded session at a time.
      </div>
    </div>
  );
}
