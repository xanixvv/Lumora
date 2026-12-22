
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

type ReminderData = {
  title: string;
  description: string;
  dueAt: string;
  priority: "low" | "medium" | "high";
  category: string;
};

// CREATE REMINDER
export async function createReminder(data: ReminderData) {
  const { supabase, user } = await getAuthenticatedClient();

  if (!data.title.trim()) {
    throw new Error("Reminder title is required.");
  }

  const dueAt = new Date(data.dueAt);

  if (Number.isNaN(dueAt.getTime())) {
    throw new Error("Invalid reminder date or time.");
  }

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

  if (!data.title.trim()) {
    throw new Error("Reminder title is required.");
  }

  const dueAt = new Date(data.dueAt);

  if (Number.isNaN(dueAt.getTime())) {
    throw new Error("Invalid reminder date or time.");
  }

  const { data: reminder, error } = await supabase
    .from("reminders")
    .update({
      title: data.title.trim(),
      description: data.description.trim(),
      due_at: dueAt.toISOString(),
      priority: data.priority,
      category: data.category,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return reminder;
}

// TOGGLE COMPLETION
export async function toggleReminder(id: string, completed: boolean) {
  const { supabase, user } = await getAuthenticatedClient();

  const { error } = await supabase
    .from("reminders")
    .update({ completed })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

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
