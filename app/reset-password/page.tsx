"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowRight, Sparkles } from "lucide-react";
import PasswordInput from "@/app/components/PasswordInput";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault();
  setError("");

  const formData = new FormData(event.currentTarget);
  const newPassword = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm-password") || "");

  if (newPassword.length < 8) {
    setError("Your password must contain at least 8 characters.");
    return;
  }

  if (newPassword !== confirm) {
    setError("The passwords do not match.");
    return;
  }

  setLoading(true);

  try {
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) throw error;

    setSuccess(true);

    setTimeout(() => {
      router.push("/login?message=Your%20password%20has%20been%20updated");
    }, 1800);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to update your password. Please request a new reset link."
    );
  } finally {
    setLoading(false);
  }
}

  return (
    <main className="auth-page">
      <div className="auth-glow auth-glow-one" />
      <div className="auth-glow auth-glow-two" />

      <Link href="/" className="auth-brand">
        <span className="auth-brand-icon">
          <Sparkles size={19} />
        </span>
        <span>Lumora</span>
      </Link>

      <section className="auth-card">
        <div className="auth-card-heading">
          <span className="auth-eyebrow">NEW BEGINNING</span>
          <h1>Set a new password.</h1>
          <p>Choose a strong password for your Lumora account.</p>
        </div>

        {error && (
          <div className="auth-alert auth-alert-error">
            {error}
          </div>
        )}

        {success && (
          <div className="auth-alert auth-alert-success">
            Password updated successfully. Redirecting you to login...
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="password">New password</label>

          <PasswordInput
            id="password"
            name="password"
            placeholder="At least 8 characters"
            autoComplete="new-password"
            minLength={8}
          />

          <label htmlFor="confirm-password">Confirm password</label>

          <PasswordInput
            id="confirm-password"
            name="confirm-password"
            placeholder="Enter your password again"
            autoComplete="new-password"
            minLength={8}
          />

          <button
            type="submit"
            className="auth-submit"
            disabled={loading || success}
          >
            {loading ? "Updating..." : "Update password"}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>
      </section>
    </main>
  );
}