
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

export type TransactionData = {
  title: string;
  amount: number;
  type: "Income" | "Expense";
  category: string;
  date: string;
};

export async function createTransaction(data: TransactionData) {
  const { supabase, user } = await getAuthenticatedClient();

  if (!data.title.trim()) throw new Error("Title is required.");
  if (!Number.isFinite(data.amount) || data.amount <= 0) {
    throw new Error("Enter a valid amount.");
  }

  const { data: transaction, error } = await supabase
    .from("transactions")
    .insert({
      user_id: user.id,
      title: data.title.trim(),
      amount: data.amount,
      type: data.type.toLowerCase(),
      category: data.category,
      transaction_date: data.date,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return transaction;
}

export async function updateTransaction(
  id: string,
  data: TransactionData
) {
  const { supabase, user } = await getAuthenticatedClient();

  if (!data.title.trim()) throw new Error("Title is required.");
  if (!Number.isFinite(data.amount) || data.amount <= 0) {
    throw new Error("Enter a valid amount.");
  }

  const { data: transaction, error } = await supabase
    .from("transactions")
    .update({
      title: data.title.trim(),
      amount: data.amount,
      type: data.type.toLowerCase(),
      category: data.category,
      transaction_date: data.date,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return transaction;
}

export async function deleteTransaction(id: string) {
  const { supabase, user } = await getAuthenticatedClient();

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath("/");
}

export async function updateMonthlyBudget(budget: number) {
  const { supabase, user } = await getAuthenticatedClient();

  if (!Number.isFinite(budget) || budget < 0) {
    throw new Error("Enter a valid budget.");
  }

  const { error } = await supabase
    .from("user_settings")
    .update({ monthly_budget: budget })
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath("/");
}
