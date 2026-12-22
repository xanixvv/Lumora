
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardClient from "./components/DashboardClient";

async function AuthenticatedDashboard() {
  // Wait for an actual request before reading authentication/session data.
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return <DashboardClient />;
}

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <AuthenticatedDashboard />
    </Suspense>
  );
}
