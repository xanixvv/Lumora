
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

// CREATE HABIT
export async function createHabit(data: {
  name: string;
  emoji: string;
  frequency: string;
}) {
  const { supabase, user } = await getAuthenticatedClient();

  const frequency = data.frequency.toLowerCase();

  if (!["daily", "weekdays", "weekly"].includes(frequency)) {
    throw new Error("Invalid habit frequency.");
  }

  const { data: habit, error } = await supabase
    .from("habits")
    .insert({
      user_id: user.id,
      name: data.name.trim(),
      emoji: data.emoji,
      frequency,
      active: true,
    })
    .select("id, name, emoji, frequency, active")
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return habit;
}

// UPDATE HABIT
export async function updateHabit(data: {
  id: string;
  name: string;
  emoji: string;
  frequency: string;
}) {
  const { supabase } = await getAuthenticatedClient();

  const frequency = data.frequency.toLowerCase();

  if (!["daily", "weekdays", "weekly"].includes(frequency)) {
    throw new Error("Invalid habit frequency.");
  }

  const { data: habit, error } = await supabase
    .from("habits")
    .update({
      name: data.name.trim(),
      emoji: data.emoji,
      frequency,
    })
    .eq("id", data.id)
    .select("id, name, emoji, frequency, active")
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return habit;
}

// TOGGLE TODAY'S COMPLETION
export async function toggleHabitCompletion(
  habitId: string,
  completed: boolean
) {
  const { supabase, user } = await getAuthenticatedClient();

  const today = new Date();
  const completedOn = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  if (completed) {
    const { error } = await supabase
      .from("habit_logs")
      .upsert(
        {
          user_id: user.id,
          habit_id: habitId,
          completed_on: completedOn,
        },
        {
          onConflict: "habit_id,completed_on",
          ignoreDuplicates: true,
        }
      );

    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase
      .from("habit_logs")
      .delete()
      .eq("habit_id", habitId)
      .eq("completed_on", completedOn)
      .eq("user_id", user.id);

    if (error) throw new Error(error.message);
  }

  revalidatePath("/");
}

// DELETE HABIT AND ITS COMPLETION HISTORY
export async function deleteHabit(id: string) {
  const { supabase, user } = await getAuthenticatedClient();

  const { error: logsError } = await supabase
    .from("habit_logs")
    .delete()
    .eq("habit_id", id)
    .eq("user_id", user.id);

  if (logsError) throw new Error(logsError.message);

  const { error } = await supabase
    .from("habits")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath("/");
}
