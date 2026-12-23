import Link from "next/link";
import { Suspense } from "react";
import { signIn } from "@/app/auth/actions";
import { Mail, ArrowRight, Sparkles } from "lucide-react";
import PasswordInput from "@/app/components/PasswordInput";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
    message?: string;
  }>;
};

async function LoginContent({ searchParams }: LoginPageProps) {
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
          <span className="auth-eyebrow">WELCOME BACK</span>
          <h1>Good to see you.</h1>
          <p>Your life, right where you left it.</p>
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

        <form action={signIn} className="auth-form">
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

          <div className="auth-password-label">
            <label htmlFor="password">Password</label>
            <Link href="/forgot-password">Forgot password?</Link>
          </div>

          <PasswordInput
            id="password"
            name="password"
            placeholder="Enter your password"
            autoComplete="current-password"
          />

          <button type="submit" className="auth-submit">
            Sign in
            <ArrowRight size={18} />
          </button>
        </form>

        <div className="auth-switch">
          Don't have an account?
          <Link href="/signup">
            Create one <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      <p className="auth-footer">
        A little more organized. A little more in control.
      </p>
    </main>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense
      fallback={
        <main className="auth-page">
          <div className="auth-glow auth-glow-one" />
          <div className="auth-glow auth-glow-two" />
        </main>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}