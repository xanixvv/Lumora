
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Dumbbell,
  Flame,
  Footprints,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Period = "7 days" | "30 days" | "90 days";
type Tab = "Overview" | "Productivity" | "Habits" | "Fitness" | "Finance" | "Life Balance";

type Task = {
  id: string;
  completed: boolean;
  due_date: string;
};

type Habit = {
  id: string;
  name: string;
  emoji: string;
  frequency: string;
};

type HabitLog = {
  id: string;
  habit_id: string;
  completed_on: string;
};

type ActivityItem = {
  id: string;
  name: string;
  activity_type: string;
  duration: number;
  calories: number | null;
  activity_date: string;
};

type Transaction = {
  id: string;
  amount: number;
  type: string;
  category: string;
  transaction_date: string;
};

const tabs: Tab[] = [
  "Overview",
  "Productivity",
  "Habits",
  "Fitness",
  "Finance",
  "Life Balance",
];

const colors = [
  "#b98a9d",
  "#a78bfa",
  "#8dd9b0",
  "#e9b879",
  "#83b8dc",
  "#e78e9b",
  "#c5a6ef",
];

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const formatDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const periodDays = (period: Period) =>
  period === "7 days" ? 7 : period === "30 days" ? 30 : 90;

const shiftDate = (date: string, amount: number) => {
  const value = new Date(`${date}T12:00:00`);
  value.setDate(value.getDate() + amount);
  return formatDate(value);
};

const startDate = (period: Period, offset = 0) => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - periodDays(period) * (offset + 1) + 1);
  return formatDate(date);
};

const getActivityIcon = (type: string) => {
  const value = type.toLowerCase();
  if (value.includes("walk") || value.includes("run")) return Footprints;
  if (value.includes("learn") || value.includes("read")) return BookOpen;
  return Dumbbell;
};

function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`analytics-panel ${className}`}>{children}</div>;
}

function PanelHeading({
  eyebrow,
  title,
  description,
  icon,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="analytics-panel-heading">
      <div>
        <span className="analytics-overline">{eyebrow}</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {icon && <div className="analytics-icon purple">{icon}</div>}
    </div>
  );
}

function LineChart({
  values,
  labels,
  color = "var(--muted)",
  secondary,
  secondaryColor = "var(--green)",
}: {
  values: number[];
  labels: string[];
  color?: string;
  secondary?: number[];
  secondaryColor?: string;
}) {
  const width = 640;
  const height = 220;
  const pad = 18;
  const allValues = [...values, ...(secondary || [])];
  const max = Math.max(...allValues, 1);

  const points = (data: number[]) =>
    data.map((value, index) => {
      const x = pad + (index / Math.max(data.length - 1, 1)) * (width - pad * 2);
      const y = height - pad - (value / max) * (height - pad * 2);
      return `${x},${y}`;
    }).join(" ");

  const primaryPoints = points(values);
  const secondaryPoints = secondary ? points(secondary) : "";

  const areaPoints = `${pad},${height - pad} ${primaryPoints} ${width - pad},${height - pad}`;

  return (
    <div style={{ width: "100%" }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Trend chart"
        style={{ width: "100%", overflow: "visible" }}
      >
        {[0, 1, 2, 3].map((line) => {
          const y = pad + (line / 3) * (height - pad * 2);
          return (
            <line
              key={line}
              x1={pad}
              x2={width - pad}
              y1={y}
              y2={y}
              stroke="var(--muted)"
              strokeDasharray="4 6"
            />
          );
        })}

        <polygon points={areaPoints} fill={color} opacity="0.10" />

        {secondary && (
          <polyline
            points={secondaryPoints}
            fill="none"
            stroke={secondaryColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="6 5"
          />
        )}

        <polyline
          points={primaryPoints}
          fill="none"
          stroke={color}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {values.map((value, index) => {
          const x = pad + (index / Math.max(values.length - 1, 1)) * (width - pad * 2);
          const y = height - pad - (value / max) * (height - pad * 2);

          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="4"
              fill={color}
              stroke="var(--card)"
              strokeWidth="2"
            >
              <title>{`${labels[index]}: ${value}`}</title>
            </circle>
          );
        })}
      </svg>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 5,
          color: "var(--muted, #999)",
          fontSize: 11,
          marginTop: 8,
        }}
      >
        {labels.map((label, index) => (
          <span key={index}>{label}</span>
        ))}
      </div>
    </div>
  );
}

function BarChart({
  values,
  labels,
  color = "var(--muted)",
}: {
  values: number[];
  labels: string[];
  color?: string;
}) {
  const maximum = Math.max(...values, 1);

  return (
    <div
      style={{
        height: 210,
        display: "flex",
        alignItems: "flex-end",
        gap: 10,
        padding: "12px 4px 0",
      }}
    >
      {values.map((value, index) => (
        <div
          key={index}
          style={{
            flex: 1,
            minWidth: 0,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 9,
          }}
        >
          <div
            title={`${labels[index]}: ${value}`}
            style={{
              width: "100%",
              maxWidth: 42,
              height: `${Math.max((value / maximum) * 100, value > 0 ? 4 : 0)}%`,
              minHeight: value > 0 ? 4 : 0,
              background: `linear-gradient(180deg, ${color}, rgba(189,137,156,0.25))`,
              borderRadius: "7px 7px 3px 3px",
              transition: "height .35s ease",
            }}
          />
          <span style={{ fontSize: 10, color: "var(--muted, #999)" }}>
            {labels[index]}
          </span>
        </div>
      ))}
    </div>
  );
}

function DonutChart({
  items,
  total,
}: {
  items: { label: string; value: number; color: string }[];
  total: number;
}) {
  let current = 0;

  const gradient = items.length
    ? items.map((item) => {
        const start = current;
        current += total > 0 ? (item.value / total) * 100 : 0;
        return `${item.color} ${start}% ${current}%`;
      }).join(", ")
    : "#38343c 0% 100%";

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 22, flexWrap: "wrap" }}>
      <div
        style={{
          width: 156,
          height: 156,
          borderRadius: "50%",
          background: `conic-gradient(${gradient})`,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: 108,
            height: 108,
            borderRadius: "50%",
            background: "var(--card)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
          }}
        >
          <strong style={{ fontSize: 20 }}>{formatCurrency(total)}</strong>
          <span style={{ fontSize: 10, opacity: 0.6 }}>Total</span>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 130, display: "grid", gap: 11 }}>
        {items.map((item) => (
          <div
            key={item.label}
            style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
              <i
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: item.color,
                }}
              />
              {item.label}
            </span>
            <strong style={{ fontSize: 12 }}>{formatCurrency(item.value)}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function Heatmap({
  logs,
  period,
}: {
  logs: HabitLog[];
  period: Period;
}) {
  const days = periodDays(period);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const entries = Array.from({ length: days }, (_, index) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (days - 1 - index));
    const key = formatDate(date);
    const count = logs.filter((log) => log.completed_on === key).length;

    return { key, count };
  });

  const max = Math.max(...entries.map((item) => item.count), 1);

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${period === "90 days" ? 13 : period === "30 days" ? 10 : 7}, minmax(0, 1fr))`,
        gap: 5,
      }}
    >
      {entries.map((entry) => {
        const intensity = entry.count / max;

        return (
          <div
            key={entry.key}
            title={`${entry.key}: ${entry.count} habit completions`}
            style={{
              aspectRatio: "1",
              borderRadius: 4,
              background:
                entry.count === 0
                  ? "rgba(255,255,255,0.06)"
                  : `rgba(183,119,145,${0.25 + intensity * 0.75})`,
              border: "1px solid rgba(255,255,255,0.04)",
            }}
          />
        );
      })}
    </div>
  );
}

function RadarChart({
  values,
}: {
  values: number[];
}) {
  const center = 110;
  const radius = 78;
  const labels = ["Tasks", "Habits", "Fitness", "Finance"];

  const getPoint = (index: number, value: number) => {
    const angle = (-Math.PI / 2) + (index * Math.PI * 2) / 4;
    const distance = (Math.max(0, Math.min(100, value)) / 100) * radius;

    return {
      x: center + Math.cos(angle) * distance,
      y: center + Math.sin(angle) * distance,
    };
  };

  const polygon = values.map((value, index) => {
    const point = getPoint(index, value);
    return `${point.x},${point.y}`;
  }).join(" ");

  return (
    <svg viewBox="0 0 220 220" style={{ width: "100%", maxWidth: 320 }}>
      {[25, 50, 75, 100].map((level) => (
        <polygon
          key={level}
          points={Array.from({ length: 4 }, (_, index) => {
            const point = getPoint(index, level);
            return `${point.x},${point.y}`;
          }).join(" ")}
          fill="none"
          stroke="var(--muted)"
        />
      ))}

      {labels.map((label, index) => {
        const point = getPoint(index, 115);
        return (
          <g key={label}>
            <line
              x1={center}
              y1={center}
              x2={point.x}
              y2={point.y}
              stroke="var(--muted)"
            />
            <text
              x={point.x}
              y={point.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#aaa"
              fontSize="10"
            >
              {label}
            </text>
          </g>
        );
      })}

      <polygon
        points={polygon}
        fill="var(--muted)"
        stroke="var(--muted)"
        strokeWidth="2.5"
      />
    </svg>
  );
}

export default function Analytics() {
  const [period, setPeriod] = useState<Period>("7 days");
  const [tab, setTab] = useState<Tab>("Overview");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();
      const today = formatDate(new Date());
      const from = startDate(period, 1);

      const [
        taskResult,
        habitResult,
        logResult,
        activityResult,
        transactionResult,
      ] = await Promise.all([
        supabase
          .from("tasks")
          .select("id, completed, due_date")
          .gte("due_date", from)
          .lte("due_date", today),

        supabase
          .from("habits")
          .select("id, name, emoji, frequency")
          .eq("active", true),

        supabase
          .from("habit_logs")
          .select("id, habit_id, completed_on")
          .gte("completed_on", from)
          .lte("completed_on", today),

        supabase
          .from("fitness_activities")
          .select("id, name, activity_type, duration, calories, activity_date")
          .gte("activity_date", from)
          .lte("activity_date", today),

        supabase
          .from("transactions")
          .select("id, amount, type, category, transaction_date")
          .gte("transaction_date", from)
          .lte("transaction_date", today),
      ]);

      const results = [
        taskResult,
        habitResult,
        logResult,
        activityResult,
        transactionResult,
      ];

      const failed = results.find((result) => result.error);
      if (failed?.error) throw failed.error;

      setTasks((taskResult.data || []) as Task[]);
      setHabits((habitResult.data || []) as Habit[]);
      setHabitLogs((logResult.data || []) as HabitLog[]);
      setActivities((activityResult.data || []) as ActivityItem[]);
      setTransactions((transactionResult.data || []) as Transaction[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load analytics."
      );
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const days = periodDays(period);
  const today = formatDate(new Date());
  const currentStart = startDate(period);
  const previousStart = startDate(period, 1);
  const previousEnd = shiftDate(currentStart, -1);

  const currentTasks = tasks.filter(
    (item) => item.due_date >= currentStart && item.due_date <= today
  );

  const previousTasks = tasks.filter(
    (item) => item.due_date >= previousStart && item.due_date <= previousEnd
  );

  const currentLogs = habitLogs.filter(
    (item) => item.completed_on >= currentStart && item.completed_on <= today
  );

  const previousLogs = habitLogs.filter(
    (item) => item.completed_on >= previousStart && item.completed_on <= previousEnd
  );

  const currentActivities = activities.filter(
    (item) => item.activity_date >= currentStart && item.activity_date <= today
  );

  const previousActivities = activities.filter(
    (item) => item.activity_date >= previousStart && item.activity_date <= previousEnd
  );

  const currentTransactions = transactions.filter(
    (item) => item.transaction_date >= currentStart && item.transaction_date <= today
  );

  const currentCompletedTasks = currentTasks.filter((item) => item.completed).length;
  const previousCompletedTasks = previousTasks.filter((item) => item.completed).length;

  const taskScore = currentTasks.length
    ? Math.round((currentCompletedTasks / currentTasks.length) * 100)
    : 0;

  const habitPerformance = habits.map((habit) => {
    const completions = currentLogs.filter(
      (log) => log.habit_id === habit.id
    ).length;

    let expected = days;
    if (habit.frequency === "weekdays") expected = Math.round(days * 5 / 7);
    if (habit.frequency === "weekly") expected = Math.ceil(days / 7);

    return {
      ...habit,
      completions,
      expected,
      percentage: expected
        ? Math.min(100, Math.round((completions / expected) * 100))
        : 0,
    };
  }).sort((a, b) => b.percentage - a.percentage);

  const habitScore = habitPerformance.length
    ? Math.round(
        habitPerformance.reduce((sum, item) => sum + item.percentage, 0) /
          habitPerformance.length
      )
    : 0;

  const completedHabitLogs = currentLogs.length;

  const activeMinutes = currentActivities.reduce(
    (sum, item) => sum + Number(item.duration || 0),
    0
  );

  const totalCalories = currentActivities.reduce(
    (sum, item) => sum + Number(item.calories || 0),
    0
  );

  const totalIncome = currentTransactions
    .filter((item) => item.type.toLowerCase() === "income")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const totalExpenses = currentTransactions
    .filter((item) => item.type.toLowerCase() === "expense")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const netBalance = totalIncome - totalExpenses;

  const productivityScore = Math.round(
    habits.length ? (taskScore + habitScore) / 2 : taskScore
  );

  const previousIncome = transactions
    .filter(
      (item) =>
        item.transaction_date >= previousStart &&
        item.transaction_date <= previousEnd &&
        item.type.toLowerCase() === "income"
    )
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const previousExpenses = transactions
    .filter(
      (item) =>
        item.transaction_date >= previousStart &&
        item.transaction_date <= previousEnd &&
        item.type.toLowerCase() === "expense"
    )
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const previousFitnessMinutes = previousActivities.reduce(
    (sum, item) => sum + Number(item.duration || 0),
    0
  );

  const previousFitnessSessions = previousActivities.length;

  const expenseBreakdown = useMemo(() => {
    const totals: Record<string, number> = {};

    currentTransactions
      .filter((item) => item.type.toLowerCase() === "expense")
      .forEach((item) => {
        const category = item.category || "Other";
        totals[category] = (totals[category] || 0) + Number(item.amount || 0);
      });

    return Object.entries(totals)
      .map(([label, value], index) => ({
        label,
        value,
        color: colors[index % colors.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [currentTransactions]);

  const activityBreakdown = useMemo(() => {
    const totals: Record<string, { sessions: number; minutes: number }> = {};

    currentActivities.forEach((activity) => {
      const name = activity.activity_type || "Other";

      if (!totals[name]) totals[name] = { sessions: 0, minutes: 0 };

      totals[name].sessions += 1;
      totals[name].minutes += Number(activity.duration || 0);
    });

    return Object.entries(totals)
      .map(([name, value]) => ({ name, ...value }))
      .sort((a, b) => b.minutes - a.minutes);
  }, [currentActivities]);

  const chartData = useMemo(() => {
    const buckets = period === "7 days" ? 7 : period === "30 days" ? 10 : 12;

    return Array.from({ length: buckets }, (_, index) => {
      const from = new Date(`${currentStart}T12:00:00`);
      const start = new Date(from);
      start.setDate(from.getDate() + Math.floor(index * days / buckets));

      const next = new Date(from);
      next.setDate(from.getDate() + Math.floor((index + 1) * days / buckets));

      const end = new Date(next);
      end.setDate(end.getDate() - 1);

      const startKey = formatDate(start);
      const endKey = formatDate(end);

      const completed = currentTasks.filter(
        (item) =>
          item.completed &&
          item.due_date >= startKey &&
          item.due_date <= endKey
      ).length;

      const habitCount = currentLogs.filter(
        (item) =>
          item.completed_on >= startKey &&
          item.completed_on <= endKey
      ).length;

      const workoutCount = currentActivities.filter(
        (item) =>
          item.activity_date >= startKey &&
          item.activity_date <= endKey
      ).length;

      const label =
        period === "7 days"
          ? start.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 1)
          : period === "30 days"
            ? `${start.getDate()}`
            : start.toLocaleDateString("en-US", { month: "short" });

      return {
        label,
        completed,
        habits: habitCount,
        workouts: workoutCount,
        total: completed + habitCount + workoutCount,
      };
    });
  }, [
    currentStart,
    currentTasks,
    currentLogs,
    currentActivities,
    period,
    days,
  ]);

  const fitnessValues = chartData.map((item) => item.workouts);
  const productivityValues = chartData.map((item) => item.completed);
  const habitValues = chartData.map((item) => item.habits);
  const activityValues = chartData.map((item) => item.total);
  const labels = chartData.map((item) => item.label);

  const lifeValues = [
    taskScore,
    habitScore,
    Math.min(100, currentActivities.length * 10),
    Math.min(100, totalIncome > 0 ? Math.max(0, (netBalance / totalIncome) * 100) : 0),
  ];

  const bestHabit = habitPerformance[0];

  const insight =
    productivityScore >= 80
      ? "You're building excellent consistency. Keep protecting the routines that are working."
      : productivityScore >= 50
        ? "You're making progress. Small, repeatable actions can take you further."
        : "Focus on a few achievable daily actions. Consistency matters more than perfection.";

  const metricChange = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? "New activity" : "No change";
    const change = Math.round(((current - previous) / previous) * 100);
    return `${change > 0 ? "+" : ""}${change}% vs previous period`;
  };

  return (
    <section className="analytics-page">
      <div className="analytics-hero">
        <div>
          <div className="section-eyebrow">
            <BarChart3 size={14} />
            YOUR PERSONAL DATA STUDIO
          </div>
          <h1>Analytics<span>.</span></h1>
          <p>Understand your patterns. Celebrate your progress. Keep growing.</p>
        </div>

        <div className="analytics-period">
          <CalendarDays size={15} />
          {(["7 days", "30 days", "90 days"] as Period[]).map((item) => (
            <button
              key={item}
              className={period === item ? "active" : ""}
              onClick={() => setPeriod(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: 7,
          overflowX: "auto",
          padding: "5px 0 16px",
          marginBottom: 20,
        }}
      >
        {tabs.map((item) => (
          <button
            key={item}
            onClick={() => setTab(item)}
            style={{
              flexShrink: 0,
              padding: "10px 15px",
              borderRadius: 12,
              border: tab === item
                ? "1px solid rgba(193,138,157,.5)"
                : "1px solid rgba(255,255,255,.08)",
              background: tab === item
                ? "rgba(145,83,111,.22)"
                : "rgba(255,255,255,.025)",
              color: tab === item ? "#e8bdcc" : "inherit",
              cursor: "pointer",
              fontSize: 12,
              fontWeight: tab === item ? 700 : 500,
            }}
          >
            {item}
          </button>
        ))}
      </div>

      {error && (
        <div className="analytics-demo-note">
          <Sparkles size={15} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="analytics-panel" style={{ padding: 40, textAlign: "center" }}>
          <Activity size={24} />
          <p>Gathering your progress...</p>
        </div>
      ) : (
        <>
          {tab === "Overview" && (
            <>
              <div className="analytics-overview-grid">
                {[
                  {
                    label: "Productivity score",
                    value: productivityScore,
                    suffix: "/100",
                    icon: <Target size={18} />,
                    detail: "Tasks and habits",
                  },
                  {
                    label: "Habit completions",
                    value: completedHabitLogs,
                    suffix: " times",
                    icon: <CheckCircle2 size={18} />,
                    detail: "Recorded completions",
                  },
                  {
                    label: "Active time",
                    value: (activeMinutes / 60).toFixed(1),
                    suffix: " hrs",
                    icon: <Activity size={18} />,
                    detail: "Tracked fitness time",
                  },
                  {
                    label: "Net balance",
                    value: formatCurrency(netBalance),
                    suffix: "",
                    icon: <Wallet size={18} />,
                    detail: "Income minus expenses",
                  },
                ].map((item) => (
                  <div className="analytics-overview-card" key={item.label}>
                    <div className="analytics-card-top">
                      <span>{item.label}</span>
                      <div className="analytics-icon purple">{item.icon}</div>
                    </div>
                    <div className="analytics-big-number">
                      {item.value}<span>{item.suffix}</span>
                    </div>
                    <div className="analytics-trend positive">
                      <TrendingUp size={13} />
                      <span>{item.detail}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="analytics-main-grid" style={{ marginTop: 22 }}>
                <Panel className="activity-chart-panel">
                  <PanelHeading
                    eyebrow="YOUR MOMENTUM"
                    title="Productivity trend"
                    description="Completed tasks across the selected period."
                    icon={<TrendingUp size={18} />}
                  />
                  <LineChart
                    values={productivityValues}
                    labels={labels}
                    color="var(--muted)"
                  />
                  <p style={{ fontSize: 12, opacity: 0.65, marginTop: 15 }}>
                    {completedTasksLabel(currentCompletedTasks)} during this period.
                  </p>
                </Panel>

                <Panel>
                  <PanelHeading
                    eyebrow="LIFE AT A GLANCE"
                    title="Life balance"
                    description="A snapshot of your tracked areas."
                    icon={<Sparkles size={18} />}
                  />
                  <div style={{ display: "flex", justifyContent: "center" }}>
                    <RadarChart values={lifeValues} />
                  </div>
                  <p style={{ fontSize: 12, opacity: 0.65, textAlign: "center" }}>
                    Based on your recorded activity, not a measure of personal worth.
                  </p>
                </Panel>
              </div>

              <div className="analytics-lower-grid" style={{ marginTop: 22 }}>
                <Panel>
                  <PanelHeading
                    eyebrow="MONEY MANAGEMENT"
                    title="Where your money goes"
                    description="Expense categories."
                    icon={<Wallet size={18} />}
                  />
                  {expenseBreakdown.length ? (
                    <DonutChart items={expenseBreakdown} total={totalExpenses} />
                  ) : (
                    <p className="finance-no-data">No expenses recorded during this period.</p>
                  )}
                </Panel>

                <Panel>
                  <PanelHeading
                    eyebrow="LIFE IN MOTION"
                    title="Fitness activity"
                    description="Your tracked workout sessions."
                    icon={<Dumbbell size={18} />}
                  />
                  <div style={{ display: "flex", gap: 22, marginBottom: 18 }}>
                    <div>
                      <strong style={{ fontSize: 25 }}>{currentActivities.length}</strong>
                      <p style={{ fontSize: 11, opacity: 0.65 }}>Sessions</p>
                    </div>
                    <div>
                      <strong style={{ fontSize: 25 }}>{activeMinutes}</strong>
                      <p style={{ fontSize: 11, opacity: 0.65 }}>Minutes</p>
                    </div>
                    <div>
                      <strong style={{ fontSize: 25 }}>{totalCalories}</strong>
                      <p style={{ fontSize: 11, opacity: 0.65 }}>Calories</p>
                    </div>
                  </div>
                  <BarChart values={fitnessValues} labels={labels} color="var(--muted)" />
                </Panel>
              </div>

              <div className="analytics-bottom-note" style={{ marginTop: 22 }}>
                <Sparkles size={16} />
                <div>
                  <strong>Your progress, one day at a time.</strong>
                  <p>{insight}</p>
                </div>
              </div>
            </>
          )}

          {tab === "Productivity" && (
            <>
              <div className="analytics-overview-grid">
                <Metric label="Tasks completed" value={currentCompletedTasks} detail={`${currentTasks.length} total tasks`} />
                <Metric label="Completion rate" value={`${taskScore}%`} detail="For this period" />
                <Metric label="Previous period" value={previousCompletedTasks} detail="Tasks completed" />
                <Metric label="Change" value={metricChange(currentCompletedTasks, previousCompletedTasks)} detail="Completed tasks" />
              </div>

              <div className="analytics-main-grid" style={{ marginTop: 22 }}>
                <Panel>
                  <PanelHeading
                    eyebrow="PRODUCTIVITY TREND"
                    title="Task completion"
                    description="Completed tasks over time."
                    icon={<TrendingUp size={18} />}
                  />
                  <LineChart values={productivityValues} labels={labels} />
                </Panel>
                <Panel>
                  <PanelHeading
                    eyebrow="DAILY OUTPUT"
                    title="Tasks completed"
                    description="Compare activity across each interval."
                    icon={<CheckCircle2 size={18} />}
                  />
                  <BarChart values={productivityValues} labels={labels} />
                </Panel>
              </div>
            </>
          )}

          {tab === "Habits" && (
            <>
              <div className="analytics-overview-grid">
                <Metric label="Active habits" value={habits.length} detail="Currently tracking" />
                <Metric label="Completions" value={completedHabitLogs} detail="In this period" />
                <Metric label="Average consistency" value={`${habitScore}%`} detail="Across active habits" />
                <Metric label="Strongest habit" value={bestHabit?.name || "—"} detail={bestHabit ? `${bestHabit.percentage}% consistency` : "Start tracking"} />
              </div>

              <div className="analytics-main-grid" style={{ marginTop: 22 }}>
                <Panel>
                  <PanelHeading
                    eyebrow="CONSISTENCY CALENDAR"
                    title="Habit heatmap"
                    description="Each square represents a day with habit completions."
                    icon={<CalendarDays size={18} />}
                  />
                  <Heatmap logs={currentLogs} period={period} />
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, opacity: 0.65, marginTop: 12 }}>
                    <span>Less activity</span>
                    <span>More activity</span>
                  </div>
                </Panel>

                <Panel>
                  <PanelHeading
                    eyebrow="ROUTINE PERFORMANCE"
                    title="Your habits"
                    description="Completion against expected frequency."
                    icon={<Flame size={18} />}
                  />
                  {habitPerformance.length ? (
                    <div className="habit-analytics-list">
                      {habitPerformance.map((habit) => (
                        <div className="habit-analytics-item" key={habit.id}>
                          <div className="habit-analytics-top">
                            <span>{habit.emoji} {habit.name}</span>
                            <strong>{habit.percentage}%</strong>
                          </div>
                          <div className="habit-analytics-track">
                            <div
                              className="habit-analytics-fill"
                              style={{
                                width: `${habit.percentage}%`,
                                background: "var(--card)",
                              }}
                            />
                          </div>
                          <span className="analytics-habit-count">
                            {habit.completions} / {habit.expected} expected completions
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="finance-no-data">Add habits to see your consistency.</p>
                  )}
                </Panel>
              </div>
            </>
          )}

          {tab === "Fitness" && (
            <>
              <div className="analytics-overview-grid">
                <Metric label="Workout sessions" value={currentActivities.length} detail="Tracked sessions" />
                <Metric label="Active time" value={`${activeMinutes} min`} detail="Total duration" />
                <Metric label="Calories" value={totalCalories.toLocaleString("en-IN")} detail="Tracked calories" />
                <Metric label="Previous sessions" value={previousFitnessSessions} detail={metricChange(currentActivities.length, previousFitnessSessions)} />
              </div>

              <div className="analytics-main-grid" style={{ marginTop: 22 }}>
                <Panel>
                  <PanelHeading
                    eyebrow="WORKOUT FREQUENCY"
                    title="Sessions over time"
                    description="How often you've been active."
                    icon={<Dumbbell size={18} />}
                  />
                  <BarChart values={fitnessValues} labels={labels} color="var(--muted)" />
                </Panel>
                <Panel>
                  <PanelHeading
                    eyebrow="ACTIVE TIME"
                    title="Duration trend"
                    description="Total workout minutes by interval."
                    icon={<Clock3 size={18} />}
                  />
                  <LineChart
                    values={chartData.map((bucket) =>
                      currentActivities
                        .filter((item) => {
                          const index = chartData.indexOf(bucket);
                          const from = new Date(`${currentStart}T12:00:00`);
                          const start = new Date(from);
                          start.setDate(from.getDate() + Math.floor(index * days / chartData.length));
                          const next = new Date(from);
                          next.setDate(from.getDate() + Math.floor((index + 1) * days / chartData.length));
                          const end = new Date(next);
                          end.setDate(end.getDate() - 1);
                          return item.activity_date >= formatDate(start) && item.activity_date <= formatDate(end);
                        })
                        .reduce((sum, item) => sum + Number(item.duration || 0), 0)
                    )}
                    labels={labels}
                    color="var(--muted)"
                  />
                </Panel>
              </div>

              <div style={{ marginTop: 22 }}>
  <Panel>
                <PanelHeading
                  eyebrow="ACTIVITY BREAKDOWN"
                  title="Your workouts"
                  description="Sessions and duration by activity type."
                  icon={<Activity size={18} />}
                />
                {activityBreakdown.length ? (
                  <div className="activity-summary-list">
                    {activityBreakdown.map((item) => {
                      const Icon = getActivityIcon(item.name);
                      return (
                        <div key={item.name}>
                          <div className="activity-summary-icon"><Icon size={16} /></div>
                          <div>
                            <strong>{item.name}</strong>
                            <span>{item.sessions} sessions</span>
                          </div>
                          <b>{item.minutes} min</b>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="finance-no-data">No fitness activities recorded.</p>
                )}
                </Panel>
</div>
            </>
          )}

          {tab === "Finance" && (
            <>
              <div className="analytics-overview-grid">
                <Metric label="Income" value={formatCurrency(totalIncome)} detail="Recorded income" />
                <Metric label="Expenses" value={formatCurrency(totalExpenses)} detail="Recorded spending" />
                <Metric label="Net balance" value={formatCurrency(netBalance)} detail="Income minus expenses" />
                <Metric label="Previous expenses" value={formatCurrency(previousExpenses)} detail={metricChange(totalExpenses, previousExpenses)} />
              </div>

              <div className="analytics-main-grid" style={{ marginTop: 22 }}>
                <Panel>
                  <PanelHeading
                    eyebrow="SPENDING DISTRIBUTION"
                    title="Expense categories"
                    description="Where your money goes."
                    icon={<Wallet size={18} />}
                  />
                  {expenseBreakdown.length ? (
                    <DonutChart items={expenseBreakdown} total={totalExpenses} />
                  ) : (
                    <p className="finance-no-data">No expenses recorded.</p>
                  )}
                </Panel>

                <Panel>
                  <PanelHeading
                    eyebrow="CASH FLOW"
                    title="Income vs expenses"
                    description="Compare the selected period with the previous one."
                    icon={<TrendingUp size={18} />}
                  />
                  <div style={{ display: "grid", gap: 20 }}>
                    {[
                      { label: "Current income", value: totalIncome, color: "var(--green)" },
                      { label: "Current expenses", value: totalExpenses, color: "var(--muted)" },
                      { label: "Previous income", value: previousIncome, color: "var(--muted)" },
                      { label: "Previous expenses", value: previousExpenses, color: "var(--muted)" },
                    ].map((item) => (
                      <div key={item.label}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 7 }}>
                          <span>{item.label}</span>
                          <strong>{formatCurrency(item.value)}</strong>
                        </div>
                        <div style={{ height: 8, background: "var(--soft)", borderRadius: 10, overflow: "hidden" }}>
                          <div
                            style={{
                              width: `${Math.min(100, item.value / Math.max(totalIncome, totalExpenses, previousIncome, previousExpenses, 1) * 100)}%`,
                              height: "100%",
                              borderRadius: 10,
                              background: item.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </Panel>
              </div>
            </>
          )}

          {tab === "Life Balance" && (
            <>
              <div className="analytics-overview-grid">
                <Metric label="Productivity" value={`${taskScore}%`} detail="Task completion" />
                <Metric label="Habit consistency" value={`${habitScore}%`} detail="Average habit performance" />
                <Metric label="Fitness sessions" value={currentActivities.length} detail="Tracked workouts" />
                <Metric label="Financial position" value={netBalance >= 0 ? "Positive" : "Negative"} detail="Based on recorded transactions" />
              </div>

              <div className="analytics-main-grid" style={{ marginTop: 22 }}>
                <Panel>
                  <PanelHeading
                    eyebrow="YOUR LIFE SNAPSHOT"
                    title="Life balance radar"
                    description="A visual comparison of your tracked areas."
                    icon={<Target size={18} />}
                  />
                  <div style={{ display: "flex", justifyContent: "center" }}>
                    <RadarChart values={lifeValues} />
                  </div>
                </Panel>

                <Panel>
                  <PanelHeading
                    eyebrow="REFLECTION"
                    title="What your data says"
                    description="A gentle reminder based on recorded activity."
                    icon={<Sparkles size={18} />}
                  />
                  <div style={{ display: "grid", gap: 18 }}>
                    {[
                      { label: "Productivity", value: taskScore, description: "Your task completion rate." },
                      { label: "Habits", value: habitScore, description: "Your average routine consistency." },
                      { label: "Fitness", value: Math.min(100, currentActivities.length * 10), description: "A simple activity indicator based on recorded sessions." },
                      { label: "Finance", value: lifeValues[3], description: "Your recorded net position relative to income." },
                    ].map((item) => (
                      <div key={item.label}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 12 }}>
                          <strong>{item.label}</strong>
                          <span>{Math.round(item.value)}%</span>
                        </div>
                        <div style={{ height: 6, background: "var(--soft)", borderRadius: 10, overflow: "hidden" }}>
                          <div style={{ width: `${item.value}%`, height: "100%", background: "var(--card)", borderRadius: 10 }} />
                        </div>
                        <p style={{ fontSize: 11, opacity: 0.6, marginTop: 5 }}>{item.description}</p>
                      </div>
                    ))}
                  </div>
                </Panel>
              </div>

              <div className="analytics-bottom-note" style={{ marginTop: 22 }}>
                <Sparkles size={16} />
                <div>
                  <strong>Balance isn't about being perfect everywhere.</strong>
                  <p>
                    Use these numbers to understand your patterns, not to judge yourself.
                    Some areas may simply have less recorded data.
                  </p>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <div className="analytics-overview-card">
      <div className="analytics-card-top">
        <span>{label}</span>
        <div className="analytics-icon purple">
          <BarChart3 size={18} />
        </div>
      </div>
      <div className="analytics-big-number">{value}</div>
      <div className="analytics-trend positive">
        <TrendingUp size={13} />
        <span>{detail}</span>
      </div>
    </div>
  );
}

function completedTasksLabel(count: number) {
  return `${count} task${count === 1 ? "" : "s"} completed`;
}
