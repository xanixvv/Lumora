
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
      background:
        "linear-gradient(145deg, rgba(35,22,30,.88), rgba(17,16,21,.96))",
      border: "1px solid rgba(190,115,140,.13)",
      borderRadius: 19,
      padding: 21,
      boxShadow: "0 12px 35px rgba(0,0,0,.15)",
    },
    muted: {
      color: "#938b98",
      fontSize: 12,
    },
    input: {
      width: "100%",
      background: "rgba(255,255,255,.035)",
      border: "1px solid rgba(190,130,150,.17)",
      borderRadius: 10,
      padding: "11px 12px",
      color: "#f5edf1",
      outline: "none",
      fontSize: 13,
      boxSizing: "border-box" as const,
    },
    button: {
      border: "1px solid rgba(205,125,150,.22)",
      background: "rgba(155,65,95,.15)",
      color: "#e8b1c1",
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
              color: "#d18ba2",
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
              color: "#f6edf1",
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
            background: "rgba(190,65,90,.12)",
            border: "1px solid rgba(190,90,110,.18)",
            color: "#e9a3b2",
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
            color: "#d58ba0",
          },
          {
            label: "Completed",
            value: completedCount,
            icon: Trophy,
            color: "#c6a5bd",
          },
          {
            label: "On pause",
            value: pausedCount,
            icon: Pause,
            color: "#a69bb9",
          },
          {
            label: "Overdue",
            value: overdueCount,
            icon: Clock3,
            color: "#e18b91",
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
                  color: "#f5edf1",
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
                color: "#f2e8ed",
                fontSize: 14,
                fontWeight: 650,
              }}
            >
              <Sparkles size={16} color="#d58ba0" />
              Overall goal progress
            </div>
            <p style={{ ...styles.muted, marginTop: 6 }}>
              Your average progress across all goals.
            </p>
          </div>

          <span
            style={{
              color: "#e2a2b5",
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
            background: "rgba(255,255,255,.06)",
            borderRadius: 20,
            overflow: "hidden",
            marginTop: 19,
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${overallProgress}%`,
              background: "linear-gradient(90deg, #713149, #d58ba0)",
              borderRadius: 20,
              boxShadow: "0 0 15px rgba(190,90,125,.25)",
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
            color="#958b96"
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
                    ? "rgba(207,125,151,.4)"
                    : "rgba(190,130,150,.12)",
                background:
                  filter === item
                    ? "rgba(155,65,95,.2)"
                    : "rgba(255,255,255,.025)",
                color: filter === item ? "#e9b0c0" : "#9b929e",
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
            color: "#b9a5af",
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
              background: "rgba(155,65,95,.13)",
              display: "grid",
              placeItems: "center",
              margin: "0 auto 16px",
            }}
          >
            <Target size={25} color="#d58ba0" />
          </div>

          <h3
            style={{
              color: "#f0e7ec",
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
                          background: "rgba(155,65,95,.13)",
                          border: "1px solid rgba(200,120,145,.12)",
                          borderRadius: 13,
                          fontSize: 20,
                        }}
                      >
                        {categoryIcons[goal.category] || "✨"}
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <h3
                          style={{
                            color: "#f4edf1",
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
                              color: "#c99aac",
                              fontSize: 10,
                              background: "rgba(155,65,95,.12)",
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
                                  ? "#9ac5a9"
                                  : goal.status === "paused"
                                  ? "#b5a8c5"
                                  : "#d6a0b2",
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
                          color: "#d18b9b",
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
                        color: "#a69ca7",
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
                        color: "#a99da8",
                        fontSize: 11,
                      }}
                    >
                      Progress
                    </span>

                    <span
                      style={{
                        color: "#e0a4b7",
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
                      background: "rgba(255,255,255,.055)",
                      overflow: "hidden",
                      marginTop: 9,
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${goalProgress}%`,
                        background:
                          "linear-gradient(90deg, #713149, #d58ba0)",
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
                        color: "#958b97",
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
                                  ? "#e18b91"
                                  : daysRemaining <= 7
                                  ? "#dfb17f"
                                  : "#9c929e",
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
                        color: "#9c929e",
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
                      borderTop: "1px solid rgba(190,130,150,.09)",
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
                          background: "rgba(80,130,100,.10)",
                          borderColor: "rgba(110,165,130,.2)",
                          color: "#a9d0b5",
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
                      background: "rgba(0,0,0,.15)",
                      borderTop: "1px solid rgba(190,130,150,.11)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 15,
                        color: "#e8dce3",
                        fontSize: 12,
                        fontWeight: 650,
                      }}
                    >
                      <Flag size={14} color="#d58ba0" />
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
                              background: "rgba(255,255,255,.025)",
                              border: "1px solid rgba(190,130,150,.07)",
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
                                  ? "#a8c9b0"
                                  : "#8f8290",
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
                                  ? "#8e9a91"
                                  : "#d6cbd2",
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
                                color: "#887b86",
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
                        color: "#807782",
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
            background: "rgba(0,0,0,.72)",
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
              background:
                "linear-gradient(145deg, #251923, #131116 75%)",
              border: "1px solid rgba(205,125,150,.2)",
              borderRadius: 19,
              padding: 23,
              boxShadow: "0 25px 90px rgba(0,0,0,.55)",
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
                    color: "#f4eaf0",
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
                  background: "rgba(255,255,255,.05)",
                  color: "#bbaeb8",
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
                      accentColor: "#c77b91",
                    }}
                  />
                </label>
              )}

              {editingGoal && editingGoal.milestones.length > 0 && (
                <p
                  style={{
                    color: "#a99aa5",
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
                  background:
                    "linear-gradient(100deg, #713149, #a65070)",
                  border: "1px solid rgba(220,150,175,.2)",
                  color: "#fff0f5",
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
