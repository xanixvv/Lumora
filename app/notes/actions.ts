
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

export type NoteData = {
  title: string;
  content: string;
  category: string;
  color: string;
};

export async function createNote(data: NoteData) {
  const { supabase, user } = await getAuthenticatedClient();

  if (!data.title.trim()) throw new Error("Note title is required.");

  const { data: note, error } = await supabase
    .from("notes")
    .insert({
      user_id: user.id,
      title: data.title.trim(),
      content: data.content,
      category: data.category,
      color: data.color,
      pinned: false,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return note;
}

export async function updateNote(id: string, data: NoteData) {
  const { supabase, user } = await getAuthenticatedClient();

  if (!data.title.trim()) throw new Error("Note title is required.");

  const { data: note, error } = await supabase
    .from("notes")
    .update({
      title: data.title.trim(),
      content: data.content,
      category: data.category,
      color: data.color,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return note;
}

export async function toggleNotePin(id: string, pinned: boolean) {
  const { supabase, user } = await getAuthenticatedClient();

  const { error } = await supabase
    .from("notes")
    .update({ pinned })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath("/");
}

export async function deleteNote(id: string) {
  const { supabase, user } = await getAuthenticatedClient();

  const { error } = await supabase
    .from("notes")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath("/");
}
