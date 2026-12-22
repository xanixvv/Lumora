
"use client";

import { useState } from "react";
import {
  Plus,
  Check,
  Clock3,
  CalendarDays,
  Circle,
  CheckCircle2,
  ListTodo,
  Sparkles,
  Trash2,
  Pencil,
  X,
} from "lucide-react";

export type DailyTask = {
  id: string;
  name: string;
  category: string;
  time: string;
  done: boolean;
};

type DailyLogProps = {
  tasks: DailyTask[];
  onToggle: (id: string) => void;
  onAdd: (name: string, category: string, time: string) => void;
  onEdit: (
    id: string,
    name: string,
    category: string,
    time: string
  ) => void;
  onDelete: (id: string) => void;
};

const categories = [
  "Personal",
  "Work",
  "Learning",
  "Fitness",
  "Other",
];

export default function DailyLog({
  tasks,
  onToggle,
  onAdd,
  onEdit,
  onDelete,
}: DailyLogProps) {
  const [taskName, setTaskName] = useState("");
  const [category, setCategory] = useState("Personal");
  const [time, setTime] = useState("09:00");

  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState("All");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("Personal");
  const [editTime, setEditTime] = useState("09:00");

  const completed = tasks.filter((task) => task.done).length;
  const pending = tasks.length - completed;

  const progress =
    tasks.length > 0
      ? Math.round((completed / tasks.length) * 100)
      : 0;

  const filteredTasks = tasks.filter((task) => {
    if (filter === "Completed") return task.done;
    if (filter === "Pending") return !task.done;
    return true;
  });

  const formatTime = (value: string) => {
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

  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!taskName.trim()) return;

    onAdd(taskName.trim(), category, time);

    setTaskName("");
    setCategory("Personal");
    setTime("09:00");
    setShowForm(false);
  };

  const startEditing = (task: DailyTask) => {
    setEditingId(task.id);
    setEditName(task.name);
    setEditCategory(task.category);

    setEditTime(
      task.time && task.time.includes(":")
        ? (() => {
            const parsed = new Date(`2000-01-01 ${task.time}`);
            if (!Number.isNaN(parsed.getTime())) {
              return `${String(parsed.getHours()).padStart(2, "0")}:${String(parsed.getMinutes()).padStart(2, "0")}`;
            }
            return task.time.slice(0, 5);
          })()
        : "09:00"
    );
  };

  const handleEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!editingId || !editName.trim()) return;

    onEdit(
      editingId,
      editName.trim(),
      editCategory,
      editTime
    );

    setEditingId(null);
  };

  const date = new Date();

  return (
    <div className="daily-log-page">

      <section className="dl-intro">
        <div>
          <div className="dl-eyebrow">
            <CalendarDays size={14} />
            YOUR DAY, YOUR WAY
          </div>

          <h2>Make space for what matters.</h2>

          <p>
            Plan intentionally. Focus on what matters.
            Celebrate every little win.
          </p>
        </div>

        <div className="dl-date-card">
          <span className="dl-date-day">
            {date.toLocaleDateString("en-US", {
              weekday: "long",
            })}
          </span>

          <strong>
            {date.toLocaleDateString("en-US", {
              day: "2-digit",
            })}
          </strong>

          <span>
            {date.toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>
      </section>

      <section className="dl-summary-grid">
        <div className="dl-summary-card">
          <div className="dl-summary-icon blue">
            <ListTodo size={19} />
          </div>
          <span>Total tasks</span>
          <strong>{tasks.length}</strong>
          <small>On your agenda today</small>
        </div>

        <div className="dl-summary-card">
          <div className="dl-summary-icon green">
            <CheckCircle2 size={19} />
          </div>
          <span>Completed</span>
          <strong>{completed}</strong>
          <small>Tasks you've finished</small>
        </div>

        <div className="dl-summary-card">
          <div className="dl-summary-icon orange">
            <Clock3 size={19} />
          </div>
          <span>Remaining</span>
          <strong>{pending}</strong>
          <small>Still to be done</small>
        </div>
      </section>

      <section className="dl-progress-card">
        <div className="dl-progress-heading">
          <div>
            <div className="dl-progress-eyebrow">
              <Sparkles size={14} />
              DAILY PROGRESS
            </div>
            <h3>You're making progress.</h3>
            <p>Every completed task moves you forward.</p>
          </div>

          <div className="dl-progress-number">
            {progress}%
          </div>
        </div>

        <div className="dl-progress-track">
          <div
            className="dl-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="dl-progress-footer">
          <span>{completed} completed</span>
          <span>{pending} remaining</span>
        </div>
      </section>

      <section className="dl-tasks-card">
        <div className="dl-tasks-header">
          <div>
            <h3>Your tasks</h3>
            <p>Everything you want to get done today.</p>
          </div>

          <button
            className="dl-add-button"
            onClick={() => {
              setShowForm(!showForm);
              setEditingId(null);
            }}
          >
            <Plus size={16} />
            Add task
          </button>
        </div>

        {showForm && (
          <form className="dl-task-form" onSubmit={handleAdd}>
            <div className="dl-form-field dl-form-full">
              <label>WHAT NEEDS TO GET DONE?</label>
              <input
                autoFocus
                value={taskName}
                onChange={(e) => setTaskName(e.target.value)}
                placeholder="Give your task a name..."
                required
              />
            </div>

            <div className="dl-form-field">
              <label>CATEGORY</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>

            <div className="dl-form-field">
              <label>TIME</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>

            <div className="dl-form-actions">
              <button
                type="button"
                className="dl-cancel-button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button type="submit" className="dl-add-button">
                <Plus size={15} />
                Create task
              </button>
            </div>
          </form>
        )}

        <div className="dl-filter-row">
          {["All", "Pending", "Completed"].map((item) => (
            <button
              key={item}
              className={`dl-filter ${filter === item ? "active" : ""}`}
              onClick={() => setFilter(item)}
            >
              {item}
              {item === "All" && <span>{tasks.length}</span>}
              {item === "Pending" && <span>{pending}</span>}
              {item === "Completed" && <span>{completed}</span>}
            </button>
          ))}
        </div>

        <div className="dl-task-list">
          {filteredTasks.length === 0 ? (
            <div className="dl-empty-state">
              <CheckCircle2 size={28} />
              <strong>Nothing here right now.</strong>
              <span>
                {filter === "Completed"
                  ? "Complete a task and it will appear here."
                  : "You're all caught up. Enjoy the breathing room."}
              </span>
            </div>
          ) : (
            filteredTasks.map((task) => (
              <div
                key={task.id}
                className={`dl-task-row ${task.done ? "completed" : ""}`}
              >
                {editingId === task.id ? (
                  <form
                    className="dl-task-form"
                    onSubmit={handleEdit}
                  >
                    <div className="dl-form-field dl-form-full">
                      <label>TASK NAME</label>
                      <input
                        autoFocus
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        required
                      />
                    </div>

                    <div className="dl-form-field">
                      <label>CATEGORY</label>
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                      >
                        {categories.map((item) => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>
                    </div>

                    <div className="dl-form-field">
                      <label>TIME</label>
                      <input
                        type="time"
                        value={editTime}
                        onChange={(e) => setEditTime(e.target.value)}
                      />
                    </div>

                    <div className="dl-form-actions">
                      <button
                        type="button"
                        className="dl-cancel-button"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        className="dl-add-button"
                      >
                        <Check size={15} />
                        Save changes
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <button
                      className={`dl-task-check ${task.done ? "checked" : ""}`}
                      onClick={() => onToggle(task.id)}
                      aria-label={`Toggle ${task.name}`}
                    >
                      {task.done ? (
                        <Check size={15} />
                      ) : (
                        <Circle size={19} />
                      )}
                    </button>

                    <div className="dl-task-content">
                      <strong>{task.name}</strong>
                      <span>{task.category}</span>
                    </div>

                    <div className="dl-task-time">
                      <Clock3 size={13} />
                      {formatTime(task.time)}
                    </div>

                    <button
                      type="button"
                      className="dl-task-action"
                      onClick={() => startEditing(task)}
                      aria-label={`Edit ${task.name}`}
                      title="Edit task"
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      type="button"
                      className="dl-task-action"
                      onClick={() => {
                        if (window.confirm(`Delete "${task.name}"?`)) {
                          onDelete(task.id);
                        }
                      }}
                      aria-label={`Delete ${task.name}`}
                      title="Delete task"
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      <div className="dl-footer-note">
        <Sparkles size={13} />
        A productive day isn't about doing everything. It's about doing what matters.
      </div>
    </div>
  );
}
