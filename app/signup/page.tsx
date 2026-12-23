
import Link from "next/link";
import { Suspense } from "react";
import { signUp } from "@/app/auth/actions";
import {
  UserRound,
  Mail,
  LockKeyhole,
  ArrowRight,
  Sparkles,
} from "lucide-react";

type SignupPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

async function SignupContent({ searchParams }: SignupPageProps) {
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
          <span className="auth-eyebrow">YOUR NEXT CHAPTER</span>
          <h1>Create your space.</h1>
          <p>Everything in your life, in one place.</p>
        </div>

        {params.error && (
          <div className="auth-alert auth-alert-error">
            {params.error}
          </div>
        )}

        <form action={signUp} className="auth-form">
          <label htmlFor="name">Your name</label>
          <div className="auth-input-wrap">
            <UserRound size={17} />
            <input
              id="name"
              name="name"
              type="text"
              placeholder="What should we call you?"
              autoComplete="name"
              required
            />
          </div>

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

          <label htmlFor="password">Password</label>
          <div className="auth-input-wrap">
            <LockKeyhole size={17} />
            <input
              id="password"
              name="password"
              type="password"
              placeholder="At least 8 characters"
              minLength={8}
              autoComplete="new-password"
              required
            />
          </div>

          <button type="submit" className="auth-submit">
            Create account
            <ArrowRight size={18} />
          </button>
        </form>

        <div className="auth-switch">
          Already have an account?
          <Link href="/login">
            Sign in <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      <p className="auth-footer">
        A little more organized. A little more in control.
      </p>
    </main>
  );
}

export default function SignupPage({ searchParams }: SignupPageProps) {
  return (
    <Suspense fallback={
      <main className="auth-page">
        <div className="auth-glow auth-glow-one" />
        <div className="auth-glow auth-glow-two" />
      </main>
    }>
      <SignupContent searchParams={searchParams} />
    </Suspense>
  );
}
