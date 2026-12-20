import type { DevType, Stage } from "./devtypes";

export type Role = "client" | "developer" | "admin" | "agent";
export type UserStatus = "active" | "pending" | "suspended";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  phone?: string;
  company?: string;
  /** Public developer logo URL. */
  logoUrl?: string;
  /** Developer profile. */
  devType?: DevType;
  about?: string;
  rcNumber?: string;
  /** Set by the admin after checking this developer. */
  verified?: boolean;
  /** Clients: where they live, so developers know the time zone and can plan a video tour. */
  country?: string;
  /** ISO code of `country`, when it was picked from the list. */
  countryCode?: string;
  /** Agents: the Kolé team they work in. */
  teamId?: string;
  /** Agents: last time their inbox was open (the apps and website ping it). */
  lastSeen?: string;
  /** Agents: switched to Away, so new chats skip them even while the app is open. */
  away?: boolean;
  /** Incremented to revoke existing sessions after a password reset. */
  authVersion?: number;
  /** Developer partners only: private contact for the Kolé team. Never shown to buyers. */
  contactEmail?: string;
  status: UserStatus;
  demo?: boolean;
  createdAt: string;
}
export type PublicUser = Omit<User, "passwordHash" | "authVersion">;

export type PropType = "house" | "land";
export type Purpose = "sale" | "rent";
export type PStatus = "available" | "reserved" | "sold";
export type PurchaseOption = "full" | "installments" | "investment";

export interface PropertyVideo {
  url: string;
  /** Still frame shown before play. */
  poster?: string;
  title?: string;
}

export interface Property {
  id: string;
  title: string;
  type: PropType;
  subtype: string;
  purpose: Purpose;
  price: number;
  priceNote: string;
  city: string;
  area: string;
  address: string;
  beds?: number;
  baths?: number;
  parking?: number;
  sizeSqm?: number;
  plotSqm?: number;
  titleDoc: string;
  description: string;
  features: string[];
  photos: string[];
  /** Optional 2:1 equirectangular photo for the 360 tour. */
  panorama?: string;
  /** Walk-through videos (up to 4), uploaded by the Kolé team. */
  videos?: PropertyVideo[];
  /** Buildings only. */
  stage?: Stage;
  /** Expected handover month, YYYY-MM. */
  handover?: string;
  paymentPlan?: string;
  /** Documents the developer says are available to show. */
  docs?: string[];
  /** Ongoing homes and estates shown on the dedicated Projects page. */
  ongoingProject?: boolean;
  /** Ways a buyer can participate in an ongoing project. */
  purchaseOptions?: PurchaseOption[];
  /** Optional explanation of the investment structure; not a return guarantee. */
  investmentDetails?: string;
  /** Set by the admin after seeing the documents. Cleared when a developer edits the title or documents. */
  verified?: boolean;
  status: PStatus;
  featured: boolean;
  published: boolean;
  developerId: string;
  developerName: string;
  demo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Thread {
  id: string;
  propertyId: string;
  clientId: string;
  createdAt: string;
  updatedAt: string;
  clientReadAt: string;
  staffReadAt: string;
  /** The Kolé team attending to this client on this property. */
  teamId?: string;
}
export interface Team {
  id: string;
  name: string;
  /** Short line the client sees, e.g. "Ikoyi and Lagos Island homes". */
  focus?: string;
  /** Areas or cities this team covers. New enquiries about them go to this team first. */
  areas: string[];
  createdAt: string;
}

/** A file shared in a conversation. The bytes live in kole_files / the uploads folder, never in the public bucket. */
export interface Attachment {
  file: string;
  name: string;
  mime: string;
  size: number;
}

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  /** "system" is the Kolé assistant's automatic note. */
  senderRole: "client" | "staff" | "system";
  attachments?: Attachment[];
  /** Who wrote it, as they were named at the time. */
  agentName?: string;
  teamName?: string;
  /** Client message that triggered an automatic assistant reply. */
  replyToId?: string;
  body: string;
  createdAt: string;
}

export interface Db {
  meta: { secret: string; createdAt: string };
  users: User[];
  properties: Property[];
  teams: Team[];
  threads: Thread[];
  messages: Message[];
  saves: Save[];
  partnerRequests: PartnerRequest[];
  contacts: ContactMessage[];
  notifications: UserNotification[];
  pushSubscriptions: BrowserPushSubscription[];
  passwordResets?: PasswordReset[];
}

export interface PasswordReset {
  userId: string;
  tokenHash: string;
  expiresAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
  propertyId?: string;
  createdAt: string;
  handled: boolean;
  /** Whether the notification email was accepted by the SMTP server. */
  emailed: boolean;
}

export interface PartnerRequest {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  message: string;
  createdAt: string;
  handled: boolean;
}

export interface Save {
  userId: string;
  propertyId: string;
  createdAt: string;
}

export interface UserNotification {
  id: string;
  userId: string;
  kind: "message" | "project";
  title: string;
  body: string;
  url: string;
  createdAt: string;
  readAt?: string;
}

export interface BrowserPushSubscription {
  userId: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  createdAt: string;
}

export interface ThreadSummary {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertyPhoto: string;
  propertyArea: string;
  counterpart: string;
  counterpartNote?: string;
  teamId?: string;
  teamName?: string;
  lastMessage: { body: string; createdAt: string; mine: boolean } | null;
  unread: number;
  updatedAt: string;
}

export interface ChatAttachment extends Attachment {
  /** Signed link that works for an hour, so images and downloads open without any headers. */
  url: string;
  image: boolean;
}

export interface ChatMessage extends Omit<Message, "attachments"> {
  senderName: string;
  attachments?: ChatAttachment[];
}
