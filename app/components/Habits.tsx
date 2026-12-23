
"use client";

import { useState } from "react";
import {
  Plus,
  Check,
  Flame,
  Target,
  Sparkles,
  Trash2,
  Pencil,
  X,
} from "lucide-react";
import Sobriety from "./Soberity";

export type HabitItem = {
  id: string;
  name: string;
  emoji: string;
  frequency: string;
  done: boolean;
};

type HabitsProps = {
  habits: HabitItem[];
  onToggle: (id: string) => void;
  onAdd: (name: string, emoji: string, frequency: string) => void;
  onEdit: (
    id: string,
    name: string,
    emoji: string,
    frequency: string
  ) => void;
  onDelete: (id: string) => void;
};

const emojiOptions = ["💧", "📖", "🏋️", "🧘", "🚶", "💻", "🎯", "🌱"];

export default function Habits({
  habits,
  onToggle,
  onAdd,
  onEdit,
  onDelete,
}: HabitsProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🎯");
  const [frequency, setFrequency] = useState("Daily");

  const completed = habits.filter((habit) => habit.done).length;
  const remaining = habits.length - completed;

  const progress = habits.length
    ? Math.round((completed / habits.length) * 100)
    : 0;

  function resetForm() {
    setName("");
    setEmoji("🎯");
    setFrequency("Daily");
    setEditingId(null);
    setShowForm(false);
  }

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim()) return;

    if (editingId) {
      onEdit(editingId, name.trim(), emoji, frequency);
    } else {
      onAdd(name.trim(), emoji, frequency);
    }

    resetForm();
  }

  function startEditing(habit: HabitItem) {
    setEditingId(habit.id);
    setName(habit.name);
    setEmoji(habit.emoji);
    setFrequency(
      habit.frequency.charAt(0).toUpperCase() +
      habit.frequency.slice(1).toLowerCase()
    );
    setShowForm(true);
  }

  function handleDelete(habit: HabitItem) {
    const confirmed = window.confirm(
      `Delete "${habit.name}" and its completion history?`
    );

    if (confirmed) {
      onDelete(habit.id);
    }
  }

  return (
    <div className="habits-page">

      <section className="habits-hero">
        <div className="habits-hero-content">
          <div className="habits-eyebrow">
            <Target size={14} />
            SMALL ACTIONS. BIGGER CHANGE.
          </div>

          <h2>Become who you want to be.</h2>

          <p>
            Your habits shape your days. Your days shape your life.
            Keep showing up, even when progress feels small.
          </p>
        </div>

        <div className="habits-hero-mark">
          <Flame size={49} strokeWidth={1.1} />
          <span>CONSISTENCY</span>
        </div>
      </section>

      <section className="habits-stats">
        <div className="habits-stat-card">
          <div className="habits-stat-icon blue">
            <Target size={18} />
          </div>
          <span>Total habits</span>
          <strong>{habits.length}</strong>
          <small>Your commitments</small>
        </div>

        <div className="habits-stat-card">
          <div className="habits-stat-icon green">
            <Check size={18} />
          </div>
          <span>Completed today</span>
          <strong>{completed}</strong>
          <small>Wins you've collected</small>
        </div>

        <div className="habits-stat-card">
          <div className="habits-stat-icon orange">
            <Flame size={18} />
          </div>
          <span>Still remaining</span>
          <strong>{remaining}</strong>
          <small>One step at a time</small>
        </div>
      </section>

      <section className="habits-progress-card">
        <div className="habits-progress-top">
          <div>
            <div className="habits-section-eyebrow">
              TODAY'S CONSISTENCY
            </div>

            <h3>Your daily rhythm</h3>

            <p>
              {completed === habits.length && habits.length > 0
                ? "You've completed every habit today. Beautiful work."
                : "Keep going. Every checkmark counts."}
            </p>
          </div>

          <strong>{progress}%</strong>
        </div>

        <div className="habits-progress-track">
          <div
            className="habits-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="habits-progress-bottom">
          <span>{completed} of {habits.length} completed</span>
          <span>{remaining} remaining</span>
        </div>
      </section>

      <section className="habits-list-card">
        <div className="habits-list-heading">
          <div>
            <h3>Your habits</h3>
            <p>Show up for the things that matter.</p>
          </div>

          <button
            className="habits-add-button"
            onClick={() => {
              if (showForm) {
                resetForm();
              } else {
                setEditingId(null);
                setName("");
                setEmoji("🎯");
                setFrequency("Daily");
                setShowForm(true);
              }
            }}
          >
            {showForm ? <X size={16} /> : <Plus size={16} />}
            {showForm ? "Close" : "New habit"}
          </button>
        </div>

        {showForm && (
          <form className="habits-form" onSubmit={handleAdd}>
            <div className="habits-field">
              <label>HABIT NAME</label>

              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Read for 20 minutes"
                required
              />
            </div>

            <div className="habits-field">
              <label>CHOOSE AN ICON</label>

              <div className="habits-emoji-options">
                {emojiOptions.map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={emoji === item ? "selected" : ""}
                    onClick={() => setEmoji(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="habits-field">
              <label>FREQUENCY</label>

              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
              >
                <option>Daily</option>
                <option>Weekdays</option>
                <option>Weekly</option>
              </select>
            </div>

            <div className="habits-form-actions">
              <button
                type="button"
                className="habits-cancel"
                onClick={resetForm}
              >
                Cancel
              </button>

              <button type="submit" className="habits-add-button">
                {editingId ? <Check size={15} /> : <Plus size={15} />}
                {editingId ? "Save changes" : "Create habit"}
              </button>
            </div>
          </form>
        )}

        <div className="habits-list">
          {habits.length === 0 ? (
            <div className="habits-empty">
              <Sparkles size={25} />
              <strong>A fresh start.</strong>
              <span>
                Add your first habit and start building consistency.
              </span>
            </div>
          ) : (
            habits.map((habit) => (
              <div
                key={habit.id}
                className={`habits-row ${habit.done ? "is-done" : ""}`}
              >
                <div className="habits-emoji">
                  {habit.emoji}
                </div>

                <div className="habits-info">
                  <strong>{habit.name}</strong>
                  <span>
                    {habit.frequency.charAt(0).toUpperCase() +
                      habit.frequency.slice(1)}
                  </span>
                </div>

                <span
                  className={`habits-status ${habit.done ? "done" : ""}`}
                >
                  {habit.done ? "Completed" : "In progress"}
                </span>

                <button
                  className={`habits-check ${habit.done ? "checked" : ""}`}
                  onClick={() => onToggle(habit.id)}
                  aria-label={`Toggle ${habit.name}`}
                >
                  {habit.done ? <Check size={16} /> : <Plus size={16} />}
                </button>

                <button
                  type="button"
                  className="habits-check"
                  onClick={() => startEditing(habit)}
                  aria-label={`Edit ${habit.name}`}
                  title="Edit habit"
                >
                  <Pencil size={15} />
                </button>

                <button
                  type="button"
                  className="habits-check"
                  onClick={() => handleDelete(habit)}
                  aria-label={`Delete ${habit.name}`}
                  title="Delete habit"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      <Sobriety />

      <div className="habits-note">
        <Sparkles size={14} />
        Don't break the promise you made to yourself.
      </div>
    </div>
  );
}
