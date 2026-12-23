
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Target,
  Plus,
  X,
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  Trash2,
  Pencil,
  Flag,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Trophy,
  Clock3,
  Pause,
  Search,
  MoreHorizontal,
  ListChecks,
  LoaderCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type GoalStatus = "active" | "completed" | "paused";

type Goal = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  target_date: string | null;
  progress: number;
  status: GoalStatus;
  created_at: string;
};

type Milestone = {
  id: string;
  goal_id: string;
  user_id: string;
  title: string;
  target_date: string | null;
  is_completed: boolean;
  completed_at: string | null;
  position: number;
};

type GoalWithMilestones = Goal & {
  milestones: Milestone[];
};

const categories = [
  "Career",
  "Fitness",
  "Finance",
  "Learning",
  "Personal",
  "Health",
  "Other",
];

const filters = ["All", "Active", "Completed", "Paused"];

const categoryIcons: Record<string, string> = {
  Career: "💼",
  Fitness: "💪",
  Finance: "💰",
  Learning: "📚",
  Personal: "🌱",
  Health: "❤️",
  Other: "✨",
};

function formatDate(value: string | null) {
  if (!value) return "No deadline";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getDaysRemaining(value: string | null) {
  if (!value) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(`${value}T00:00:00`);
  return Math.ceil((target.getTime() - today.getTime()) / 86400000);
}

function getGoalProgress(goal: GoalWithMilestones) {
  if (goal.milestones.length === 0) return goal.progress;

  const completed = goal.milestones.filter(
    (milestone) => milestone.is_completed
  ).length;

  return Math.round((completed / goal.milestones.length) * 100);
}

export default function Goals() {
  const supabase = useMemo(() => createClient(), []);

  const [goals, setGoals] = useState<GoalWithMilestones[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [expandedGoal, setExpandedGoal] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalWithMilestones | null>(
    null
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Personal");
  const [targetDate, setTargetDate] = useState("");
  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);

  const [milestoneInputs, setMilestoneInputs] = useState<
    Record<string, string>
  >({});

  const [busyMilestone, setBusyMilestone] = useState<string | null>(null);

  const loadGoals = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Please sign in to view your goals.");

      const { data: goalData, error: goalError } = await supabase
        .from("goals")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (goalError) throw goalError;

      const { data: milestoneData, error: milestoneError } = await supabase
        .from("goal_milestones")
        .select("*")
        .eq("user_id", user.id)
        .order("position", { ascending: true });

      if (milestoneError) throw milestoneError;

      const combined: GoalWithMilestones[] = (goalData || []).map(
        (goal) => ({
          ...goal,
          milestones: (milestoneData || []).filter(
            (milestone) => milestone.goal_id === goal.id
          ),
        })
      );

      setGoals(combined);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load your goals."
      );
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setCategory("Personal");
    setTargetDate("");
    setProgress(0);
    setEditingGoal(null);
  };

  const openCreateModal = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEditModal = (goal: GoalWithMilestones) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setDescription(goal.description || "");
    setCategory(goal.category);
    setTargetDate(goal.target_date || "");
    setProgress(goal.progress);
    setModalOpen(true);
  };

  const saveGoal = async () => {
    if (!title.trim()) {
      setError("Please enter a title for your goal.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Please sign in again.");

      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        target_date: targetDate || null,
        progress,
        updated_at: new Date().toISOString(),
      };

      if (editingGoal) {
        const { error: updateError } = await supabase
          .from("goals")
          .update(payload)
          .eq("id", editingGoal.id)
          .eq("user_id", user.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("goals")
          .insert({
            ...payload,
            user_id: user.id,
            status: "active",
          });

        if (insertError) throw insertError;
      }

      setModalOpen(false);
      resetForm();
      await loadGoals();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save your goal."
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteGoal = async (goal: GoalWithMilestones) => {
    const confirmed = window.confirm(
      `Delete "${goal.title}" and all its milestones?`
    );

    if (!confirmed) return;

    setError("");

    const { error: deleteError } = await supabase
      .from("goals")
      .delete()
      .eq("id", goal.id)
      .eq("user_id", goal.user_id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setGoals((current) => current.filter((item) => item.id !== goal.id));

    if (expandedGoal === goal.id) setExpandedGoal(null);
  };

  const changeGoalStatus = async (
    goal: GoalWithMilestones,
    status: GoalStatus
  ) => {
    setError("");

    const { error: updateError } = await supabase
      .from("goals")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", goal.id)
      .eq("user_id", goal.user_id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setGoals((current) =>
      current.map((item) =>
        item.id === goal.id ? { ...item, status } : item
      )
    );
  };

  const addMilestone = async (goal: GoalWithMilestones) => {
    const milestoneTitle = (milestoneInputs[goal.id] || "").trim();

    if (!milestoneTitle) return;

    setBusyMilestone(goal.id);
    setError("");

    try {
      const nextPosition = goal.milestones.length;

      const { error: insertError } = await supabase
        .from("goal_milestones")
        .insert({
          goal_id: goal.id,
          user_id: goal.user_id,
          title: milestoneTitle,
          position: nextPosition,
        });

      if (insertError) throw insertError;

      setMilestoneInputs((current) => ({
        ...current,
        [goal.id]: "",
      }));

      await loadGoals();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not add milestone."
      );
    } finally {
      setBusyMilestone(null);
    }
  };

  const toggleMilestone = async (
    goal: GoalWithMilestones,
    milestone: Milestone
  ) => {
    setBusyMilestone(milestone.id);
    setError("");

    const nextCompleted = !milestone.is_completed;

    try {
      const { error: updateError } = await supabase
        .from("goal_milestones")
        .update({
          is_completed: nextCompleted,
          completed_at: nextCompleted ? new Date().toISOString() : null,
        })
        .eq("id", milestone.id)
        .eq("user_id", milestone.user_id);

      if (updateError) throw updateError;

      const updatedMilestones = goal.milestones.map((item) =>
        item.id === milestone.id
          ? { ...item, is_completed: nextCompleted }
          : item
      );

      const nextProgress = Math.round(
        (updatedMilestones.filter((item) => item.is_completed).length /
          updatedMilestones.length) *
          100
      );

      const { error: progressError } = await supabase
        .from("goals")
        .update({
          progress: nextProgress,
          updated_at: new Date().toISOString(),
        })
        .eq("id", goal.id)
        .eq("user_id", goal.user_id);

      if (progressError) throw progressError;

      setGoals((current) =>
        current.map((item) =>
          item.id === goal.id
            ? {
                ...item,
                progress: nextProgress,
                milestones: updatedMilestones,
              }
            : item
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update milestone."
      );
    } finally {
      setBusyMilestone(null);
    }
  };

  const deleteMilestone = async (milestone: Milestone) => {
    setBusyMilestone(milestone.id);
    setError("");

    try {
      const { error: deleteError } = await supabase
        .from("goal_milestones")
        .delete()
        .eq("id", milestone.id)
        .eq("user_id", milestone.user_id);

      if (deleteError) throw deleteError;

      await loadGoals();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete milestone."
      );
    } finally {
      setBusyMilestone(null);
    }
  };

  const visibleGoals = useMemo(() => {
    return goals.filter((goal) => {
      const matchesFilter =
        filter === "All" ||
        goal.status === filter.toLowerCase();

      const matchesSearch =
        goal.title.toLowerCase().includes(search.toLowerCase()) ||
        goal.category.toLowerCase().includes(search.toLowerCase()) ||
        (goal.description || "").toLowerCase().includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [goals, filter, search]);

  const activeCount = goals.filter((goal) => goal.status === "active").length;
  const completedCount = goals.filter(
    (goal) => goal.status === "completed"
  ).length;
  const pausedCount = goals.filter((goal) => goal.status === "paused").length;

  const overallProgress =
    goals.length > 0
      ? Math.round(
          goals.reduce((sum, goal) => sum + getGoalProgress(goal), 0) /
            goals.length
        )
      : 0;

  const overdueCount = goals.filter((goal) => {
    const days = getDaysRemaining(goal.target_date);
    return goal.status === "active" && days !== null && days < 0;
  }).length;

  const styles = {
    page: {
      display: "flex",
      flexDirection: "column" as const,
      gap: 22,
      paddingBottom: 35,
    },
    card: {
      background: "var(--card)",
      border: "1px solid var(--line)",
      borderRadius: 19,
      padding: 21,
      boxShadow: "none",
    },
    muted: {
      color: "var(--muted)",
      fontSize: 12,
    },
    input: {
      width: "100%",
      background: "var(--soft)",
      border: "1px solid var(--line)",
      borderRadius: 10,
      padding: "11px 12px",
      color: "var(--ink)",
      outline: "none",
      fontSize: 13,
      boxSizing: "border-box" as const,
    },
    button: {
      border: "1px solid var(--line)",
      background: "var(--soft)",
      color: "var(--ink)",
      borderRadius: 10,
      padding: "10px 14px",
      fontSize: 12,
      fontWeight: 600,
      cursor: "pointer",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
    },
  };

  return (
    <div style={styles.page}>
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 15,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: "var(--muted)",
              fontSize: 10,
              letterSpacing: 2,
              fontWeight: 700,
              marginBottom: 9,
            }}
          >
            <Target size={14} />
            YOUR FUTURE, IN PROGRESS
          </div>

          <h2
            style={{
              fontSize: 25,
              fontWeight: 700,
              color: "var(--ink)",
              margin: 0,
              fontFamily: "Outfit, sans-serif",
            }}
          >
            Goals & milestones
          </h2>

          <p style={{ ...styles.muted, marginTop: 7 }}>
            Big things happen when you make small progress consistently.
          </p>
        </div>

        <button style={styles.button} onClick={openCreateModal}>
          <Plus size={16} />
          Create a goal
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div
          style={{
            padding: "12px 15px",
            borderRadius: 11,
            background: "var(--soft)",
            border: "1px solid var(--line)",
            color: "var(--green)",
            fontSize: 12,
          }}
        >
          {error}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))",
          gap: 13,
        }}
      >
        {[
          {
            label: "Active goals",
            value: activeCount,
            icon: Target,
            color: "var(--green)",
          },
          {
            label: "Completed",
            value: completedCount,
            icon: Trophy,
            color: "var(--muted)",
          },
          {
            label: "On pause",
            value: pausedCount,
            icon: Pause,
            color: "var(--muted)",
          },
          {
            label: "Overdue",
            value: overdueCount,
            icon: Clock3,
            color: "var(--green)",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              style={{
                ...styles.card,
                padding: 17,
                minHeight: 104,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={styles.muted}>{item.label}</span>
                <Icon size={17} color={item.color} />
              </div>

              <div
                style={{
                  color: "var(--ink)",
                  fontSize: 27,
                  fontWeight: 700,
                  marginTop: 13,
                }}
              >
                {loading ? "—" : item.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* OVERALL PROGRESS */}
      <div style={styles.card}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                color: "var(--ink)",
                fontSize: 14,
                fontWeight: 650,
              }}
            >
              <Sparkles size={16} color="var(--green)" />
              Overall goal progress
            </div>
            <p style={{ ...styles.muted, marginTop: 6 }}>
              Your average progress across all goals.
            </p>
          </div>

          <span
            style={{
              color: "var(--green)",
              fontSize: 25,
              fontWeight: 750,
            }}
          >
            {loading ? "—" : `${overallProgress}%`}
          </span>
        </div>

        <div
          style={{
            height: 9,
            background: "var(--soft)",
            borderRadius: 20,
            overflow: "hidden",
            marginTop: 19,
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${overallProgress}%`,
              background: "var(--green)",
              borderRadius: 20,
              boxShadow: "none",
              transition: "width .35s ease",
            }}
          />
        </div>
      </div>

      {/* SEARCH AND FILTERS */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            position: "relative",
            flex: "1 1 220px",
            maxWidth: 330,
          }}
        >
          <Search
            size={15}
            color="var(--muted)"
            style={{
              position: "absolute",
              left: 12,
              top: 12,
            }}
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your goals..."
            style={{ ...styles.input, paddingLeft: 36 }}
          />
        </div>

        <div
          style={{
            display: "flex",
            gap: 6,
            flexWrap: "wrap",
          }}
        >
          {filters.map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              style={{
                border: "1px solid",
                borderColor:
                  filter === item
                    ? "var(--sage)"
                    : "transparent",
                background:
                  filter === item
                    ? "var(--sage)"
                    : "transparent",
                color: filter === item ? "var(--ink)" : "var(--muted)",
                borderRadius: 9,
                padding: "8px 12px",
                fontSize: 11,
                cursor: "pointer",
              }}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* GOAL LIST */}
      {loading ? (
        <div
          style={{
            ...styles.card,
            minHeight: 180,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            color: "var(--muted)",
            fontSize: 13,
          }}
        >
          <LoaderCircle size={18} />
          Loading your goals...
        </div>
      ) : visibleGoals.length === 0 ? (
        <div
          style={{
            ...styles.card,
            textAlign: "center",
            padding: "45px 20px",
          }}
        >
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 17,
              background: "var(--soft)",
              display: "grid",
              placeItems: "center",
              margin: "0 auto 16px",
            }}
          >
            <Target size={25} color="var(--green)" />
          </div>

          <h3
            style={{
              color: "var(--ink)",
              fontSize: 17,
              margin: 0,
            }}
          >
            {search || filter !== "All"
              ? "No matching goals"
              : "Your next chapter starts here."}
          </h3>

          <p
            style={{
              ...styles.muted,
              maxWidth: 330,
              margin: "9px auto 19px",
              lineHeight: 1.7,
            }}
          >
            {search || filter !== "All"
              ? "Try changing your search or filter."
              : "Create your first goal and start turning your plans into progress."}
          </p>

          {!search && filter === "All" && (
            <button style={styles.button} onClick={openCreateModal}>
              <Plus size={15} />
              Create your first goal
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          {visibleGoals.map((goal) => {
            const goalProgress = getGoalProgress(goal);
            const isExpanded = expandedGoal === goal.id;
            const daysRemaining = getDaysRemaining(goal.target_date);
            const completedMilestones = goal.milestones.filter(
              (milestone) => milestone.is_completed
            ).length;

            return (
              <div
                key={goal.id}
                style={{
                  ...styles.card,
                  padding: 0,
                  overflow: "hidden",
                }}
              >
                <div style={{ padding: 20 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        gap: 13,
                        minWidth: 0,
                      }}
                    >
                      <div
                        style={{
                          width: 43,
                          height: 43,
                          flexShrink: 0,
                          display: "grid",
                          placeItems: "center",
                          background: "var(--soft)",
                          border: "1px solid var(--line)",
                          borderRadius: 13,
                          fontSize: 20,
                        }}
                      >
                        {categoryIcons[goal.category] || "✨"}
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <h3
                          style={{
                            color: "var(--ink)",
                            fontSize: 15,
                            fontWeight: 650,
                            margin: "1px 0 6px",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {goal.title}
                        </h3>

                        <div
                          style={{
                            display: "flex",
                            gap: 8,
                            alignItems: "center",
                            flexWrap: "wrap",
                          }}
                        >
                          <span
                            style={{
                              color: "var(--muted)",
                              fontSize: 10,
                              background: "var(--soft)",
                              padding: "4px 8px",
                              borderRadius: 6,
                            }}
                          >
                            {goal.category}
                          </span>

                          <span
                            style={{
                              color:
                                goal.status === "completed"
                                  ? "var(--green)"
                                  : goal.status === "paused"
                                  ? "var(--muted)"
                                  : "var(--muted)",
                              fontSize: 10,
                              textTransform: "capitalize",
                            }}
                          >
                            {goal.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 5,
                        flexShrink: 0,
                      }}
                    >
                      <button
                        onClick={() => openEditModal(goal)}
                        title="Edit goal"
                        style={{
                          ...styles.button,
                          padding: 8,
                          background: "transparent",
                        }}
                      >
                        <Pencil size={14} />
                      </button>

                      <button
                        onClick={() => deleteGoal(goal)}
                        title="Delete goal"
                        style={{
                          ...styles.button,
                          padding: 8,
                          background: "transparent",
                          color: "var(--muted)",
                        }}
                      >
                        <Trash2 size={14} />
                      </button>

                      <button
                        onClick={() =>
                          setExpandedGoal(isExpanded ? null : goal.id)
                        }
                        title="Show milestones"
                        style={{
                          ...styles.button,
                          padding: 8,
                          background: "transparent",
                        }}
                      >
                        {isExpanded ? (
                          <ChevronUp size={15} />
                        ) : (
                          <ChevronDown size={15} />
                        )}
                      </button>
                    </div>
                  </div>

                  {goal.description && (
                    <p
                      style={{
                        color: "var(--muted)",
                        fontSize: 12,
                        lineHeight: 1.65,
                        margin: "14px 0 0 56px",
                      }}
                    >
                      {goal.description}
                    </p>
                  )}

                  <div
                    style={{
                      marginTop: 20,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <span
                      style={{
                        color: "var(--muted)",
                        fontSize: 11,
                      }}
                    >
                      Progress
                    </span>

                    <span
                      style={{
                        color: "var(--green)",
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      {goalProgress}%
                    </span>
                  </div>

                  <div
                    style={{
                      height: 7,
                      borderRadius: 20,
                      background: "var(--soft)",
                      overflow: "hidden",
                      marginTop: 9,
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${goalProgress}%`,
                        background: "var(--green)",
                        borderRadius: 20,
                        transition: "width .3s ease",
                      }}
                    />
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      flexWrap: "wrap",
                      marginTop: 14,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        gap: 7,
                        alignItems: "center",
                        color: "var(--muted)",
                        fontSize: 11,
                      }}
                    >
                      <CalendarDays size={13} />
                      {formatDate(goal.target_date)}

                      {daysRemaining !== null &&
                        goal.status === "active" && (
                          <span
                            style={{
                              color:
                                daysRemaining < 0
                                  ? "var(--green)"
                                  : daysRemaining <= 7
                                  ? "var(--muted)"
                                  : "var(--muted)",
                            }}
                          >
                            ·{" "}
                            {daysRemaining < 0
                              ? `${Math.abs(daysRemaining)} days overdue`
                              : daysRemaining === 0
                              ? "Due today"
                              : `${daysRemaining} days left`}
                          </span>
                        )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        alignItems: "center",
                        color: "var(--muted)",
                        fontSize: 11,
                      }}
                    >
                      <ListChecks size={13} />
                      {completedMilestones}/{goal.milestones.length} milestones
                    </div>
                  </div>

                  {/* STATUS ACTIONS */}
                  <div
                    style={{
                      display: "flex",
                      gap: 7,
                      flexWrap: "wrap",
                      marginTop: 17,
                      paddingTop: 14,
                      borderTop: "1px solid var(--line)",
                    }}
                  >
                    {goal.status !== "active" && (
                      <button
                        style={{
                          ...styles.button,
                          padding: "7px 10px",
                          fontSize: 10,
                        }}
                        onClick={() => changeGoalStatus(goal, "active")}
                      >
                        Resume goal
                      </button>
                    )}

                    {goal.status === "active" && (
                      <button
                        style={{
                          ...styles.button,
                          padding: "7px 10px",
                          fontSize: 10,
                          background: "transparent",
                        }}
                        onClick={() => changeGoalStatus(goal, "paused")}
                      >
                        <Pause size={12} />
                        Pause
                      </button>
                    )}

                    {goal.status !== "completed" && (
                      <button
                        style={{
                          ...styles.button,
                          padding: "7px 10px",
                          fontSize: 10,
                          background: "var(--soft)",
                          borderColor: "var(--line)",
                          color: "var(--green)",
                        }}
                        onClick={() => changeGoalStatus(goal, "completed")}
                      >
                        <CheckCircle2 size={12} />
                        Mark completed
                      </button>
                    )}

                    {goal.status === "completed" && (
                      <button
                        style={{
                          ...styles.button,
                          padding: "7px 10px",
                          fontSize: 10,
                          background: "transparent",
                        }}
                        onClick={() => changeGoalStatus(goal, "active")}
                      >
                        Reopen goal
                      </button>
                    )}
                  </div>
                </div>

                {/* MILESTONES */}
                {isExpanded && (
                  <div
                    style={{
                      padding: "18px 20px 20px",
                      background: "var(--soft)",
                      borderTop: "1px solid var(--line)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 15,
                        color: "var(--ink)",
                        fontSize: 12,
                        fontWeight: 650,
                      }}
                    >
                      <Flag size={14} color="var(--green)" />
                      Milestones
                    </div>

                    {goal.milestones.length === 0 ? (
                      <p
                        style={{
                          ...styles.muted,
                          margin: "0 0 14px",
                        }}
                      >
                        No milestones yet. Break this goal into smaller steps.
                      </p>
                    ) : (
                      <div style={{ display: "grid", gap: 9 }}>
                        {goal.milestones.map((milestone) => (
                          <div
                            key={milestone.id}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                              padding: "10px 11px",
                              borderRadius: 10,
                              background: "var(--soft)",
                              border: "1px solid var(--line)",
                            }}
                          >
                            <button
                              onClick={() => toggleMilestone(goal, milestone)}
                              disabled={busyMilestone === milestone.id}
                              style={{
                                padding: 0,
                                display: "grid",
                                placeItems: "center",
                                border: 0,
                                background: "transparent",
                                color: milestone.is_completed
                                  ? "var(--muted)"
                                  : "var(--muted)",
                                cursor: "pointer",
                              }}
                              aria-label={`Toggle ${milestone.title}`}
                            >
                              {milestone.is_completed ? (
                                <CheckCircle2 size={17} />
                              ) : (
                                <Circle size={17} />
                              )}
                            </button>

                            <span
                              style={{
                                flex: 1,
                                color: milestone.is_completed
                                  ? "var(--muted)"
                                  : "var(--ink)",
                                fontSize: 12,
                                textDecoration: milestone.is_completed
                                  ? "line-through"
                                  : "none",
                              }}
                            >
                              {milestone.title}
                            </span>

                            <button
                              onClick={() => deleteMilestone(milestone)}
                              disabled={busyMilestone === milestone.id}
                              title="Delete milestone"
                              style={{
                                border: 0,
                                background: "transparent",
                                color: "var(--muted)",
                                padding: 4,
                                cursor: "pointer",
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        marginTop: 14,
                      }}
                    >
                      <input
                        value={milestoneInputs[goal.id] || ""}
                        onChange={(event) =>
                          setMilestoneInputs((current) => ({
                            ...current,
                            [goal.id]: event.target.value,
                          }))
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter") addMilestone(goal);
                        }}
                        placeholder="Add a milestone..."
                        style={styles.input}
                      />

                      <button
                        onClick={() => addMilestone(goal)}
                        disabled={
                          !milestoneInputs[goal.id]?.trim() ||
                          busyMilestone === goal.id
                        }
                        style={{
                          ...styles.button,
                          opacity: milestoneInputs[goal.id]?.trim() ? 1 : 0.5,
                        }}
                      >
                        <Plus size={15} />
                        Add
                      </button>
                    </div>

                    <p
                      style={{
                        color: "var(--muted)",
                        fontSize: 10,
                        margin: "10px 0 0",
                      }}
                    >
                      Completing milestones automatically updates this goal's
                      progress.
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setModalOpen(false);
              resetForm();
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "var(--card)",
            backdropFilter: "blur(9px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 18,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 490,
              maxHeight: "90vh",
              overflowY: "auto",
              background: "var(--card)",
              border: "1px solid var(--line)",
              borderRadius: 19,
              padding: 23,
              boxShadow: "none",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 22,
              }}
            >
              <div>
                <h3
                  style={{
                    color: "var(--ink)",
                    fontSize: 19,
                    margin: 0,
                  }}
                >
                  {editingGoal ? "Edit your goal" : "Create a goal"}
                </h3>

                <p style={{ ...styles.muted, marginTop: 5 }}>
                  Give something meaningful a place in your life.
                </p>
              </div>

              <button
                onClick={() => {
                  setModalOpen(false);
                  resetForm();
                }}
                style={{
                  border: 0,
                  background: "var(--soft)",
                  color: "var(--muted)",
                  borderRadius: 9,
                  padding: 8,
                  cursor: "pointer",
                }}
              >
                <X size={17} />
              </button>
            </div>

            <div style={{ display: "grid", gap: 15 }}>
              <label style={{ display: "grid", gap: 7 }}>
                <span style={styles.muted}>Goal title *</span>
                <input
                  autoFocus
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Land my first developer role"
                  style={styles.input}
                  maxLength={120}
                />
              </label>

              <label style={{ display: "grid", gap: 7 }}>
                <span style={styles.muted}>Description</span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Why does this goal matter to you?"
                  rows={3}
                  style={{
                    ...styles.input,
                    resize: "vertical",
                    lineHeight: 1.6,
                  }}
                />
              </label>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                }}
              >
                <label style={{ display: "grid", gap: 7 }}>
                  <span style={styles.muted}>Category</span>
                  <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    style={{
                      ...styles.input,
                      colorScheme: "dark",
                    }}
                  >
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ display: "grid", gap: 7 }}>
                  <span style={styles.muted}>Target date</span>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(event) => setTargetDate(event.target.value)}
                    style={{
                      ...styles.input,
                      colorScheme: "dark",
                    }}
                  />
                </label>
              </div>

              {editingGoal && editingGoal.milestones.length === 0 && (
                <label style={{ display: "grid", gap: 9 }}>
                  <span style={styles.muted}>
                    Progress · {progress}%
                  </span>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={progress}
                    onChange={(event) =>
                      setProgress(Number(event.target.value))
                    }
                    style={{
                      width: "100%",
                      accentColor: "var(--muted)",
                    }}
                  />
                </label>
              )}

              {editingGoal && editingGoal.milestones.length > 0 && (
                <p
                  style={{
                    color: "var(--muted)",
                    fontSize: 11,
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  This goal uses milestone-based progress. Complete its
                  milestones to update the percentage.
                </p>
              )}

              <button
                onClick={saveGoal}
                disabled={saving || !title.trim()}
                style={{
                  ...styles.button,
                  width: "100%",
                  padding: 13,
                  marginTop: 5,
                  background: "var(--green)",
                  border: "1px solid var(--line)",
                  color: "var(--ink)",
                  opacity: saving || !title.trim() ? 0.6 : 1,
                }}
              >
                {saving ? (
                  <>
                    <LoaderCircle size={15} />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check size={15} />
                    {editingGoal ? "Save changes" : "Create goal"}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
