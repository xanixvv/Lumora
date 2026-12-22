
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

// CREATE ACTIVITY
export async function createFitnessActivity(data: {
  name: string;
  type: string;
  duration: number;
  distance: number;
  calories: number;
  muscleGroups: string[];
  date: string;
}) {
  const { supabase, user } = await getAuthenticatedClient();

  const { data: activity, error } = await supabase
    .from("fitness_activities")
    .insert({
      user_id: user.id,
      name: data.name.trim(),
      activity_type: data.type,
      duration: data.duration,
      distance: data.distance,
      calories: data.calories,
      muscle_groups: data.muscleGroups,
      activity_date: data.date,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return activity;
}

// UPDATE ACTIVITY
export async function updateFitnessActivity(data: {
  id: string;
  name: string;
  type: string;
  duration: number;
  distance: number;
  calories: number;
  muscleGroups: string[];
  date: string;
}) {
  const { supabase } = await getAuthenticatedClient();

  const { data: activity, error } = await supabase
    .from("fitness_activities")
    .update({
      name: data.name.trim(),
      activity_type: data.type,
      duration: data.duration,
      distance: data.distance,
      calories: data.calories,
      muscle_groups: data.muscleGroups,
      activity_date: data.date,
    })
    .eq("id", data.id)
    .select()
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return activity;
}

// DELETE ACTIVITY
export async function deleteFitnessActivity(id: string) {
  const { supabase } = await getAuthenticatedClient();

  const { error } = await supabase
    .from("fitness_activities")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/");
}

// CREATE WEIGHT ENTRY
export async function createWeightEntry(data: {
  weight: number;
  date: string;
}) {
  const { supabase, user } = await getAuthenticatedClient();

  const { data: entry, error } = await supabase
    .from("weight_entries")
    .insert({
      user_id: user.id,
      weight: data.weight,
      recorded_on: data.date,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return entry;
}

// UPDATE WEIGHT ENTRY
export async function updateWeightEntry(data: {
  id: string;
  weight: number;
  date: string;
}) {
  const { supabase } = await getAuthenticatedClient();

  const { data: entry, error } = await supabase
    .from("weight_entries")
    .update({
      weight: data.weight,
      recorded_on: data.date,
    })
    .eq("id", data.id)
    .select()
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return entry;
}

// DELETE WEIGHT ENTRY
export async function deleteWeightEntry(id: string) {
  const { supabase } = await getAuthenticatedClient();

  const { error } = await supabase
    .from("weight_entries")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/");
}
