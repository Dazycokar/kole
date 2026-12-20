"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { timeAgo } from "@/lib/format";

interface NotificationItem {
  id: string;
  kind: "message" | "project";
  title: string;
  body: string;
  url: string;
  createdAt: string;
  readAt?: string;
}

interface NotificationResponse {
  notifications: NotificationItem[];
  unread: number;
  pushKey: string | null;
  subscribed: boolean;
}

function decodeKey(value: string): Uint8Array {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const binary = atob((value + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export default function NotificationCenter() {
  const router = useRouter();
  const [data, setData] = useState<NotificationResponse | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load notifications.");
      setData(result);
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load notifications.");
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 20000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!panel.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  async function markRead(id?: string) {
    const payload = id ? { id } : { all: true };
    const response = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not update notifications.");
    setData((current) => current && ({
      ...current,
      unread: id ? Math.max(0, current.unread - Number(current.notifications.some((item) => item.id === id && !item.readAt))) : 0,
      notifications: current.notifications.map((item) => !id || item.id === id ? { ...item, readAt: item.readAt || new Date().toISOString() } : item),
    }));
  }

  async function togglePush() {
    if (!data || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        throw new Error("Browser notifications are not supported in this browser.");
      }
      const registration = await navigator.serviceWorker.register("/sw.js");
      const existing = await registration.pushManager.getSubscription();
      if (existing && data.subscribed) {
        const response = await fetch("/api/notifications/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: existing.endpoint }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not turn off browser notifications.");
        await existing.unsubscribe();
        setData((current) => current && ({ ...current, subscribed: false }));
      } else {
        if (!data.pushKey) throw new Error("Browser push is not configured on this site yet.");
        let permission = Notification.permission;
        if (permission === "default") permission = await Notification.requestPermission();
        if (permission !== "granted") throw new Error("Allow notifications in your browser settings to receive alerts.");
        const subscription = existing ?? await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeKey(data.pushKey),
        });
        const response = await fetch("/api/notifications/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(subscription.toJSON()),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not enable browser notifications.");
        setData((current) => current && ({ ...current, subscribed: true }));
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update browser notification settings.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="notification-center" ref={panel}>
      <button
        type="button"
        className="notification-trigger"
        aria-label={data?.unread ? `Notifications, ${data.unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
        </svg>
        {!!data?.unread && <span className="notification-count">{data.unread > 99 ? "99+" : data.unread}</span>}
      </button>
      {open && (
        <section className="notification-panel" aria-label="Notifications">
          <div className="notification-panel-head">
            <b>Notifications</b>
            {!!data?.unread && <button type="button" className="linkbtn" onClick={() => markRead().catch((reason) => setError(reason instanceof Error ? reason.message : "Could not update notifications."))}>Mark all read</button>}
          </div>
          {error && <p className="notification-error" role="alert">{error}</p>}
          {!data && !error && <p className="notification-empty">Loading notifications…</p>}
          {data?.notifications.length === 0 && <p className="notification-empty">You’re all caught up.</p>}
          {!!data?.notifications.length && (
            <ul className="notification-list">
              {data.notifications.map((item) => (
                <li key={item.id} data-unread={!item.readAt || undefined}>
                  <Link href={item.url} onClick={(event) => {
                    event.preventDefault();
                    markRead(item.id)
                      .catch((reason) => setError(reason instanceof Error ? reason.message : "Could not update notification."))
                      .finally(() => {
                        setOpen(false);
                        router.push(item.url);
                      });
                  }}>
                    <span className="notification-kind">{item.kind === "message" ? "Message" : "Project"}</span>
                    <b>{item.title}</b>
                    <span>{item.body}</span>
                    <small>{timeAgo(item.createdAt)}</small>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {!data?.pushKey && <p className="notification-empty">Browser alerts need VAPID keys configured by the site administrator.</p>}
          <button type="button" className="notification-push" disabled={busy || !data || !data.pushKey} onClick={togglePush}>
            {busy ? "Updating…" : !data?.pushKey ? "Browser alerts unavailable" : data.subscribed ? "Turn off browser alerts" : "Enable browser alerts"}
          </button>
        </section>
      )}
    </div>
  );
}
