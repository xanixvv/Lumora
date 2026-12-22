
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
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

import {
  createReminder as createReminderAction,
  updateReminder as updateReminderAction,
  toggleReminder as toggleReminderAction,
  deleteReminder as deleteReminderAction,
} from "@/app/reminders/actions";

type Reminder = {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  priority: "Low" | "Medium" | "High";
  category: string;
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

function getTodayKey() {
  const today = new Date();

  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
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

  const localDate = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

  const localTime = [
    String(date.getHours()).padStart(2, "0"),
    String(date.getMinutes()).padStart(2, "0"),
  ].join(":");

  return { date: localDate, time: localTime };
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
  };
}

export default function Reminders() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [filter, setFilter] = useState<Filter>("All");
  const [showForm, setShowForm] = useState(false);
  const [todayKey, setTodayKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [priority, setPriority] =
    useState<Reminder["priority"]>("Medium");
  const [category, setCategory] = useState("Personal");

  // LOAD REMINDERS FROM SUPABASE
  useEffect(() => {
    setTodayKey(getTodayKey());

    let active = true;

    async function loadReminders() {
      setLoading(true);
      setError("");

      const supabase = createClient();

      const { data, error } = await supabase
        .from("reminders")
        .select(
          "id, title, description, due_at, priority, category, completed"
        )
        .order("due_at", { ascending: true });

      if (!active) return;

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      setReminders((data || []).map(mapReminder));
      setLoading(false);
    }

    loadReminders();

    return () => {
      active = false;
    };
  }, []);

  const isOverdue = (reminder: Reminder) =>
    !reminder.completed &&
    Boolean(todayKey) &&
    reminder.date < todayKey;

  const isUpcoming = (reminder: Reminder) =>
    !reminder.completed &&
    Boolean(todayKey) &&
    reminder.date >= todayKey;

  const completedCount = reminders.filter(
    (reminder) => reminder.completed
  ).length;

  const upcomingCount = reminders.filter(isUpcoming).length;
  const overdueCount = reminders.filter(isOverdue).length;

  const filteredReminders = useMemo(() => {
    const filtered = reminders.filter((reminder) => {
      if (filter === "Completed") return reminder.completed;
      if (filter === "Overdue") return isOverdue(reminder);
      if (filter === "Upcoming") return isUpcoming(reminder);
      return true;
    });

    return [...filtered].sort((a, b) => {
      const first = `${a.date} ${a.time}`;
      const second = `${b.date} ${b.time}`;

      return first.localeCompare(second);
    });
  }, [reminders, filter, todayKey]);

  function resetForm() {
    setTitle("");
    setDescription("");
    setDate("");
    setTime("");
    setPriority("Medium");
    setCategory("Personal");
    setEditingId(null);
    setShowForm(false);
  }

  function openNewForm() {
    resetForm();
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
    setShowForm(true);
  }

  async function saveReminder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim() || !date) return;

    setError("");

    const dueAt = getLocalDateTime(date, time);

    const payload = {
      title: title.trim(),
      description: description.trim(),
      dueAt,
      priority: priority.toLowerCase() as "low" | "medium" | "high",
      category,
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
        err instanceof Error ? err.message : "Could not save reminder."
      );
    }
  }

  async function handleToggleReminder(reminder: Reminder) {
    const newCompleted = !reminder.completed;
    const previous = reminders;

    setError("");

    setReminders((current) =>
      current.map((item) =>
        item.id === reminder.id
          ? { ...item, completed: newCompleted }
          : item
      )
    );

    try {
      await toggleReminderAction(reminder.id, newCompleted);
    } catch (err) {
      setReminders(previous);
      setError(
        err instanceof Error ? err.message : "Could not update reminder."
      );
    }
  }

  async function handleDeleteReminder(id: string) {
    if (!window.confirm("Are you sure you want to delete this reminder?")) {
      return;
    }

    const previous = reminders;

    setError("");

    setReminders((current) =>
      current.filter((item) => item.id !== id)
    );

    try {
      await deleteReminderAction(id);
    } catch (err) {
      setReminders(previous);
      setError(
        err instanceof Error ? err.message : "Could not delete reminder."
      );
    }
  }

  const formatDate = (dateString: string) => {
    const reminderDate = new Date(`${dateString}T00:00:00`);

    return reminderDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getDateLabel = (reminder: Reminder) => {
    if (reminder.completed) return "Completed";
    if (isOverdue(reminder)) return "Overdue";
    if (reminder.date === todayKey) return "Today";

    return formatDate(reminder.date);
  };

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
        <div
          style={{
            padding: "12px 16px",
            marginBottom: 16,
            borderRadius: 12,
            background: "rgba(241,142,150,.1)",
            color: "#f18e96",
            fontSize: 13,
          }}
        >
          {error}
        </div>
      )}

      <div className="reminder-stats">
        <div className="reminder-stat-card">
          <div className="reminder-stat-top">
            <span>Total reminders</span>
            <ListTodo size={17} />
          </div>
          <strong>{reminders.length}</strong>
          <small>Everything on your list</small>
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
          <small>Things you've taken care of</small>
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
          ) : filteredReminders.length > 0 ? (
            filteredReminders.map((reminder) => (
              <article
                key={reminder.id}
                className={`reminder-item ${
                  reminder.completed ? "is-completed" : ""
                } ${isOverdue(reminder) ? "is-overdue" : ""}`}
              >
                <button
                  className={`reminder-check ${
                    reminder.completed ? "checked" : ""
                  }`}
                  onClick={() => handleToggleReminder(reminder)}
                  aria-label={
                    reminder.completed
                      ? "Mark as incomplete"
                      : "Mark as completed"
                  }
                >
                  {reminder.completed ? (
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
                      {getDateLabel(reminder)}
                    </span>

                    {reminder.time && (
                      <span>
                        <Clock3 size={13} />
                        {reminder.time}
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
            ))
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
                    onChange={(event) => setCategory(event.target.value)}
                  >
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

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
                >
                  {editingId ? <Check size={16} /> : <Plus size={16} />}

                  {editingId ? "Save changes" : "Create reminder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
