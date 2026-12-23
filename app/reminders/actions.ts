
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

async function getAuthenticatedClient() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("You must be logged in.");
  }

  return { supabase, user };
}

export type ReminderData = {
  title: string;
  description: string;
  dueAt: string;
  priority: "low" | "medium" | "high";
  category: string;

  repeatFrequency:
    | "none"
    | "daily"
    | "weekdays"
    | "weekly"
    | "monthly"
    | "custom";

  repeatInterval: number;
  repeatUnit: "days" | "weeks" | "months";
  repeatDays: number[];
  repeatUntil: string | null;
};

function validateReminder(data: ReminderData) {
  if (!data.title.trim()) {
    throw new Error("Reminder title is required.");
  }

  const dueAt = new Date(data.dueAt);

  if (Number.isNaN(dueAt.getTime())) {
    throw new Error("Invalid reminder date or time.");
  }

  if (
    !Number.isInteger(data.repeatInterval) ||
    data.repeatInterval < 1
  ) {
    throw new Error("Repeat interval must be at least 1.");
  }

  if (
    data.repeatUntil &&
    !/^\d{4}-\d{2}-\d{2}$/.test(data.repeatUntil)
  ) {
    throw new Error("Invalid repeat end date.");
  }

  return dueAt;
}

function getRecurrenceFields(data: ReminderData) {
  return {
    repeat_frequency: data.repeatFrequency,
    repeat_interval: data.repeatInterval,
    repeat_unit: data.repeatUnit,
    repeat_days: data.repeatDays,
    repeat_until: data.repeatUntil || null,
  };
}

// CREATE REMINDER
export async function createReminder(data: ReminderData) {
  const { supabase, user } = await getAuthenticatedClient();

  const dueAt = validateReminder(data);

  const { data: reminder, error } = await supabase
    .from("reminders")
    .insert({
      user_id: user.id,
      title: data.title.trim(),
      description: data.description.trim(),
      due_at: dueAt.toISOString(),
      priority: data.priority,
      category: data.category,
      completed: false,
      ...getRecurrenceFields(data),
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return reminder;
}

// UPDATE REMINDER
export async function updateReminder(
  id: string,
  data: ReminderData
) {
  const { supabase, user } = await getAuthenticatedClient();

  const dueAt = validateReminder(data);

  const { data: reminder, error } = await supabase
    .from("reminders")
    .update({
      title: data.title.trim(),
      description: data.description.trim(),
      due_at: dueAt.toISOString(),
      priority: data.priority,
      category: data.category,
      ...getRecurrenceFields(data),
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return reminder;
}

// TOGGLE REMINDER OR A RECURRING OCCURRENCE
export async function toggleReminder(
  id: string,
  completed: boolean,
  occurrenceDate?: string
) {
  const { supabase, user } = await getAuthenticatedClient();

  const { data: reminder, error: reminderError } = await supabase
    .from("reminders")
    .select("id, repeat_frequency")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (reminderError) throw new Error(reminderError.message);

  // One-time reminders use their existing completed column.
  if (reminder.repeat_frequency === "none") {
    const { error } = await supabase
      .from("reminders")
      .update({ completed })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) throw new Error(error.message);
  } else {
    // Recurring reminders need an individual occurrence date.
    if (
      !occurrenceDate ||
      !/^\d{4}-\d{2}-\d{2}$/.test(occurrenceDate)
    ) {
      throw new Error("A valid occurrence date is required.");
    }

    if (completed) {
      const { error } = await supabase
        .from("reminder_completions")
        .insert({
          reminder_id: id,
          user_id: user.id,
          occurrence_date: occurrenceDate,
        });

      if (error && error.code !== "23505") {
        throw new Error(error.message);
      }
    } else {
      const { error } = await supabase
        .from("reminder_completions")
        .delete()
        .eq("reminder_id", id)
        .eq("user_id", user.id)
        .eq("occurrence_date", occurrenceDate);

      if (error) throw new Error(error.message);
    }
  }

  revalidatePath("/");
}

// DELETE REMINDER
export async function deleteReminder(id: string) {
  const { supabase, user } = await getAuthenticatedClient();

  const { error } = await supabase
    .from("reminders")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath("/");
}
