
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

export async function createTask(data: {
  title: string;
  category: string;
  dueTime: string;
  dueDate: string;
}) {
  const { supabase, user } = await getAuthenticatedClient();

  const { data: task, error } = await supabase
    .from("tasks")
    .insert({
      user_id: user.id,
      title: data.title.trim(),
      category: data.category,
      due_time: data.dueTime || null,
      due_date: data.dueDate,
      completed: false,
    })
    .select("id, title, category, due_time, due_date, completed")
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return task;
}

export async function updateTask(data: {
  id: string;
  title: string;
  category: string;
  dueTime: string;
}) {
  const { supabase } = await getAuthenticatedClient();

  const { data: task, error } = await supabase
    .from("tasks")
    .update({
      title: data.title.trim(),
      category: data.category,
      due_time: data.dueTime || null,
    })
    .eq("id", data.id)
    .select("id, title, category, due_time, due_date, completed")
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return task;
}

export async function toggleTask(id: string, completed: boolean) {
  const { supabase } = await getAuthenticatedClient();

  const { error } = await supabase
    .from("tasks")
    .update({ completed })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/");
}

export async function deleteTask(id: string) {
  const { supabase } = await getAuthenticatedClient();

  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/");
}
