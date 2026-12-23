
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Plus,
  CalendarDays,
  Clock3,
  Check,
  Trash2,
  Circle,
  AlertCircle,
  CheckCircle2,
  ListTodo,
  X,
  Pencil,
  Repeat,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

import {
  createReminder as createReminderAction,
  updateReminder as updateReminderAction,
  toggleReminder as toggleReminderAction,
  deleteReminder as deleteReminderAction,
  type ReminderData,
} from "@/app/reminders/actions";

type Frequency =
  | "none"
  | "daily"
  | "weekdays"
  | "weekly"
  | "monthly"
  | "custom";

type RepeatUnit = "days" | "weeks" | "months";

type Reminder = {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  priority: "Low" | "Medium" | "High";
  category: string;
  completed: boolean;
  repeatFrequency: Frequency;
  repeatInterval: number;
  repeatUnit: RepeatUnit;
  repeatDays: number[];
  repeatUntil: string | null;
};

type Occurrence = {
  reminder: Reminder;
  date: string;
  completed: boolean;
};

type Filter = "All" | "Upcoming" | "Overdue" | "Completed";

const categories = [
  "Personal",
  "Work",
  "Study",
  "Health",
  "Finance",
  "Other",
];

const weekdays = [
  { label: "Sun", value: 0 },
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
];

function getTodayKey() {
  const today = new Date();

  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
}

function addDays(dateString: string, amount: number) {
  const date = new Date(`${dateString}T12:00:00`);
  date.setDate(date.getDate() + amount);
  return getDateKey(date);
}

function getDateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function getLocalDateTime(date: string, time: string) {
  return `${date}T${time || "09:00"}:00`;
}

function getDateAndTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return { date: "", time: "" };
  }

  return {
    date: getDateKey(date),
    time: [
      String(date.getHours()).padStart(2, "0"),
      String(date.getMinutes()).padStart(2, "0"),
    ].join(":"),
  };
}

function mapReminder(item: any): Reminder {
  const dateTime = getDateAndTime(item.due_at);

  return {
    id: item.id,
    title: item.title,
    description: item.description || "",
    date: dateTime.date,
    time: dateTime.time,
    priority:
      item.priority === "high"
        ? "High"
        : item.priority === "low"
          ? "Low"
          : "Medium",
    category: item.category || "Personal",
    completed: Boolean(item.completed),
    repeatFrequency: item.repeat_frequency || "none",
    repeatInterval: item.repeat_interval || 1,
    repeatUnit: item.repeat_unit || "days",
    repeatDays: item.repeat_days || [],
    repeatUntil: item.repeat_until || null,
  };
}

function isOccurrence(reminder: Reminder, date: string) {
  if (date < reminder.date) return false;

  if (reminder.repeatUntil && date > reminder.repeatUntil) {
    return false;
  }

  if (reminder.repeatFrequency === "none") {
    return date === reminder.date;
  }

  const start = new Date(`${reminder.date}T12:00:00`);
  const current = new Date(`${date}T12:00:00`);

  const difference = Math.round(
    (current.getTime() - start.getTime()) / 86400000
  );

  if (reminder.repeatFrequency === "daily") {
    return difference % reminder.repeatInterval === 0;
  }

  if (reminder.repeatFrequency === "weekdays") {
    return current.getDay() >= 1 && current.getDay() <= 5;
  }

  if (reminder.repeatFrequency === "weekly") {
    const selectedDays =
      reminder.repeatDays.length > 0
        ? reminder.repeatDays
        : [start.getDay()];

    const weekStart = new Date(start);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());

    const currentWeek = new Date(current);
    currentWeek.setDate(currentWeek.getDate() - currentWeek.getDay());

    const weeksDifference = Math.round(
      (currentWeek.getTime() - weekStart.getTime()) / 604800000
    );

    return (
      weeksDifference % reminder.repeatInterval === 0 &&
      selectedDays.includes(current.getDay())
    );
  }

  if (reminder.repeatFrequency === "monthly") {
    const monthsDifference =
      (current.getFullYear() - start.getFullYear()) * 12 +
      current.getMonth() -
      start.getMonth();

    return (
      monthsDifference % reminder.repeatInterval === 0 &&
      current.getDate() === start.getDate()
    );
  }

  if (reminder.repeatFrequency === "custom") {
    if (reminder.repeatUnit === "days") {
      return difference % reminder.repeatInterval === 0;
    }

    if (reminder.repeatUnit === "weeks") {
      const selectedDays =
        reminder.repeatDays.length > 0
          ? reminder.repeatDays
          : [start.getDay()];

      const weekStart = new Date(start);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());

      const currentWeek = new Date(current);
      currentWeek.setDate(currentWeek.getDate() - currentWeek.getDay());

      const weeksDifference = Math.round(
        (currentWeek.getTime() - weekStart.getTime()) / 604800000
      );

      return (
        weeksDifference % reminder.repeatInterval === 0 &&
        selectedDays.includes(current.getDay())
      );
    }

    const monthsDifference =
      (current.getFullYear() - start.getFullYear()) * 12 +
      current.getMonth() -
      start.getMonth();

    return (
      monthsDifference % reminder.repeatInterval === 0 &&
      current.getDate() === start.getDate()
    );
  }

  return false;
}

/**
 * Returns only ONE pending occurrence for a recurring reminder.
 *
 * Completed occurrences are skipped.
 * Missed, uncompleted occurrences remain overdue.
 * Completing the current occurrence advances the reminder
 * to its next scheduled date.
 */
function generateOccurrences(
  reminder: Reminder,
  completedKeys: Set<string>,
  today: string
): Occurrence[] {
  // One-time reminders behave exactly as before.
  if (reminder.repeatFrequency === "none") {
    return [
      {
        reminder,
        date: reminder.date,
        completed: reminder.completed,
      },
    ];
  }

  // Scan at least a year beyond today, or a year beyond
  // the reminder's start date if it starts in the future.
  const scanStart = reminder.date > today ? reminder.date : today;

  let endDate = addDays(scanStart, 365);

  // Respect the user's repeat end date.
  if (reminder.repeatUntil && reminder.repeatUntil < endDate) {
    endDate = reminder.repeatUntil;
  }

  let cursor = reminder.date;
  let iterations = 0;

  while (cursor <= endDate && iterations < 50000) {
    if (isOccurrence(reminder, cursor)) {
      const key = `${reminder.id}:${cursor}`;

      // Return the FIRST scheduled occurrence that has not
      // been completed. Do not generate a stack of dates.
      if (!completedKeys.has(key)) {
        return [
          {
            reminder,
            date: cursor,
            completed: false,
          },
        ];
      }
    }

    cursor = addDays(cursor, 1);
    iterations++;
  }

  // All scheduled occurrences in the available range
  // have been completed, or the repeat schedule has ended.
  return [];
}

function formatDate(dateString: string) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
}

function getRepeatLabel(reminder: Reminder) {
  switch (reminder.repeatFrequency) {
    case "daily":
      return reminder.repeatInterval === 1
        ? "Daily"
        : `Every ${reminder.repeatInterval} days`;

    case "weekdays":
      return "Weekdays";

    case "weekly":
      return reminder.repeatInterval === 1
        ? "Weekly"
        : `Every ${reminder.repeatInterval} weeks`;

    case "monthly":
      return reminder.repeatInterval === 1
        ? "Monthly"
        : `Every ${reminder.repeatInterval} months`;

    case "custom":
      return `Every ${reminder.repeatInterval} ${reminder.repeatUnit}`;

    default:
      return "One-time";
  }
}

export default function Reminders() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [completedKeys, setCompletedKeys] = useState<Set<string>>(
    new Set()
  );

  const [filter, setFilter] = useState<Filter>("All");
  const [showForm, setShowForm] = useState(false);
  const [todayKey, setTodayKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [priority, setPriority] =
    useState<Reminder["priority"]>("Medium");
  const [category, setCategory] = useState("Personal");

  const [repeatFrequency, setRepeatFrequency] =
    useState<Frequency>("none");
  const [repeatInterval, setRepeatInterval] = useState(1);
  const [repeatUnit, setRepeatUnit] =
    useState<RepeatUnit>("days");
  const [repeatDays, setRepeatDays] = useState<number[]>([]);
  const [repeatUntil, setRepeatUntil] = useState("");

  useEffect(() => {
    setTodayKey(getTodayKey());

    let active = true;

    async function loadReminders() {
      setLoading(true);
      setError("");

      const supabase = createClient();

      const [
        { data, error: reminderError },
        { data: completionData, error: completionError },
      ] = await Promise.all([
        supabase
          .from("reminders")
          .select(
            "id, title, description, due_at, priority, category, completed, repeat_frequency, repeat_interval, repeat_unit, repeat_days, repeat_until"
          )
          .order("due_at", { ascending: true }),

        supabase
          .from("reminder_completions")
          .select("reminder_id, occurrence_date"),
      ]);

      if (!active) return;

      if (reminderError || completionError) {
        setError(
          reminderError?.message ||
            completionError?.message ||
            "Could not load reminders."
        );
        setLoading(false);
        return;
      }

      setReminders((data || []).map(mapReminder));

      setCompletedKeys(
        new Set(
          (completionData || []).map(
            (item) => `${item.reminder_id}:${item.occurrence_date}`
          )
        )
      );

      setLoading(false);
    }

    loadReminders();

    return () => {
      active = false;
    };
  }, []);

  const occurrences = useMemo(() => {
    if (!todayKey) return [];

    return reminders.flatMap((reminder) =>
      generateOccurrences(reminder, completedKeys, todayKey)
    );
  }, [reminders, completedKeys, todayKey]);

  const isOverdue = (item: Occurrence) =>
    !item.completed && item.date < todayKey;

  const isUpcoming = (item: Occurrence) =>
    !item.completed && item.date >= todayKey;

  const completedCount = occurrences.filter(
    (item) => item.completed
  ).length;

  const upcomingCount = occurrences.filter(isUpcoming).length;
  const overdueCount = occurrences.filter(isOverdue).length;

  const filteredOccurrences = useMemo(() => {
    const filtered = occurrences.filter((item) => {
      if (filter === "Completed") return item.completed;
      if (filter === "Overdue") return isOverdue(item);
      if (filter === "Upcoming") return isUpcoming(item);
      return true;
    });

    return [...filtered].sort((a, b) =>
      `${a.date} ${a.reminder.time}`.localeCompare(
        `${b.date} ${b.reminder.time}`
      )
    );
  }, [occurrences, filter, todayKey]);

  function resetForm() {
    setTitle("");
    setDescription("");
    setDate("");
    setTime("");
    setPriority("Medium");
    setCategory("Personal");
    setRepeatFrequency("none");
    setRepeatInterval(1);
    setRepeatUnit("days");
    setRepeatDays([]);
    setRepeatUntil("");
    setEditingId(null);
    setShowForm(false);
  }

  function openNewForm() {
    resetForm();
    setDate(todayKey || getTodayKey());
    setShowForm(true);
  }

  function openEditForm(reminder: Reminder) {
    setEditingId(reminder.id);
    setTitle(reminder.title);
    setDescription(reminder.description);
    setDate(reminder.date);
    setTime(reminder.time);
    setPriority(reminder.priority);
    setCategory(reminder.category);
    setRepeatFrequency(reminder.repeatFrequency);
    setRepeatInterval(reminder.repeatInterval);
    setRepeatUnit(reminder.repeatUnit);
    setRepeatDays(reminder.repeatDays);
    setRepeatUntil(reminder.repeatUntil || "");
    setShowForm(true);
  }

  function toggleRepeatDay(day: number) {
    setRepeatDays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day].sort()
    );
  }

  async function saveReminder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim() || !date || saving) return;

    if (
      (repeatFrequency === "weekly" ||
        (repeatFrequency === "custom" && repeatUnit === "weeks")) &&
      repeatDays.length === 0
    ) {
      setError("Choose at least one weekday for your weekly reminder.");
      return;
    }

    setSaving(true);
    setError("");

    const payload: ReminderData = {
      title: title.trim(),
      description: description.trim(),
      dueAt: getLocalDateTime(date, time),
      priority: priority.toLowerCase() as "low" | "medium" | "high",
      category,
      repeatFrequency,
      repeatInterval,
      repeatUnit,
      repeatDays,
      repeatUntil: repeatUntil || null,
    };

    try {
      if (editingId) {
        const updated = await updateReminderAction(editingId, payload);

        setReminders((current) =>
          current.map((item) =>
            item.id === editingId ? mapReminder(updated) : item
          )
        );
      } else {
        const created = await createReminderAction(payload);

        setReminders((current) => [
          ...current,
          mapReminder(created),
        ]);
      }

      resetForm();
      setFilter("All");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save reminder."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleReminder(item: Occurrence) {
    const reminder = item.reminder;
    const newCompleted = !item.completed;

    const key = `${reminder.id}:${item.date}`;
    const previous = new Set(completedKeys);

    if (reminder.repeatFrequency === "none") {
      setReminders((current) =>
        current.map((entry) =>
          entry.id === reminder.id
            ? { ...entry, completed: newCompleted }
            : entry
        )
      );
    } else {
      setCompletedKeys((current) => {
        const next = new Set(current);

        if (newCompleted) next.add(key);
        else next.delete(key);

        return next;
      });
    }

    setError("");

    try {
      await toggleReminderAction(
        reminder.id,
        newCompleted,
        item.date
      );
    } catch (err) {
      if (reminder.repeatFrequency === "none") {
        setReminders((current) =>
          current.map((entry) =>
            entry.id === reminder.id
              ? { ...entry, completed: !newCompleted }
              : entry
          )
        );
      } else {
        setCompletedKeys(previous);
      }

      setError(
        err instanceof Error
          ? err.message
          : "Could not update reminder."
      );
    }
  }

  async function handleDeleteReminder(id: string) {
    if (!window.confirm("Are you sure you want to delete this reminder?")) {
      return;
    }

    const previous = reminders;

    setReminders((current) =>
      current.filter((item) => item.id !== id)
    );

    setError("");

    try {
      await deleteReminderAction(id);

      setCompletedKeys((current) => {
        const next = new Set(current);

        for (const key of next) {
          if (key.startsWith(`${id}:`)) next.delete(key);
        }

        return next;
      });
    } catch (err) {
      setReminders(previous);
      setError(
        err instanceof Error
          ? err.message
          : "Could not delete reminder."
      );
    }
  }

  function getDateLabel(item: Occurrence) {
    if (item.completed) return "Completed";
    if (isOverdue(item)) return "Overdue";
    if (item.date === todayKey) return "Today";

    return formatDate(item.date);
  }

  const filters: Filter[] = [
    "All",
    "Upcoming",
    "Overdue",
    "Completed",
  ];

  return (
    <section className="reminders-page">
      <div className="reminders-heading">
        <div>
          <div className="reminders-eyebrow">
            <Bell size={14} />
            STAY ON TRACK
          </div>

          <h1>
            Reminders<span>.</span>
          </h1>

          <p>
            Keep track of what matters. One reminder at a time.
          </p>
        </div>

        <button
          className="reminder-add-button"
          onClick={openNewForm}
        >
          <Plus size={17} />
          Add reminder
        </button>
      </div>

      {error && (
        <div className="reminder-error-message">
          {error}
        </div>
      )}

      <div className="reminder-stats">
        <div className="reminder-stat-card">
          <div className="reminder-stat-top">
            <span>Total reminders</span>
            <ListTodo size={17} />
          </div>
          <strong>{occurrences.length}</strong>
          <small>Active scheduled reminders</small>
        </div>

        <div className="reminder-stat-card">
          <div className="reminder-stat-top">
            <span>Upcoming</span>
            <CalendarDays size={17} />
          </div>
          <strong>{upcomingCount}</strong>
          <small>Still on your schedule</small>
        </div>

        <div className="reminder-stat-card">
          <div className="reminder-stat-top">
            <span>Overdue</span>
            <AlertCircle size={17} />
          </div>
          <strong>{overdueCount}</strong>
          <small>Need your attention</small>
        </div>

        <div className="reminder-stat-card">
          <div className="reminder-stat-top">
            <span>Completed</span>
            <CheckCircle2 size={17} />
          </div>
          <strong>{completedCount}</strong>
          <small>Completed one-time reminders</small>
        </div>
      </div>

      <div className="reminders-content">
        <div className="reminders-list-header">
          <div>
            <h2>Your reminders</h2>
            <p>Manage your upcoming responsibilities.</p>
          </div>

          <div className="reminder-filter-tabs">
            {filters.map((item) => (
              <button
                key={item}
                className={filter === item ? "active" : ""}
                onClick={() => setFilter(item)}
              >
                {item}

                {item === "Overdue" && overdueCount > 0 && (
                  <span className="filter-count">
                    {overdueCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="reminder-list">
          {loading ? (
            <div className="reminder-empty">
              <div className="reminder-empty-icon">
                <Bell size={24} />
              </div>
              <h3>Loading reminders...</h3>
              <p>Fetching your saved reminders.</p>
            </div>
          ) : filteredOccurrences.length > 0 ? (
            filteredOccurrences.map((item) => {
              const reminder = item.reminder;

              return (
                <article
                  key={`${reminder.id}:${item.date}`}
                  className={`reminder-item ${
                    item.completed ? "is-completed" : ""
                  } ${isOverdue(item) ? "is-overdue" : ""}`}
                >
                  <button
                    className={`reminder-check ${
                      item.completed ? "checked" : ""
                    }`}
                    onClick={() => handleToggleReminder(item)}
                    aria-label={
                      item.completed
                        ? "Mark as incomplete"
                        : "Mark as completed"
                    }
                  >
                    {item.completed ? (
                      <Check size={15} />
                    ) : (
                      <Circle size={19} />
                    )}
                  </button>

                  <div className="reminder-main">
                    <div className="reminder-title-row">
                      <h3>{reminder.title}</h3>

                      <span
                        className={`priority-tag priority-${reminder.priority.toLowerCase()}`}
                      >
                        {reminder.priority}
                      </span>
                    </div>

                    {reminder.description && (
                      <p className="reminder-description">
                        {reminder.description}
                      </p>
                    )}

                    <div className="reminder-meta">
                      <span className="reminder-category">
                        {reminder.category}
                      </span>

                      <span>
                        <CalendarDays size={13} />
                        {getDateLabel(item)}
                      </span>

                      {reminder.time && (
                        <span>
                          <Clock3 size={13} />
                          {reminder.time}
                        </span>
                      )}

                      {reminder.repeatFrequency !== "none" && (
                        <span className="reminder-repeat-tag">
                          <Repeat size={12} />
                          {getRepeatLabel(reminder)}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    className="reminder-delete"
                    onClick={() => openEditForm(reminder)}
                    aria-label="Edit reminder"
                    title="Edit reminder"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    className="reminder-delete"
                    onClick={() => handleDeleteReminder(reminder.id)}
                    aria-label="Delete reminder"
                    title="Delete reminder"
                  >
                    <Trash2 size={16} />
                  </button>
                </article>
              );
            })
          ) : (
            <div className="reminder-empty">
              <div className="reminder-empty-icon">
                <Bell size={24} />
              </div>

              <h3>
                {filter === "All"
                  ? "Nothing on your list yet"
                  : `No ${filter.toLowerCase()} reminders`}
              </h3>

              <p>
                {filter === "All"
                  ? "Add a reminder and give your future self a little help."
                  : "You're all clear here. Check another filter or add a reminder."}
              </p>

              {filter === "All" && (
                <button
                  className="reminder-empty-button"
                  onClick={openNewForm}
                >
                  <Plus size={15} />
                  Create your first reminder
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div
          className="reminder-modal-backdrop"
          onClick={resetForm}
        >
          <div
            className="reminder-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="reminder-modal-header">
              <div>
                <span>
                  {editingId ? "MAKE A CHANGE" : "MAKE IT HAPPEN"}
                </span>

                <h2>
                  {editingId ? "Edit reminder" : "New reminder"}
                </h2>
              </div>

              <button
                type="button"
                className="reminder-modal-close"
                onClick={resetForm}
                aria-label="Close form"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveReminder}>
              <label>
                Reminder title
                <input
                  type="text"
                  placeholder="What do you need to remember?"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                />
              </label>

              <label>
                Description <span>(optional)</span>
                <textarea
                  placeholder="Add a little more detail..."
                  value={description}
                  onChange={(event) =>
                    setDescription(event.target.value)
                  }
                  rows={3}
                />
              </label>

              <div className="reminder-form-row">
                <label>
                  Date
                  <input
                    type="date"
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    required
                  />
                </label>

                <label>
                  Time <span>(optional)</span>
                  <input
                    type="time"
                    value={time}
                    onChange={(event) => setTime(event.target.value)}
                  />
                </label>
              </div>

              <div className="reminder-form-row">
                <label>
                  Priority
                  <select
                    value={priority}
                    onChange={(event) =>
                      setPriority(
                        event.target.value as Reminder["priority"]
                      )
                    }
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </label>

                <label>
                  Category
                  <select
                    value={category}
                    onChange={(event) =>
                      setCategory(event.target.value)
                    }
                  >
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="reminder-repeat-section">
                <div className="reminder-repeat-heading">
                  <div>
                    <span>REPEAT SCHEDULE</span>
                    <p>Choose how often this reminder returns.</p>
                  </div>
                  <Repeat size={19} />
                </div>

                <label>
                  Repeat
                  <select
                    value={repeatFrequency}
                    onChange={(event) =>
                      setRepeatFrequency(
                        event.target.value as Frequency
                      )
                    }
                  >
                    <option value="none">Never</option>
                    <option value="daily">Daily</option>
                    <option value="weekdays">Weekdays (Mon–Fri)</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="custom">Custom interval</option>
                  </select>
                </label>

                {(repeatFrequency === "weekly" ||
                  (repeatFrequency === "custom" &&
                    repeatUnit === "weeks")) && (
                  <div className="reminder-weekday-picker">
                    <span>REPEAT ON</span>

                    <div>
                      {weekdays.map((day) => (
                        <button
                          key={day.value}
                          type="button"
                          className={
                            repeatDays.includes(day.value)
                              ? "selected"
                              : ""
                          }
                          onClick={() => toggleRepeatDay(day.value)}
                        >
                          {day.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {repeatFrequency === "custom" && (
                  <div className="reminder-custom-repeat">
                    <label>
                      Every
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={repeatInterval}
                        onChange={(event) =>
                          setRepeatInterval(
                            Math.max(1, Number(event.target.value))
                          )
                        }
                      />
                    </label>

                    <label>
                      Interval
                      <select
                        value={repeatUnit}
                        onChange={(event) => {
                          setRepeatUnit(
                            event.target.value as RepeatUnit
                          );
                          setRepeatDays([]);
                        }}
                      >
                        <option value="days">Days</option>
                        <option value="weeks">Weeks</option>
                        <option value="months">Months</option>
                      </select>
                    </label>
                  </div>
                )}

                {repeatFrequency !== "none" && (
                  <label className="reminder-repeat-until">
                    End repeat date <span>(optional)</span>
                    <input
                      type="date"
                      min={date || undefined}
                      value={repeatUntil}
                      onChange={(event) =>
                        setRepeatUntil(event.target.value)
                      }
                    />
                  </label>
                )}

                {repeatFrequency !== "none" && (
                  <div className="reminder-repeat-preview">
                    <Repeat size={14} />
                    Repeats:{" "}
                    <strong>
                      {repeatFrequency === "custom"
                        ? `Every ${repeatInterval} ${repeatUnit}`
                        : getRepeatLabel({
                            id: "",
                            title: "",
                            description: "",
                            date,
                            time,
                            priority,
                            category,
                            completed: false,
                            repeatFrequency,
                            repeatInterval,
                            repeatUnit,
                            repeatDays,
                            repeatUntil: repeatUntil || null,
                          })}
                    </strong>
                    {repeatUntil && (
                      <> until {formatDate(repeatUntil)}</>
                    )}
                  </div>
                )}
              </div>

              {error && (
                <div className="reminder-form-error">
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </div>
              )}

              <div className="reminder-form-actions">
                <button
                  type="button"
                  className="reminder-cancel-button"
                  onClick={resetForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="reminder-submit-button"
                  disabled={saving}
                >
                  {editingId ? <Check size={16} /> : <Plus size={16} />}

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save changes"
                      : "Create reminder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
