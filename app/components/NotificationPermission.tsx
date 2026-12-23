
"use client";

import { useEffect, useState } from "react";
import { Bell, BellRing, CheckCircle2 } from "lucide-react";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);

  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);

  return Uint8Array.from(
    Array.from(rawData).map((char) => char.charCodeAt(0))
  );
}

export default function NotificationPermission() {
  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >("default");

  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function checkSubscription() {
      if (!("Notification" in window)) {
        setPermission("unsupported");
        return;
      }

      setPermission(Notification.permission);

      if (!("serviceWorker" in navigator)) return;

      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();

        if (subscription) {
          setSubscribed(true);
        }
      } catch (err) {
        console.error("Could not check push subscription:", err);
      }
    }

    checkSubscription();
  }, []);

  async function enableNotifications() {
    setLoading(true);
    setError("");

    try {
      if (!("Notification" in window)) {
        setPermission("unsupported");
        return;
      }

      if (!("serviceWorker" in navigator)) {
        throw new Error("Your browser does not support service workers.");
      }

      let currentPermission = Notification.permission;

      if (currentPermission === "default") {
        currentPermission = await Notification.requestPermission();
      }

      setPermission(currentPermission);

      if (currentPermission !== "granted") {
        throw new Error(
          "Notifications are not allowed. Check your browser settings."
        );
      }

      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

      if (!publicKey) {
        throw new Error("Lumora's push notification key is missing.");
      }

      const registration = await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
        });
      }

      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(subscription.toJSON()),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Could not save your push subscription."
        );
      }

      setSubscribed(true);

      await registration.showNotification("Lumora is connected! 💗", {
        body: "You're all set to receive Lumora push notifications.",
        icon: "/icon-192.png",
      });
    } catch (err) {
      console.error("Notification setup error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while enabling notifications."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="notification-permission">
      <div className="notification-permission-icon">
        {subscribed ? <BellRing /> : <Bell />}
      </div>

      <div className="notification-permission-content">
        <h3>Notifications</h3>

        <p>
          {permission === "unsupported"
            ? "Your browser does not support notifications."
            : permission === "denied"
            ? "Notifications are blocked. Enable them in your browser settings."
            : subscribed
            ? "Lumora is connected and ready to send push notifications."
            : "Stay on track with reminders and daily updates."}
        </p>

        {error && (
          <p style={{ color: "var(--green)" }}>
            {error}
          </p>
        )}
      </div>

      {subscribed ? (
        <CheckCircle2 className="notification-success" />
      ) : permission === "denied" || permission === "unsupported" ? null : (
        <button
          type="button"
          onClick={enableNotifications}
          disabled={loading}
        >
          {loading
            ? "Connecting..."
            : permission === "granted"
            ? "Connect"
            : "Enable"}
        </button>
      )}
    </div>
  );
}
