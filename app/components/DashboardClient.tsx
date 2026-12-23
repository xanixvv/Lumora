
"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Dumbbell,
  Flame,
  LayoutDashboard,
  Menu,
  NotebookPen,
  Settings,
  Sparkles,
  Target,
  Wallet,
  X,
  ChartNoAxesCombined,
  TrendingUp,
  Clock3,
  Heart
} from "lucide-react";

import DailyLog from "./DailyLog";
import type { DailyTask } from "./DailyLog";
import Habits from "./Habits";
import type { HabitItem } from "./Habits";
import Fitness from "./Fitness";
import Reminders from "./Reminders";
import Finance from "./Finance";
import Analytics from "./Analytics";
import Notes from "./Notes";
import Settingss from "./Settings";
import ActivityHeatmap from "./ActivityHeatmap";
import Goals from "./Goals";
import SelfCare from "./SelfCare";
import WaterTracker from "./WaterTracker";
import SleepTracker from "./SleepTracker";
import AIChat from "./AIChat";

import { createClient } from "@/lib/supabase/client";

import {
  createTask,
  updateTask,
  toggleTask as toggleTaskAction,
  deleteTask,
} from "@/app/tasks/actions";

import {
  createHabit,
  updateHabit,
  toggleHabitCompletion,
  deleteHabit,
} from "@/app/habits/actions";

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Lumora AI", icon: Sparkles },
  { name: "Daily Log", icon: CalendarDays },
  { name: "Fitness", icon: Dumbbell },
  { name: "Reminders", icon: Bell },
  { name: "Finance", icon: Wallet },
  { name: "Habits", icon: Target },
  { name: "Analytics", icon: ChartNoAxesCombined },
  { name: "Notes", icon: NotebookPen },
  { name: "Goals", icon: Target },
  { name: "Self Care", icon: Heart },

];

type WeeklyDay = {
  label: string;
  date: string;
  total: number;
  completed: number;
};

type ReminderItem = {
  id: string;
  title: string;
  due_at: string;
  priority: string;
  completed: boolean;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function Home() {
  const [activePage, setActivePage] = useState("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  // TASKS
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [taskError, setTaskError] = useState("");

  // HABITS
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [habitsLoading, setHabitsLoading] = useState(true);
  const [habitError, setHabitError] = useState("");

  // OVERVIEW DATA
  const [fitnessCount, setFitnessCount] = useState(0);
  const [fitnessMinutes, setFitnessMinutes] = useState(0);
  const [todaySpending, setTodaySpending] = useState(0);
  const [todayIncome, setTodayIncome] = useState(0);
  const [upcomingReminders, setUpcomingReminders] = useState<ReminderItem[]>([]);
  const [weeklyActivity, setWeeklyActivity] = useState<WeeklyDay[]>([]);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState("");

  const [formattedDate, setFormattedDate] = useState("");
  const [profileName, setProfileName] = useState("My Account");
  const [profileAvatar, setProfileAvatar] = useState("");

  const completedTasks = tasks.filter((task) => task.done).length;
  const completedHabits = habits.filter((habit) => habit.done).length;

  const taskProgress =
    tasks.length > 0
      ? Math.round((completedTasks / tasks.length) * 100)
      : 0;

  const habitProgress =
    habits.length > 0
      ? Math.round((completedHabits / habits.length) * 100)
      : 0;

  const getTodayDate = () => getDateKey(new Date());

  const formatDatabaseTime = (value: string | null) => {
    if (!value) return "";

    const [hours, minutes] = value.split(":");

    return new Date(
      2000,
      0,
      1,
      Number(hours),
      Number(minutes)
    ).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  // LOAD TODAY'S TASKS
  useEffect(() => {
    let active = true;

    async function loadTasks() {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("tasks")
        .select("id, title, category, due_time, completed")
        .eq("due_date", getTodayDate())
        .order("created_at", { ascending: true });

      if (!active) return;

      if (error) {
        setTaskError(error.message);
        setTasksLoading(false);
        return;
      }

      setTasks(
        (data || []).map((task) => ({
          id: task.id,
          name: task.title,
          category: task.category || "Personal",
          time: formatDatabaseTime(task.due_time),
          done: task.completed,
        }))
      );

      setTasksLoading(false);
    }

    loadTasks();

    return () => {
      active = false;
    };
  }, []);

  // LOAD USER PROFILE
useEffect(() => {
  let active = true;

  async function loadProfile() {
    const supabase = createClient();

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (!active || error || !user) return;

    const metadata = user.user_metadata || {};

    const name =
      metadata.full_name ||
      metadata.name ||
      metadata.display_name ||
      user.email?.split("@")[0] ||
      "My Account";

    const avatar =
      metadata.avatar_url ||
      metadata.picture ||
      metadata.avatar ||
      "";

    setProfileName(name);
    setProfileAvatar(avatar);
  }

  loadProfile();

  return () => {
    active = false;
  };
}, []);

  // TASK ACTIONS
  const toggleTask = async (id: string) => {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;

    const nextDone = !task.done;
    setTaskError("");

    setTasks((current) =>
      current.map((item) =>
        item.id === id ? { ...item, done: nextDone } : item
      )
    );

    try {
      await toggleTaskAction(id, nextDone);
    } catch (error) {
      setTasks((current) =>
        current.map((item) =>
          item.id === id ? { ...item, done: task.done } : item
        )
      );

      setTaskError(
        error instanceof Error ? error.message : "Could not update task."
      );
    }
  };

  const addTask = async (
    name: string,
    category: string,
    time: string
  ) => {
    setTaskError("");

    try {
      const task = await createTask({
        title: name,
        category,
        dueTime: time,
        dueDate: getTodayDate(),
      });

      setTasks((current) => [
        ...current,
        {
          id: task.id,
          name: task.title,
          category: task.category || "Personal",
          time: formatDatabaseTime(task.due_time),
          done: task.completed,
        },
      ]);
    } catch (error) {
      setTaskError(
        error instanceof Error ? error.message : "Could not create task."
      );
    }
  };

  const editTask = async (
    id: string,
    name: string,
    category: string,
    time: string
  ) => {
    setTaskError("");
    const previousTasks = tasks;

    setTasks((current) =>
      current.map((task) =>
        task.id === id
          ? {
              ...task,
              name,
              category,
              time: formatDatabaseTime(time),
            }
          : task
      )
    );

    try {
      await updateTask({
        id,
        title: name,
        category,
        dueTime: time,
      });
    } catch (error) {
      setTasks(previousTasks);
      setTaskError(
        error instanceof Error ? error.message : "Could not edit task."
      );
    }
  };

  const removeTask = async (id: string) => {
    setTaskError("");
    const previousTasks = tasks;

    setTasks((current) => current.filter((task) => task.id !== id));

    try {
      await deleteTask(id);
    } catch (error) {
      setTasks(previousTasks);
      setTaskError(
        error instanceof Error ? error.message : "Could not delete task."
      );
    }
  };

  // LOAD HABITS
  useEffect(() => {
    let active = true;

    async function loadHabits() {
      const supabase = createClient();
      const today = getTodayDate();

      const { data: habitData, error: habitsFetchError } = await supabase
        .from("habits")
        .select("id, name, emoji, frequency")
        .eq("active", true)
        .order("created_at", { ascending: true });

      if (!active) return;

      if (habitsFetchError) {
        setHabitError(habitsFetchError.message);
        setHabitsLoading(false);
        return;
      }

      const { data: logData, error: logsFetchError } = await supabase
        .from("habit_logs")
        .select("habit_id")
        .eq("completed_on", today);

      if (!active) return;

      if (logsFetchError) {
        setHabitError(logsFetchError.message);
        setHabitsLoading(false);
        return;
      }

      const completedIds = new Set(
        (logData || []).map((log) => log.habit_id)
      );

      setHabits(
        (habitData || []).map((habit) => ({
          id: habit.id,
          name: habit.name,
          emoji: habit.emoji || "🎯",
          frequency:
            habit.frequency.charAt(0).toUpperCase() +
            habit.frequency.slice(1),
          done: completedIds.has(habit.id),
        }))
      );

      setHabitsLoading(false);
    }

    loadHabits();

    return () => {
      active = false;
    };
  }, []);

  // HABIT ACTIONS
  const toggleHabit = async (id: string) => {
    const habit = habits.find((item) => item.id === id);
    if (!habit) return;

    const nextDone = !habit.done;
    setHabitError("");

    setHabits((current) =>
      current.map((item) =>
        item.id === id ? { ...item, done: nextDone } : item
      )
    );

    try {
      await toggleHabitCompletion(id, nextDone);
    } catch (error) {
      setHabits((current) =>
        current.map((item) =>
          item.id === id ? { ...item, done: habit.done } : item
        )
      );

      setHabitError(
        error instanceof Error ? error.message : "Could not update habit."
      );
    }
  };

  const addHabit = async (
    name: string,
    emoji: string,
    frequency: string
  ) => {
    setHabitError("");

    try {
      const habit = await createHabit({
        name,
        emoji,
        frequency,
      });

      setHabits((current) => [
        ...current,
        {
          id: habit.id,
          name: habit.name,
          emoji: habit.emoji || "🎯",
          frequency:
            habit.frequency.charAt(0).toUpperCase() +
            habit.frequency.slice(1),
          done: false,
        },
      ]);
    } catch (error) {
      setHabitError(
        error instanceof Error ? error.message : "Could not create habit."
      );
    }
  };

  const editHabit = async (
    id: string,
    name: string,
    emoji: string,
    frequency: string
  ) => {
    setHabitError("");
    const previousHabits = habits;

    setHabits((current) =>
      current.map((habit) =>
        habit.id === id
          ? { ...habit, name, emoji, frequency }
          : habit
      )
    );

    try {
      await updateHabit({
        id,
        name,
        emoji,
        frequency,
      });
    } catch (error) {
      setHabits(previousHabits);
      setHabitError(
        error instanceof Error ? error.message : "Could not edit habit."
      );
    }
  };

  const removeHabit = async (id: string) => {
    setHabitError("");
    const previousHabits = habits;

    setHabits((current) =>
      current.filter((habit) => habit.id !== id)
    );

    try {
      await deleteHabit(id);
    } catch (error) {
      setHabits(previousHabits);
      setHabitError(
        error instanceof Error ? error.message : "Could not delete habit."
      );
    }
  };

  // LOAD REAL OVERVIEW DATA
  useEffect(() => {
    let active = true;

    async function loadOverview() {
      setOverviewLoading(true);
      setOverviewError("");

      try {
        const supabase = createClient();
        const today = new Date();
        const todayKey = getDateKey(today);

        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - 6);
        const weekStartKey = getDateKey(weekStart);

        const [
          fitnessResult,
          transactionsResult,
          remindersResult,
          weeklyTasksResult,
        ] = await Promise.all([
          supabase
            .from("fitness_activities")
            .select("duration")
            .eq("activity_date", todayKey),

          supabase
            .from("transactions")
            .select("amount, type")
            .eq("transaction_date", todayKey),

          supabase
            .from("reminders")
            .select("id, title, due_at, priority, completed")
            .eq("completed", false)
            .gte("due_at", today.toISOString())
            .order("due_at", { ascending: true })
            .limit(4),

          supabase
            .from("tasks")
            .select("due_date, completed")
            .gte("due_date", weekStartKey)
            .lte("due_date", todayKey),
        ]);

        if (fitnessResult.error) throw fitnessResult.error;
        if (transactionsResult.error) throw transactionsResult.error;
        if (remindersResult.error) throw remindersResult.error;
        if (weeklyTasksResult.error) throw weeklyTasksResult.error;

        if (!active) return;

        const workouts = fitnessResult.data || [];
        setFitnessCount(workouts.length);
        setFitnessMinutes(
          workouts.reduce(
            (total, item) => total + (Number(item.duration) || 0),
            0
          )
        );

        const transactions = transactionsResult.data || [];

        setTodaySpending(
          transactions
            .filter((item) => item.type === "expense")
            .reduce((total, item) => total + Number(item.amount || 0), 0)
        );

        setTodayIncome(
          transactions
            .filter((item) => item.type === "income")
            .reduce((total, item) => total + Number(item.amount || 0), 0)
        );

        setUpcomingReminders((remindersResult.data || []) as ReminderItem[]);

        const taskRows = weeklyTasksResult.data || [];
        const days: WeeklyDay[] = [];

        for (let offset = 6; offset >= 0; offset--) {
          const date = new Date(today);
          date.setDate(today.getDate() - offset);
          const dateKey = getDateKey(date);

          const matchingTasks = taskRows.filter(
            (task) => task.due_date === dateKey
          );

          days.push({
            date: dateKey,
            label: date.toLocaleDateString("en-US", {
              weekday: "short",
            }),
            total: matchingTasks.length,
            completed: matchingTasks.filter(
              (task) => task.completed
            ).length,
          });
        }

        setWeeklyActivity(days);
      } catch (error) {
        if (!active) return;

        setOverviewError(
          error instanceof Error
            ? error.message
            : "Could not load dashboard information."
        );
      } finally {
        if (active) setOverviewLoading(false);
      }
    }

    loadOverview();

    return () => {
      active = false;
    };
  }, []);

  // HEADER DATE
  useEffect(() => {
    setFormattedDate(
      new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    );
  }, []);

  const pageTitles: Record<string, string> = {
    Overview: "Your overview",
    "Daily Log": "Daily log",
    LumoraAI: "Your personal assistant",
    Fitness: "Fitness tracker",
    Reminders: "Reminders",
    Finance: "Your finances",
    Habits: "Habit tracker",
    Analytics: "Analytics",
    Notes: "Your notes",
    Settings: "Settings",
    Goals: "Goals & milestones",
    SelfCare: "Self care & wellness",
  };

  const weeklyMax = Math.max(
    ...weeklyActivity.map((day) => day.total),
    1
  );

  const profileInitials = profileName
  .trim()
  .split(/\s+/)
  .slice(0, 2)
  .map((word) => word[0]?.toUpperCase())
  .join("") || "U";

  return (
    <div className="app-shell">
      <div
        className={`mobile-overlay ${sidebarOpen ? "visible" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? "mobile-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Activity size={20} strokeWidth={2.2} />
          </div>

          <div className="brand-details">
            <span className="brand-name">
              Lumora<span>.</span>
            </span>
            <span className="brand-caption">
              PERSONAL COMMAND CENTRE
            </span>
          </div>

          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="nav-label">
          <span>YOUR SPACE</span>
          <span className="nav-label-line" />
        </div>

        <nav className="nav-list">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.name;

            return (
              <button
                key={item.name}
                onClick={() => {
                  setActivePage(item.name);
                  setSidebarOpen(false);
                }}
                className={`nav-item ${active ? "active" : ""}`}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{item.name}</span>

                {active && (
                  <span
                    style={{
                      marginLeft: "auto",
                      width: 5,
                      height: 5,
                      borderRadius: "50%",
                      background: "var(--green)",
                    }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="nav-preferences">
          <div className="nav-label">
            <span>PERSONALISE</span>
            <span className="nav-label-line" />
          </div>

          <button
            className={`nav-item ${
              activePage === "Settings" ? "active" : ""
            }`}
            onClick={() => {
              setActivePage("Settings");
              setSidebarOpen(false);
            }}
          >
            <Settings size={17} />
            Settings
          </button>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-quote">
            <div className="quote-top">
              <Sparkles size={14} />
              <span>A LITTLE REMINDER</span>
            </div>

            <p>
              You don't have to do everything.
              Just don't stop moving forward.
            </p>

            <div className="quote-decoration">✳</div>
          </div>

          <div className="profile-card">
            <div className="avatar">
  {profileAvatar ? (
    <img
      src={profileAvatar}
      alt={profileName}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        borderRadius: "50%",
      }}
    />
  ) : (
    profileInitials
  )}
</div>

            <div className="profile-details">
              <div className="profile-name">{profileName}</div>
              <div className="profile-status">
                <span className="status-dot" />
                Personal workspace
              </div>
            </div>

            <button
              className="profile-settings"
              onClick={() => {
                setActivePage("Settings");
                setSidebarOpen(false);
              }}
              aria-label="Profile settings"
            >
              <Settings size={16} />
            </button>
          </div>
        </div>
      </aside>
      {/* MOBILE BOTTOM NAVIGATION */}
<nav className="mobile-bottom-nav">
  {[
    { name: "Overview", icon: LayoutDashboard },
    { name: "Daily Log", icon: CalendarDays },
    { name: "Fitness", icon: Dumbbell },
    { name: "Reminders", icon: Bell },
  ].map((item) => {
    const Icon = item.icon;
    const active = activePage === item.name;

    return (
      <button
        key={item.name}
        className={`mobile-nav-item ${active ? "active" : ""}`}
        onClick={() => {
          setActivePage(item.name);
          setSidebarOpen(false);
        }}
      >
        <Icon size={19} strokeWidth={1.8} />
        <span>{item.name}</span>
      </button>
    );
  })}

  <button
    className={`mobile-nav-item ${
      sidebarOpen ||
      !["Overview", "Daily Log", "Fitness", "Reminders"].includes(activePage)
        ? "active"
        : ""
    }`}
    onClick={() => setSidebarOpen(true)}
  >
    <Menu size={19} strokeWidth={1.8} />
    <span>More</span>
  </button>
</nav>

      <main className="main-area">
        <header className="topbar">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <button
              className="icon-button mobile-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>

            <div>
              <div className="page-eyebrow">
                YOUR PERSONAL SPACE
              </div>

              <h1 className="page-heading">
                {pageTitles[activePage] || activePage}
              </h1>

              <div className="page-subtitle">
                Manage your life, one day at a time.
              </div>
            </div>
          </div>

          <div className="header-actions">
            <div className="date-chip">
              <CalendarDays size={15} />
              {formattedDate}
            </div>

            <button
              className="icon-button"
              aria-label="Notifications"
              onClick={() => setActivePage("Reminders")}
            >
              <Bell size={17} />
            </button>

            <div className="profile-name">{profileName}</div>
          </div>
        </header>

        {activePage === "Overview" ? (
          <>
            <section className="welcome-banner">
              <div className="welcome-tag">
                <Sparkles size={13} />
                YOUR DAILY OVERVIEW
              </div>

              <h2>Make today count. ✨</h2>

              <p>
                A little progress every day adds up to big results.
                <br />
                Here's what's happening in your world today.
              </p>

              <Activity
                className="welcome-decoration"
                size={145}
                strokeWidth={0.8}
              />
            </section>

            {overviewError && (
              <div
                style={{
                  marginBottom: 16,
                  padding: "12px 16px",
                  borderRadius: 12,
                  background: "var(--soft)",
                  color: "var(--green)",
                  fontSize: 12,
                }}
              >
                Dashboard data: {overviewError}
              </div>
            )}

            {/* LIVE STAT CARDS */}
            <section className="stats-grid">
              <div className="card">
                <div className="stat-top">
                  <div className="stat-icon">
                    <CheckCircle2 size={19} />
                  </div>
                  <ArrowUpRight size={16} color="var(--muted)" />
                </div>

                <div className="stat-value">
                  {tasksLoading ? "..." : `${completedTasks}/${tasks.length}`}
                </div>

                <div className="stat-label">Tasks completed</div>
                <div className="stat-note">
                  {taskProgress}% of today's tasks
                </div>
              </div>

              <div className="card">
                <div className="stat-top">
                  <div className="stat-icon">
                    <Flame size={19} />
                  </div>
                  <ArrowUpRight size={16} color="var(--muted)" />
                </div>

                <div className="stat-value">
                  {habitsLoading
                    ? "..."
                    : `${completedHabits}/${habits.length}`}
                </div>

                <div className="stat-label">Habits completed</div>
                <div className="stat-note">
                  {habitProgress}% daily progress
                </div>
              </div>

              <div className="card">
                <div className="stat-top">
                  <div className="stat-icon">
                    <Dumbbell size={19} />
                  </div>
                  <Activity size={16} color="var(--muted)" />
                </div>

                <div className="stat-value">
                  {overviewLoading ? "..." : fitnessCount}
                </div>

                <div className="stat-label">Workouts today</div>
                <div className="stat-note">
                  {overviewLoading ? "Loading..." : `${fitnessMinutes} minutes recorded`}
                </div>
              </div>

              <div className="card">
                <div className="stat-top">
                  <div className="stat-icon">
                    <CircleDollarSign size={19} />
                  </div>
                  <ArrowDownRight size={16} color="var(--muted)" />
                </div>

                <div className="stat-value">
                  {overviewLoading ? "..." : formatCurrency(todaySpending)}
                </div>

                <div className="stat-label">Today's spending</div>
                <div className="stat-note">
                  Income: {overviewLoading ? "..." : formatCurrency(todayIncome)}
                </div>
              </div>
            </section>

            <WaterTracker />
            <SleepTracker />

            {/* TASKS AND HABITS */}
            <section className="section-grid">
              <div className="section-card">
                <div className="section-header">
                  <div>
                    <h3 className="section-title">Today's tasks</h3>
                    <div className="section-description">
                      Keep moving forward.
                    </div>
                  </div>

                  <button
                    className="text-action"
                    onClick={() => setActivePage("Daily Log")}
                  >
                    View all <ChevronRight size={13} />
                  </button>
                </div>

                <div style={{ marginBottom: 17 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 11,
                      marginBottom: 9,
                    }}
                  >
                    <span style={{ color: "var(--muted)" }}>
                      Daily progress
                    </span>
                    <span style={{ color: "var(--green)" }}>
                      {taskProgress}%
                    </span>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${taskProgress}%` }}
                    />
                  </div>
                </div>

                <div className="task-list">
                  {tasksLoading ? (
                    <div className="task-meta">
                      Loading today's tasks...
                    </div>
                  ) : tasks.length === 0 ? (
                    <div className="task-meta">
                      No tasks added for today yet.
                    </div>
                  ) : (
                    tasks.map((task) => (
                      <div
                        className={`task-row ${
                          task.done ? "task-completed" : ""
                        }`}
                        key={task.id}
                      >
                        <input
                          type="checkbox"
                          className="task-check"
                          checked={task.done}
                          onChange={() => toggleTask(task.id)}
                          aria-label={`Complete ${task.name}`}
                        />

                        <div>
                          <div className="task-name">{task.name}</div>
                          <div className="task-meta">{task.category}</div>
                        </div>

                        <span className="task-time">{task.time}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="section-card">
                <div className="section-header">
                  <div>
                    <h3 className="section-title">Daily habits</h3>
                    <div className="section-description">
                      Build consistency, one day at a time.
                    </div>
                  </div>

                  <button
                    className="text-action"
                    onClick={() => setActivePage("Habits")}
                  >
                    View all <ChevronRight size={13} />
                  </button>
                </div>

                <div style={{ marginBottom: 15 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 11,
                      marginBottom: 9,
                    }}
                  >
                    <span style={{ color: "var(--muted)" }}>
                      Habits completed
                    </span>
                    <span style={{ color: "var(--green)" }}>
                      {completedHabits}/{habits.length}
                    </span>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${habitProgress}%`,
                        background: "var(--green)",
                      }}
                    />
                  </div>
                </div>

                {habitsLoading ? (
                  <div className="task-meta">Loading your habits...</div>
                ) : habits.length === 0 ? (
                  <div className="task-meta">
                    No habits yet. Start building your routine.
                  </div>
                ) : (
                  habits.map((habit) => (
                    <div className="habit-row" key={habit.id}>
                      <div className="habit-emoji">{habit.emoji}</div>

                      <div className="habit-info">
                        <div className="habit-name">{habit.name}</div>
                        <div className="habit-frequency">
                          {habit.frequency}
                        </div>
                      </div>

                      <button
                        className={`habit-button ${
                          habit.done ? "done" : ""
                        }`}
                        onClick={() => toggleHabit(habit.id)}
                        aria-label={`Toggle ${habit.name}`}
                      >
                        <Check size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* PRODUCTIVITY + UPCOMING */}
            <section className="bottom-grid">
              <div className="section-card">
                <div className="section-header">
                  <div>
                    <h3 className="section-title">Weekly productivity</h3>
                    <div className="section-description">
                      Your task activity over the last seven days.
                    </div>
                  </div>

                  <TrendingUp size={19} color="var(--muted)" />
                </div>

                {overviewLoading ? (
                  <div className="task-meta">Loading weekly activity...</div>
                ) : (
                  <>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-end",
                        justifyContent: "space-between",
                        gap: 12,
                        height: 150,
                        padding: "15px 4px 0",
                      }}
                    >
                      {weeklyActivity.map((day) => {
                        const height =
                          day.total > 0
                            ? Math.max(
                                8,
                                (day.completed / weeklyMax) * 115
                              )
                            : 4;

                        return (
                          <div
                            key={day.date}
                            title={`${day.completed} of ${day.total} tasks completed`}
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              justifyContent: "flex-end",
                              gap: 9,
                              flex: 1,
                              height: "100%",
                            }}
                          >
                            <span
                              style={{
                                fontSize: 10,
                                color: "var(--muted)",
                              }}
                            >
                              {day.completed > 0 ? day.completed : ""}
                            </span>

                            <div
                              style={{
                                width: "min(25px, 75%)",
                                height: `${height}px`,
                                minHeight: 4,
                                borderRadius: "7px 7px 3px 3px",
                                background:
                                  day.completed > 0
                                    ? "linear-gradient(180deg, #d58ba0, #762d46)"
                                    : "rgba(160,120,135,.15)",
                                boxShadow:
                                  day.completed > 0
                                    ? "0 0 16px rgba(150,55,85,.22)"
                                    : "none",
                                transition: "height .3s ease",
                              }}
                            />

                            <span
                              style={{
                                fontSize: 10,
                                color: "var(--muted)",
                              }}
                            >
                              {day.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div
                      style={{
                        marginTop: 15,
                        paddingTop: 14,
                        borderTop: "1px solid rgba(180,130,145,.12)",
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 11,
                        color: "var(--muted)",
                      }}
                    >
                      <span>
                        {weeklyActivity.reduce(
                          (sum, day) => sum + day.completed,
                          0
                        )}{" "}
                        tasks completed this week
                      </span>
                      <span>
                        {weeklyActivity.reduce(
                          (sum, day) => sum + day.total,
                          0
                        )}{" "}
                        scheduled
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="section-card">
                <div className="section-header">
                  <div>
                    <h3 className="section-title">Coming up</h3>
                    <div className="section-description">
                      Your upcoming reminders.
                    </div>
                  </div>

                  <button
                    className="text-action"
                    onClick={() => setActivePage("Reminders")}
                  >
                    View all <ChevronRight size={13} />
                  </button>
                </div>

                {overviewLoading ? (
                  <div className="task-meta">Loading reminders...</div>
                ) : upcomingReminders.length === 0 ? (
                  <div className="task-meta">
                    You're all caught up. No upcoming reminders.
                  </div>
                ) : (
                  <div className="task-list">
                    {upcomingReminders.map((reminder) => (
                      <div className="task-row" key={reminder.id}>
                        <div
                          className="stat-icon"
                          style={{
                            width: 34,
                            height: 34,
                            minWidth: 34,
                          }}
                        >
                          <Clock3 size={15} />
                        </div>

                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="task-name">
                            {reminder.title}
                          </div>
                          <div className="task-meta">
                            {new Date(reminder.due_at).toLocaleString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                                hour: "numeric",
                                minute: "2-digit",
                              }
                            )}
                          </div>
                        </div>

                        <span
                          style={{
                            fontSize: 10,
                            color:
                              reminder.priority === "high"
                                ? "#d58ba0"
                                : "#9d96a0",
                            textTransform: "capitalize",
                          }}
                        >
                          {reminder.priority}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* ACTIVITY HEATMAP */}
            <section className="bottom-grid">
              <div className="section-card activity-heatmap-card">
                <ActivityHeatmap />
              </div>

              <div className="section-card">
                <div className="section-header">
                  <div>
                    <h3 className="section-title">Today's balance</h3>
                    <div className="section-description">
                      A quick look at your day.
                    </div>
                  </div>
                  <Sparkles size={18} color="var(--muted)" />
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 12,
                    marginTop: 20,
                  }}
                >
                  <div
                    style={{
                      padding: 15,
                      borderRadius: 14,
                      background: "var(--soft)",
                    }}
                  >
                    <CheckCircle2 size={18} color="var(--green)" />
                    <div
                      style={{
                        fontSize: 22,
                        fontWeight: 700,
                        marginTop: 10,
                      }}
                    >
                      {taskProgress}%
                    </div>
                    <div className="task-meta">Task progress</div>
                  </div>

                  <div
                    style={{
                      padding: 15,
                      borderRadius: 14,
                      background: "var(--soft)",
                    }}
                  >
                    <Flame size={18} color="var(--green)" />
                    <div
                      style={{
                        fontSize: 22,
                        fontWeight: 700,
                        marginTop: 10,
                      }}
                    >
                      {habitProgress}%
                    </div>
                    <div className="task-meta">Habit progress</div>
                  </div>
                </div>

                <button
                  className="text-action"
                  style={{ marginTop: 18 }}
                  onClick={() => setActivePage("Analytics")}
                >
                  Explore your analytics <ChevronRight size={13} />
                </button>
              </div>
            </section>

            <div
              style={{
                textAlign: "center",
                color: "var(--muted)",
                fontSize: 10,
                marginTop: 35,
                paddingBottom: 15,
              }}
            >
              LUMORA © 2026 · YOUR LIFE, YOUR PACE.
            </div>
          </>
        ) : activePage === "Lumora AI" ? (
  <AIChat />
) : activePage === "Daily Log" ? (
          <>
            {taskError && (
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
                {taskError}
              </div>
            )}

            {tasksLoading ? (
              <div className="section-card" style={{ padding: 30 }}>
                Loading your tasks...
              </div>
            ) : (
              <DailyLog
                tasks={tasks}
                onToggle={toggleTask}
                onAdd={addTask}
                onEdit={editTask}
                onDelete={removeTask}
              />
            )}
          </>
        ) : activePage === "Habits" ? (
          <>
            {habitError && (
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
                {habitError}
              </div>
            )}

            {habitsLoading ? (
              <div className="section-card" style={{ padding: 30 }}>
                Loading your habits...
              </div>
            ) : (
              <Habits
                habits={habits}
                onToggle={toggleHabit}
                onAdd={addHabit}
                onEdit={editHabit}
                onDelete={removeHabit}
              />
            )}
          </>
        ) : activePage === "Fitness" ? (
          <Fitness />
        ) : activePage === "Reminders" ? (
          <Reminders />
        ) : activePage === "Finance" ? (
          <Finance />
        ) : activePage === "Goals" ? (
        <Goals />
        ) : activePage === "Self Care" ? (
       <SelfCare />
        ) : activePage === "Analytics" ? (
        <Analytics />
        ) : activePage === "Notes" ? (
          <Notes />
        ) : activePage === "Settings" ? (
          <Settingss />
        ) : (
          <section className="section-card empty-module">
            <div>
              <div className="empty-module-icon">
                <Sparkles size={25} />
              </div>

              <h2
                style={{
                  fontFamily: "Outfit",
                  fontSize: 22,
                  margin: "0 0 9px",
                }}
              >
                {pageTitles[activePage] || activePage}
              </h2>

              <p
                style={{
                  color: "var(--muted)",
                  fontSize: 13,
                  lineHeight: 1.7,
                  maxWidth: 360,
                  margin: "0 auto",
                }}
              >
                This space is being prepared. We're building each Lumora
                module carefully, one feature at a time.
              </p>

              <button
                className="primary-button"
                onClick={() => setActivePage("Overview")}
              >
                Back to overview <ChevronRight size={15} />
              </button>
            </div>
          </section>
        )}
            </main>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="mobile-bottom-nav">
        <button
          className={`mobile-nav-item ${activePage === "Overview" ? "active" : ""}`}
          onClick={() => {
            setActivePage("Overview");
            setMobileMoreOpen(false);
          }}
        >
          <LayoutDashboard size={20} />
          <span>Home</span>
        </button>

        <button
          className={`mobile-nav-item ${activePage === "Daily Log" ? "active" : ""}`}
          onClick={() => {
            setActivePage("Daily Log");
            setMobileMoreOpen(false);
          }}
        >
          <CalendarDays size={20} />
          <span>Daily Log</span>
        </button>

        <button
          className={`mobile-nav-item ${activePage === "Fitness" ? "active" : ""}`}
          onClick={() => {
            setActivePage("Fitness");
            setMobileMoreOpen(false);
          }}
        >
          <Dumbbell size={20} />
          <span>Fitness</span>
        </button>

        <button
          className={`mobile-nav-item ${activePage === "Reminders" ? "active" : ""}`}
          onClick={() => {
            setActivePage("Reminders");
            setMobileMoreOpen(false);
          }}
        >
          <Bell size={20} />
          <span>Reminders</span>
        </button>

        <button
          className={`mobile-nav-item ${
            mobileMoreOpen ||
            !["Overview", "Daily Log", "Fitness", "Reminders"].includes(activePage)
              ? "active"
              : ""
          }`}
          onClick={() => setMobileMoreOpen((current) => !current)}
        >
          {mobileMoreOpen ? <X size={20} /> : <Menu size={20} />}
          <span>More</span>
        </button>
      </nav>

      {mobileMoreOpen && (
        <>
          <div
            className="mobile-more-backdrop"
            onClick={() => setMobileMoreOpen(false)}
          />

          <div className="mobile-more-panel">
            <div className="mobile-more-heading">
              <div>
                <span>EXPLORE LUMORA</span>
                <p>Your other spaces</p>
              </div>

              <button
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Close menu"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mobile-more-grid">
              {navigation
                .filter((item) =>
                  !["Overview", "Daily Log", "Fitness", "Reminders"].includes(item.name)
                )
                .map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.name}
                      className={`mobile-more-item ${
                        activePage === item.name ? "active" : ""
                      }`}
                      onClick={() => {
                        setActivePage(item.name);
                        setMobileMoreOpen(false);
                      }}
                    >
                      <Icon size={19} />
                      <span>{item.name}</span>
                    </button>
                  );
                })}

              <button
                className={`mobile-more-item ${
                  activePage === "Settings" ? "active" : ""
                }`}
                onClick={() => {
                  setActivePage("Settings");
                  setMobileMoreOpen(false);
                }}
              >
                <Settings size={19} />
                <span>Settings</span>
              </button>
            </div>
          </div>
        </>
      )}

    </div>
  );
}
