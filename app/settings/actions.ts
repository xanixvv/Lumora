
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

async function getAuthenticatedUser() {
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

export async function getSettings() {
  const { supabase, user } = await getAuthenticatedUser();

  const [profileResult, settingsResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, bio")
      .eq("id", user.id)
      .maybeSingle(),

    supabase
      .from("user_settings")
      .select(
        "currency, date_format, week_start, time_format, email_notifications, reminder_notifications, habit_notifications, weekly_summary"
      )
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (profileResult.error) {
    throw new Error(profileResult.error.message);
  }

  if (settingsResult.error) {
    throw new Error(settingsResult.error.message);
  }

  return {
    profile: {
      name:
        profileResult.data?.display_name ||
        user.user_metadata?.display_name ||
        "",
      email: user.email || "",
      bio: profileResult.data?.bio || "",
    },
    preferences: {
      currency: settingsResult.data?.currency || "INR",
      dateFormat: settingsResult.data?.date_format || "DD/MM/YYYY",
      weekStart: settingsResult.data?.week_start || "Monday",
      timeFormat: settingsResult.data?.time_format || "12-hour",
      emailNotifications:
        settingsResult.data?.email_notifications ?? true,
      reminderNotifications:
        settingsResult.data?.reminder_notifications ?? true,
      habitNotifications:
        settingsResult.data?.habit_notifications ?? false,
      weeklySummary:
        settingsResult.data?.weekly_summary ?? true,
    },
  };
}

export type SettingsUpdateData = {
  name: string;
  bio: string;
  currency: string;
  dateFormat: string;
  weekStart: string;
  timeFormat: string;
  emailNotifications: boolean;
  reminderNotifications: boolean;
  habitNotifications: boolean;
  weeklySummary: boolean;
};

export async function updateSettings(data: SettingsUpdateData) {
  const { supabase, user } = await getAuthenticatedUser();

  const name = data.name.trim();

  if (!name) {
    throw new Error("Display name cannot be empty.");
  }

  if (name.length > 60) {
    throw new Error("Display name must be 60 characters or fewer.");
  }

  if (data.bio.length > 180) {
    throw new Error("Bio must be 180 characters or fewer.");
  }

  const validCurrencies = ["INR", "USD", "EUR", "GBP"];
  const validDateFormats = [
    "DD/MM/YYYY",
    "MM/DD/YYYY",
    "YYYY-MM-DD",
  ];
  const validWeekStarts = ["Monday", "Sunday", "Saturday"];
  const validTimeFormats = ["12-hour", "24-hour"];

  if (!validCurrencies.includes(data.currency)) {
    throw new Error("Invalid currency selected.");
  }

  if (!validDateFormats.includes(data.dateFormat)) {
    throw new Error("Invalid date format selected.");
  }

  if (!validWeekStarts.includes(data.weekStart)) {
    throw new Error("Invalid week start day.");
  }

  if (!validTimeFormats.includes(data.timeFormat)) {
    throw new Error("Invalid time format selected.");
  }

  const [profileResult, settingsResult] = await Promise.all([
    supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          display_name: name,
          bio: data.bio.trim(),
          email: user.email || "",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      ),

    supabase
      .from("user_settings")
      .upsert(
        {
          user_id: user.id,
          currency: data.currency,
          date_format: data.dateFormat,
          week_start: data.weekStart,
          time_format: data.timeFormat,
          email_notifications: data.emailNotifications,
          reminder_notifications: data.reminderNotifications,
          habit_notifications: data.habitNotifications,
          weekly_summary: data.weeklySummary,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      ),
  ]);

  if (profileResult.error) {
    throw new Error(profileResult.error.message);
  }

  if (settingsResult.error) {
    throw new Error(settingsResult.error.message);
  }

  revalidatePath("/");
  return { success: true };
}
