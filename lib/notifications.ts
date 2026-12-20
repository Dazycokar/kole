import { newId } from "./ids";
import { staffCanSee } from "./queries";
import type { Db, Property, Thread, User, UserNotification } from "./types";

function createForUsers(
  db: Db,
  users: User[],
  notification: Omit<UserNotification, "id" | "userId" | "createdAt">,
): UserNotification[] {
  const createdAt = new Date().toISOString();
  const created = users
    .filter((user) => user.status === "active" && !user.demo)
    .map((user) => ({ ...notification, id: newId(), userId: user.id, createdAt }));
  db.notifications.push(...created);
  for (const userId of new Set(created.map((item) => item.userId))) {
    const keep = new Set(
      db.notifications
        .filter((item) => item.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 100)
        .map((item) => item.id),
    );
    db.notifications = db.notifications.filter((item) => item.userId !== userId || keep.has(item.id));
  }
  return created;
}

export function notifyProjectPublished(db: Db, property: Property): UserNotification[] {
  if (!property.published || !property.ongoingProject || property.demo) return [];
  const recipients = db.users.filter((user) => user.role === "client" || user.role === "admin" || user.role === "agent");
  return createForUsers(db, recipients, {
    kind: "project",
    title: "New ongoing project",
    body: property.title,
    url: `/properties/${property.id}`,
  });
}

export function notifyMessageRecipients(
  db: Db,
  thread: Thread,
  sender: User,
  body: string,
  hasAttachments: boolean,
): UserNotification[] {
  const recipients = sender.role === "client"
    ? db.users.filter((user) => (user.role === "admin" || user.role === "agent") && staffCanSee(user, thread))
    : sender.role === "admin" || sender.role === "agent"
      ? db.users.filter((user) => user.id === thread.clientId)
      : [];
  if (!recipients.length) return [];

  const message = body.trim() || (hasAttachments ? "Sent an attachment." : "Sent a message.");
  return createForUsers(db, recipients, {
    kind: "message",
    title: "New message",
    body: message.slice(0, 180),
    url: sender.role === "client"
      ? `/admin/messages?thread=${thread.id}`
      : `/chat?thread=${thread.id}`,
  });
}
