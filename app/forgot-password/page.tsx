import Link from "next/link";
import { Suspense } from "react";
import { requestPasswordReset } from "@/app/auth/actions";
import { Mail, ArrowLeft, ArrowRight, Sparkles } from "lucide-react";

type Props = {
  searchParams: Promise<{
    error?: string;
    message?: string;
  }>;
};

async function ForgotPasswordContent({ searchParams }: Props) {
  const params = await searchParams;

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
          <span className="auth-eyebrow">ACCOUNT RECOVERY</span>
          <h1>Forgot your password?</h1>
          <p>
            It happens. Enter your email and we'll send you a link
            to reset your password.
          </p>
        </div>

        {params.error && (
          <div className="auth-alert auth-alert-error">
            {params.error}
          </div>
        )}

        {params.message && (
          <div className="auth-alert auth-alert-success">
            {params.message}
          </div>
        )}

        <form action={requestPasswordReset} className="auth-form">
          <label htmlFor="email">Email address</label>

          <div className="auth-input-wrap">
            <Mail size={17} />
            <input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>

          <button type="submit" className="auth-submit">
            Send reset link
            <ArrowRight size={18} />
          </button>
        </form>

        <div className="auth-switch">
          <Link href="/login">
            <ArrowLeft size={14} />
            Back to sign in
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function ForgotPasswordPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<main className="auth-page" />}>
      <ForgotPasswordContent searchParams={searchParams} />
    </Suspense>
  );
}