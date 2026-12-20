import { NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { mutate } from "@/lib/db";
import { err, ok, readJson, sameOrigin } from "@/lib/http";
import { pushPublicKey, validPushSubscription } from "@/lib/web-push";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return err("Request blocked.", 403);
  const user = await getUser();
  if (!user) return err("Log in first.", 401);
  if (!pushPublicKey()) return err("Browser notifications are not configured on this site yet.", 503);
  const body = await readJson(req);
  if (!validPushSubscription(body)) return err("The browser subscription is invalid.");

  await mutate((db) => {
    const existing = db.pushSubscriptions.find((item) => item.endpoint === body.endpoint);
    if (existing) {
      existing.userId = user.id;
      existing.keys = body.keys;
      return;
    }
    db.pushSubscriptions.push({
      userId: user.id,
      endpoint: body.endpoint,
      keys: body.keys,
      createdAt: new Date().toISOString(),
    });
  });
  return ok({ subscribed: true }, 201);
}

export async function DELETE(req: NextRequest) {
  if (!sameOrigin(req)) return err("Request blocked.", 403);
  const user = await getUser();
  if (!user) return err("Log in first.", 401);
  const body = await readJson(req);
  if (!body || typeof body.endpoint !== "string") return err("Choose a browser subscription to remove.");

  await mutate((db) => {
    db.pushSubscriptions = db.pushSubscriptions.filter((item) => item.userId !== user.id || item.endpoint !== body.endpoint);
  });
  return ok({ subscribed: false });
}
