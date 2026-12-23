
"use client";

import { useEffect, useState } from "react";
import {
  UserRound,
  SlidersHorizontal,
  Bell,
  ShieldCheck,
  Info,
  Save,
  Check,
  Mail,
  CalendarDays,
  Globe,
  IndianRupee,
  Clock3,
  Smartphone,
  Monitor,
  LockKeyhole,
  Database,
  ChevronRight,
  Sparkles,
  CircleHelp,
  LoaderCircle,
  AlertCircle,
  Moon
} from "lucide-react";

import {
  getSettings,
  updateSettings,
} from "@/app/settings/actions";

import NotificationPermission from "@/app/components/NotificationPermission";
import { signOut } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/client";
import { Eye, EyeOff, LogOut } from "lucide-react";

type ToggleProps = {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
};

type SettingsData = {
  name: string;
  email: string;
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

function SettingToggle({
  label,
  description,
  checked,
  onChange,
}: ToggleProps) {
  return (
    <div className="settings-toggle-row">
      <div className="settings-toggle-copy">
        <strong>{label}</strong>
        <span>{description}</span>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`settings-switch ${checked ? "on" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

const settingsSections = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "privacy", label: "Privacy & security", icon: ShieldCheck },
  { id: "about", label: "About Lumora", icon: Info },
];

const initialSettings: SettingsData = {
  name: "",
  email: "",
  bio: "",
  currency: "INR",
  dateFormat: "DD/MM/YYYY",
  weekStart: "Monday",
  timeFormat: "12-hour",
  emailNotifications: true,
  reminderNotifications: true,
  habitNotifications: false,
  weeklySummary: true,
};


export default function Settings() {
  const [activeSection, setActiveSection] = useState("profile");
  const [form, setForm] = useState<SettingsData>(initialSettings);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [theme, setTheme] = useState<"light" | "dark">("light");

useEffect(() => {
  const savedTheme = localStorage.getItem("lumora-theme");

  if (savedTheme === "dark" || savedTheme === "light") {
    setTheme(savedTheme);
    document.documentElement.dataset.theme = savedTheme;
  } else {
    document.documentElement.dataset.theme = "light";
  }
}, []);

function changeTheme(nextTheme: "light" | "dark") {
  setTheme(nextTheme);
  localStorage.setItem("lumora-theme", nextTheme);
  document.documentElement.dataset.theme = nextTheme;
}

  async function changePassword() {
  setPasswordError("");
  setPasswordMessage("");

  if (newPassword.length < 8) {
    setPasswordError("Password must contain at least 8 characters.");
    return;
  }

  if (newPassword !== confirmPassword) {
    setPasswordError("Passwords do not match.");
    return;
  }

  try {
    setPasswordLoading(true);

    const supabase = createClient();

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) throw error;

    setPasswordMessage("Your password has been updated successfully.");
    setNewPassword("");
    setConfirmPassword("");
  } catch (err) {
    setPasswordError(
      err instanceof Error ? err.message : "Unable to update password."
    );
  } finally {
    setPasswordLoading(false);
  }
}

  useEffect(() => {
    let mounted = true;

    async function loadSettings() {
      try {
        setLoading(true);
        setError("");

        const data = await getSettings();

        if (!mounted) return;

        setForm({
          name: data.profile.name,
          email: data.profile.email,
          bio: data.profile.bio,
          currency: data.preferences.currency,
          dateFormat: data.preferences.dateFormat,
          weekStart: data.preferences.weekStart,
          timeFormat: data.preferences.timeFormat,
          emailNotifications: data.preferences.emailNotifications,
          reminderNotifications: data.preferences.reminderNotifications,
          habitNotifications: data.preferences.habitNotifications,
          weeklySummary: data.preferences.weeklySummary,
        });
      } catch (err) {
        if (!mounted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your settings."
        );
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadSettings();

    return () => {
      mounted = false;
    };
  }, []);

  function updateField<K extends keyof SettingsData>(
    key: K,
    value: SettingsData[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setSaved(false);
  }

  async function saveSettings() {
    if (saving) return;

    if (!form.name.trim()) {
      setError("Please enter your display name.");
      setActiveSection("profile");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSaved(false);

      await updateSettings({
        name: form.name,
        bio: form.bio,
        currency: form.currency,
        dateFormat: form.dateFormat,
        weekStart: form.weekStart,
        timeFormat: form.timeFormat,
        emailNotifications: form.emailNotifications,
        reminderNotifications: form.reminderNotifications,
        habitNotifications: form.habitNotifications,
        weeklySummary: form.weeklySummary,
      });

      setSaved(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save your settings."
      );
    } finally {
      setSaving(false);
    }
  }

  const sectionTitle =
    settingsSections.find((section) => section.id === activeSection)
      ?.label ?? "Settings";

  return (
    <section className="settings-page">

      {/* Settings header */}
      <div className="settings-hero">
        <div>
          <div className="section-eyebrow">
            <SlidersHorizontal size={14} />
            YOUR SPACE, YOUR RULES
          </div>

          <h1>
            Settings<span>.</span>
          </h1>

          <p>
            Personalise your Lumora experience and manage your preferences.
          </p>
        </div>

        <button
          className={`settings-save-button ${saved ? "saved" : ""}`}
          onClick={saveSettings}
          disabled={loading || saving}
        >
          {saving ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : saved ? (
            <Check size={16} />
          ) : (
            <Save size={16} />
          )}

          {saving
            ? "Saving..."
            : saved
              ? "Saved successfully"
              : "Save preferences"}
        </button>
      </div>

      {/* Account information */}
      <div className="settings-demo-note">
        <Sparkles size={15} />
        <span>
          {loading
            ? "Loading your personal settings..."
            : "Your preferences are connected to your personal Lumora account."}
        </span>
      </div>

      {error && (
        <div
          className="settings-info-strip"
          role="alert"
          style={{ marginBottom: 18 }}
        >
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="settings-layout">

        {/* Sidebar navigation */}
        <aside className="settings-navigation">
          <span className="settings-nav-heading">
            SETTINGS MENU
          </span>

          {settingsSections.map((section) => {
            const Icon = section.icon;

            return (
              <button
                key={section.id}
                className={`settings-nav-item ${
                  activeSection === section.id ? "active" : ""
                }`}
                onClick={() => setActiveSection(section.id)}
              >
                <Icon size={16} />
                <span>{section.label}</span>

                <ChevronRight
                  size={14}
                  className="settings-nav-arrow"
                />
              </button>
            );
          })}

          <div className="settings-nav-bottom">
            <div className="settings-nav-bottom-icon">
              <CircleHelp size={16} />
            </div>

            <strong>Need a hand?</strong>
            <p>Your personal workspace is still evolving.</p>
          </div>
        </aside>

        {/* Main settings content */}
        <div className="settings-content">

          <div className="settings-content-heading">
            <div>
              <span className="settings-overline">
                PERSONALISE
              </span>

              <h2>{sectionTitle}</h2>
            </div>

            <div className="settings-heading-icon">
              {activeSection === "profile" && <UserRound size={19} />}
              {activeSection === "preferences" && (
                <SlidersHorizontal size={19} />
              )}
              {activeSection === "notifications" && <Bell size={19} />}
              {activeSection === "privacy" && (
                <ShieldCheck size={19} />
              )}
              {activeSection === "about" && <Info size={19} />}
            </div>
          </div>

          {loading ? (
            <div className="settings-section">
              
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <LoaderCircle size={18} className="animate-spin" />
                <span>Loading your settings...</span>
              </div>
            </div>
          ) : (
            <>

              {/* =================================
                  PROFILE
              ================================= */}

              {activeSection === "profile" && (
                <div className="settings-section">

                  <div className="settings-profile-preview">
                    <div className="settings-avatar">
                      {form.name.trim().charAt(0).toUpperCase() || "U"}
                    </div>

                    <div>
                      <strong>{form.name || "Your name"}</strong>
                      <span>Personal workspace</span>
                    </div>

                    <div className="settings-profile-status">
                      <span />
                      Connected account
                    </div>
                  </div>

                  <div className="settings-field-group">
                    <label htmlFor="settings-name">
                      Display name
                    </label>

                    <input
                      id="settings-name"
                      value={form.name}
                      onChange={(event) =>
                        updateField("name", event.target.value)
                      }
                      placeholder="Enter your name"
                      maxLength={60}
                    />
                  </div>

                  <div className="settings-field-group">
                    <label htmlFor="settings-email">
                      Email address
                    </label>

                    <div className="settings-input-icon">
                      <Mail size={15} />

                      <input
                        id="settings-email"
                        type="email"
                        value={form.email}
                        readOnly
                        disabled
                      />
                    </div>

                    <span className="settings-field-hint">
                      Your email is managed securely through Supabase
                      authentication.
                    </span>
                  </div>

                  <div className="settings-field-group">
                    <label htmlFor="settings-bio">
                      A little about you
                    </label>

                    <textarea
                      id="settings-bio"
                      value={form.bio}
                      onChange={(event) =>
                        updateField("bio", event.target.value)
                      }
                      placeholder="Write a short introduction..."
                      rows={3}
                      maxLength={180}
                    />

                    <span className="settings-field-hint">
                      {form.bio.length}/180 characters
                    </span>
                  </div>

                </div>
              )}

              {/* =================================
                  PREFERENCES
              ================================= */}

              {activeSection === "preferences" && (
                <div className="settings-section">

                  <div className="settings-preference-item">
  <div className="settings-preference-icon">
    <Moon size={17} />
  </div>

  <div className="settings-preference-copy">
    <strong>Appearance</strong>
    <span>Choose how Lumora looks across your devices.</span>
  </div>

  <select
    value={theme}
    onChange={(event) =>
      changeTheme(event.target.value as "light" | "dark")
    }
  >
    <option value="light">Light</option>
    <option value="dark">Dark</option>
  </select>
</div>

                  <div className="settings-preference-item">
                    <div className="settings-preference-icon">
                      <IndianRupee size={17} />
                    </div>

                    <div className="settings-preference-copy">
                      <strong>Currency</strong>
                      <span>
                        Used for displaying financial information.
                      </span>
                    </div>

                    <select
                      value={form.currency}
                      onChange={(event) =>
                        updateField("currency", event.target.value)
                      }
                    >
                      <option value="INR">INR — ₹</option>
                      <option value="USD">USD — $</option>
                      <option value="EUR">EUR — €</option>
                      <option value="GBP">GBP — £</option>
                    </select>
                  </div>

                  <div className="settings-preference-item">
                    <div className="settings-preference-icon">
                      <CalendarDays size={17} />
                    </div>

                    <div className="settings-preference-copy">
                      <strong>Date format</strong>
                      <span>
                        Choose how dates appear throughout Lumora.
                      </span>
                    </div>

                    <select
                      value={form.dateFormat}
                      onChange={(event) =>
                        updateField("dateFormat", event.target.value)
                      }
                    >
                      <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                      <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    </select>
                  </div>

                  <div className="settings-preference-item">
                    <div className="settings-preference-icon">
                      <Globe size={17} />
                    </div>

                    <div className="settings-preference-copy">
                      <strong>First day of the week</strong>
                      <span>
                        Choose your calendar's starting day.
                      </span>
                    </div>

                    <select
                      value={form.weekStart}
                      onChange={(event) =>
                        updateField("weekStart", event.target.value)
                      }
                    >
                      <option>Monday</option>
                      <option>Sunday</option>
                      <option>Saturday</option>
                    </select>
                  </div>

                  <div className="settings-preference-item">
                    <div className="settings-preference-icon">
                      <Clock3 size={17} />
                    </div>

                    <div className="settings-preference-copy">
                      <strong>Time format</strong>
                      <span>
                        Choose how time is displayed.
                      </span>
                    </div>

                    <select
                      value={form.timeFormat}
                      onChange={(event) =>
                        updateField("timeFormat", event.target.value)
                      }
                    >
                      <option value="12-hour">12-hour</option>
                      <option value="24-hour">24-hour</option>
                    </select>
                  </div>

                  <div className="settings-info-strip">
                    <Info size={15} />
                    <span>
                      Your preferences are saved to your account.
                      Applying them across every module can be the next
                      integration step.
                    </span>
                  </div>

                </div>
              )}

              {/* =================================
                  NOTIFICATIONS
              ================================= */}

              {activeSection === "notifications" && (
                <div className="settings-section">

                  <div className="settings-notification-intro">
                    <div className="settings-notification-icon">
                      <Bell size={19} />
                    </div>

                    <div>
                      <strong>Stay in the loop</strong>
                      <p>
                        Choose which types of updates you'd like to receive.
                      </p>
                    </div>
                  </div>

                  {/* Compact browser push notification section */}
                  <div className="settings-push-card">

                    <div className="settings-push-card-heading">
                      <div>
                        <Smartphone size={16} />
                        <strong>Push notifications</strong>
                      </div>

                      <span className="settings-version">
                        BROWSER
                      </span>
                    </div>

                    <p>
                      Get reminders and important updates directly on
                      your device.
                    </p>

                    <NotificationPermission />

                  </div>

                  <SettingToggle
                    label="Email notifications"
                    description="Receive important updates by email."
                    checked={form.emailNotifications}
                    onChange={(value) =>
                      updateField("emailNotifications", value)
                    }
                  />

                  <SettingToggle
                    label="Reminder alerts"
                    description="Get notified about upcoming reminders."
                    checked={form.reminderNotifications}
                    onChange={(value) =>
                      updateField("reminderNotifications", value)
                    }
                  />

                  <SettingToggle
                    label="Habit check-ins"
                    description="Receive prompts to stay consistent with habits."
                    checked={form.habitNotifications}
                    onChange={(value) =>
                      updateField("habitNotifications", value)
                    }
                  />

                  <SettingToggle
                    label="Weekly summary"
                    description="Get a summary of your weekly progress."
                    checked={form.weeklySummary}
                    onChange={(value) =>
                      updateField("weeklySummary", value)
                    }
                  />

                  <div className="settings-info-strip">
                    <Info size={15} />
                    <span>
                      Browser notification permission is separate from
                      your notification preferences. Scheduled reminder
                      delivery will be connected in a later step.
                    </span>
                  </div>

                </div>
              )}

              {/* =================================
                  PRIVACY & SECURITY
              ================================= */}

              {activeSection === "privacy" && (
                <div className="settings-section">

                  <div className="settings-security-banner">
                    <div>
                      <ShieldCheck size={22} />
                    </div>

                    <div>
                      <strong>
                        Your data deserves protection.
                      </strong>

                      <p>
                        Your personal workspace uses Supabase
                        authentication and user-level database access
                        policies.
                      </p>
                    </div>
                    

                    <div className="settings-account-actions">
  <div className="settings-account-heading">
    <span className="settings-overline">ACCOUNT MANAGEMENT</span>
    <h3>Account security</h3>
    <p>Update your password or safely sign out of Lumora.</p>
  </div>

  <div className="settings-password-card">
    <div className="settings-password-title">
      <div className="settings-preference-icon">
        <LockKeyhole size={17} />
      </div>
      <div>
        <strong>Change password</strong>
        <span>Choose a new password for your account.</span>
      </div>
    </div>

    <label htmlFor="new-password">New password</label>
    <div className="settings-password-input">
      <input
        id="new-password"
        type={showNewPassword ? "text" : "password"}
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        placeholder="At least 8 characters"
        minLength={8}
        autoComplete="new-password"
      />
      <button
        type="button"
        onClick={() => setShowNewPassword(!showNewPassword)}
        aria-label="Toggle new password visibility"
      >
        {showNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>

    <label htmlFor="confirm-new-password">Confirm new password</label>
    <div className="settings-password-input">
      <input
        id="confirm-new-password"
        type={showConfirmPassword ? "text" : "password"}
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        placeholder="Enter your new password again"
        autoComplete="new-password"
      />
      <button
        type="button"
        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
        aria-label="Toggle password confirmation visibility"
      >
        {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>

    {passwordError && (
      <p className="settings-password-error">{passwordError}</p>
    )}

    {passwordMessage && (
      <p className="settings-password-success">{passwordMessage}</p>
    )}

    <button
      type="button"
      className="settings-change-password-button"
      onClick={changePassword}
      disabled={passwordLoading || !newPassword || !confirmPassword}
    >
      {passwordLoading ? "Updating..." : "Update password"}
    </button>
  </div>

  <div className="settings-signout-card">
    <div>
      <strong>Sign out of Lumora</strong>
      <p>End your current session on this device.</p>
    </div>

    <form action={signOut}>
      <button type="submit" className="settings-signout-button">
        <LogOut size={16} />
        Sign out
      </button>
    </form>
  </div>
</div>
                  </div>

                  <div className="settings-security-item">
                    <div className="settings-preference-icon">
                      <LockKeyhole size={17} />
                    </div>

                    <div>
                      <strong>Authentication</strong>
                      <span>
                        Your account is managed through Supabase Auth.
                      </span>
                    </div>

                    <span className="settings-status-tag">
                      Connected
                    </span>
                  </div>

                  <div className="settings-security-item">
                    <div className="settings-preference-icon">
                      <Database size={17} />
                    </div>

                    <div>
                      <strong>Personal data storage</strong>
                      <span>
                        Your records are stored in your account's
                        database.
                      </span>
                    </div>

                    <span className="settings-status-tag">
                      Connected
                    </span>
                  </div>

                  <div className="settings-security-item">
                    <div className="settings-preference-icon">
                      <ShieldCheck size={17} />
                    </div>

                    <div>
                      <strong>Row Level Security</strong>
                      <span>
                        Database access is restricted through
                        user-level policies.
                      </span>
                    </div>

                    <span className="settings-status-tag">
                      Enabled
                    </span>
                  </div>

                  <div className="settings-info-strip">
                    <Info size={15} />
                    <span>
                      Keep your login credentials private. Database
                      security also depends on correctly configured
                      Supabase policies.
                    </span>
                  </div>

                </div>
              )}

              {/* =================================
                  ABOUT LUMORA
              ================================= */}

              {activeSection === "about" && (
                <div className="settings-section">

                  <div className="settings-about-brand">
                    <div className="settings-about-logo">
                      <Monitor size={27} />
                    </div>

                    <div>
                      <h3>
                        Lumora<span>.</span>
                      </h3>
                      <p>Your life, organised.</p>
                    </div>

                    <span className="settings-version">
                      v0.1.0
                    </span>
                  </div>

                  <p className="settings-about-description">
                    Lumora is a personal command centre designed to
                    bring everyday life into one organised space —
                    from your daily tasks and habits to fitness,
                    finances and personal notes.
                  </p>

                  <div className="settings-about-features">
                    <div>
                      <Check size={14} /> Daily organisation
                    </div>

                    <div>
                      <Check size={14} /> Habit and fitness tracking
                    </div>

                    <div>
                      <Check size={14} /> Personal finance overview
                    </div>

                    <div>
                      <Check size={14} /> Notes and analytics
                    </div>
                  </div>

                  <div className="settings-about-footer">
                    <Smartphone size={17} />

                    <div>
                      <strong>
                        Built for your everyday life.
                      </strong>

                      <span>
                        Web first · Mobile experience planned
                      </span>
                    </div>
                  </div>

                </div>
              )}

            </>
          )}

        </div>
      </div>
    </section>
  );
}
