import { NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { mutate, readDb } from "@/lib/db";
import { err, ok, readJson, sameOrigin } from "@/lib/http";
import { pushPublicKey } from "@/lib/web-push";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getUser();
  if (!user) return err("Log in first.", 401);
  const db = await readDb();
  const allNotifications = db.notifications
    .filter((notification) => notification.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return ok({
    notifications: allNotifications.slice(0, 50),
    unread: allNotifications.filter((notification) => !notification.readAt).length,
    pushKey: pushPublicKey(),
    pushConfigured: !!pushPublicKey(),
    subscribed: db.pushSubscriptions.some((subscription) => subscription.userId === user.id),
  });
}

export async function PATCH(req: NextRequest) {
  if (!sameOrigin(req)) return err("Request blocked.", 403);
  const user = await getUser();
  if (!user) return err("Log in first.", 401);
  const body = await readJson(req);
  if (!body || (body.all !== true && typeof body.id !== "string")) return err("Choose a notification to mark as read.");

  await mutate((db) => {
    const now = new Date().toISOString();
    for (const notification of db.notifications) {
      if (notification.userId === user.id && (body.all === true || notification.id === body.id)) {
        notification.readAt ??= now;
      }
    }
  });
  return ok({ updated: true });
}
