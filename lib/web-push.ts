import webpush from "web-push";
import { mutate, readDb } from "./db";
import type { BrowserPushSubscription, Db, UserNotification } from "./types";

const publicKey = process.env.VAPID_PUBLIC_KEY?.trim() ?? "";
const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() ?? "";
const subject = process.env.VAPID_SUBJECT?.trim() || "mailto:admin@kole.local";

export function pushPublicKey(): string | null {
  return publicKey && privateKey ? publicKey : null;
}

export async function sendPushNotifications(notifications: UserNotification[]): Promise<void> {
  if (!notifications.length || !publicKey || !privateKey) return;

  let db: Db;
  try {
    db = await readDb();
  } catch (error) {
    console.error("[web-push] Could not load notification subscriptions.", error);
    return;
  }
  const byUser = new Map<string, UserNotification>();
  for (const notification of notifications) byUser.set(notification.userId, notification);
  const subscriptions = db.pushSubscriptions.filter((subscription) => byUser.has(subscription.userId));
  if (!subscriptions.length) return;

  try {
    webpush.setVapidDetails(subject, publicKey, privateKey);
  } catch (error) {
    console.error("[web-push] VAPID configuration is invalid.", error);
    return;
  }
  await Promise.all(subscriptions.map(async (subscription) => {
    const notification = byUser.get(subscription.userId);
    if (!notification) return;
    try {
      await webpush.sendNotification(
        { endpoint: subscription.endpoint, keys: subscription.keys },
        JSON.stringify({ title: notification.title, body: notification.body, url: notification.url }),
        { TTL: 60 * 60 },
      );
    } catch (error) {
      const statusCode = typeof error === "object" && error !== null && "statusCode" in error ? error.statusCode : undefined;
      console.error("[web-push] Could not deliver notification.", error);
      if (statusCode === 404 || statusCode === 410) {
        try {
          await mutate((current) => {
            current.pushSubscriptions = current.pushSubscriptions.filter((item) => item.endpoint !== subscription.endpoint);
          });
        } catch (cleanupError) {
          console.error("[web-push] Could not remove expired subscription.", cleanupError);
        }
      }
    }
  }));
}

export function validPushSubscription(value: unknown): value is Pick<BrowserPushSubscription, "endpoint" | "keys"> {
  if (typeof value !== "object" || value === null) return false;
  const subscription = value as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  return typeof subscription.endpoint === "string"
    && subscription.endpoint.length <= 2048
    && subscription.endpoint.startsWith("https://")
    && typeof subscription.keys?.p256dh === "string"
    && subscription.keys.p256dh.length <= 256
    && typeof subscription.keys?.auth === "string"
    && subscription.keys.auth.length <= 256;
}
