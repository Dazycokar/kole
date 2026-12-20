# Kolé

Kolé sells houses and land from developers in Lagos (Ikoyi, Victoria Island, Banana Island, Lekki axis) and luxury Abuja (Maitama, Asokoro, Guzape). Kolé is the go-between: **developers have no login**, and **buyers sign up and get a dashboard**. Built with Next.js 14.

## Run it

```
npm install
npm run dev        # http://localhost:3000
```



## Who can do what

- **Buyers** sign up at `/register` (free) and log in at `/login`. Their dashboard (`/dashboard`) shows their saved shortlist, their chats with the Kolé team, and their details and password.
- **The Kolé team (admin)**  The team dashboard at `/admin` is where you add and edit properties, add the developers you work with, answer buyer chats, see all buyers and what they saved, and handle partner requests.
- **Ongoing projects** are managed under Admin > Ongoing projects and shown publicly at `/projects`. Mark a home or estate as ongoing, then select full purchase, installments and/or investment. Add an installment schedule and optional investment terms; the site introduces buyers to Kolé and does not take payments or guarantee returns.
- **Developers** never log in. They open `/partner` and send a request. You add them under Admin > Developers, then pick them when you add a property. Their phone and email stay private to the team.

## What is in it

- **3D view** on every listing with two or more photos, plus an optional **360° tour** when you upload a 2:1 panorama.
- **Search on the landing page** (live match count, suggestions, Buy / Rent / Land tabs), **Top buildings** (most expensive houses for sale) and **Top lands** (most expensive plots, with price per sqm). Both re-rank by themselves.
- **A page for every nav link**: `/buildings`, `/lands`, `/top-buildings`, `/top-lands`, `/areas` (and `/areas/ikoyi` etc.), `/developers` and `/developers/<id>`, plus `/search`, `/saved`, `/about`, `/guide` and `/partner`.
- **Built for buyers abroad**: each listing shows which title documents the developer can show, build stage, handover month, payment plan and when it was last updated. The admin can tick "Documents checked" on a listing and "Verified" on a developer. Buyers chat with Kolé (ready questions for a live video tour, document copies and escrow) and can say where they live so the team can plan a call. `/guide` has the 5 checks before paying.
- **Developer types**: Luxury residential, Estate and land, Affordable and mortgage-ready, Commercial and mixed-use, Joint-venture, Individual and small. The Developers page filters by kind.
- **Developer logos** can be uploaded or linked while adding or editing a developer; they appear on the public Developers pages.

## Notes

- **Storage.** The database is Supabase Postgres (set `DATABASE_URL`). Everything (listings, accounts, chats, contact messages) lives there. Photos, 360 photos and videos live in Supabase Storage (set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`). Without them the site falls back to `data/` on your own computer. On Vercel without a database it still opens, but shows a warning in the admin area because Vercel's disk is wiped.





## Sign-up and login

Sign-up asks for name, email, **country** (searchable list with flags, pre-filled from the visitor's browser region), an optional **phone number with a country-code selector** (formatted as you type and checked for the chosen country), and a password with a strength bar and show/hide. Phones are stored in one standard form (for example `+2348012345678`) and the country is saved with its ISO code. The same fields are in the buyer app and in the profile form on the buyer dashboard. The country list is in `lib/countries.ts`, phone checks use `libphonenumber-js`.

Use **Forgot your password?** on the login page to request a reset email. Reset links expire after 30 minutes and can be used once; changing the password signs out other sessions. Password resets are currently for buyer/client accounts and require SMTP settings plus `SITE_URL`.

## 3D, video and 360

Every listing with two or more photos gets the 3D view: large photos in depth, a thumbnail strip, and a full-screen viewer with zoom. Add up to four videos per listing in the property form (a cover image is made for you). A 360 tour opens full screen too.

## Teams

Admin, then Teams: create teams (for example "Ikoyi Desk", "Abuja Desk"), list the areas each covers, and add members with their own logins. A new enquiry goes to the team covering the property's area (otherwise the least busy team). Buyers see the team name on the chat, on each reply and under "Teams attending to you" on their dashboard. Team members see only their own team's chats; the admin sees all and can move a chat to another team from the conversation.

## Notifications

Signed-in clients and staff see in-app notifications for new chat messages and newly published ongoing projects. They can opt in to browser push alerts from the bell menu in the header. Configure `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` on the server to enable push; generate a key pair with `npx web-push generate-vapid-keys`. Push requires HTTPS (localhost is supported for development). Keep the private key server-side.

- 18 sample listings and 4 sample developers are included, marked "Sample". Remove them in the team dashboard with "Remove sample data".
- The site takes no payments. The "checked" ticks only mean something if the team has really seen the documents.
- Fonts load from Google Fonts, so the first build needs internet.


## Mobile app

The React Native buyer app is in the separate `kole-mobile` folder (Expo SDK 58). It uses `/api/properties`, `/api/auth/*` (token login), `/api/saved` and the chat routes of this site. Send `Authorization: Bearer <token>`; the login and sign-up responses include the token.

## Chat: automatic reply, online routing and files

- A new chat gets an automatic "Kolé assistant" message first. If a team has someone online it says so; if nobody is online it says the team will reply when back (set the hours it quotes with `KOLE_HOURS`).
- Before a team member has replied, the assistant responds to each client message using the conversation history and confirmed listing details. It stops auto-answering once a team member replies. When OpenAI is not configured or unavailable, the built-in listing FAQ answers known questions; anything else is passed to the team.
- To enable the AI conversation, set `OPENAI_API_KEY` in your server environment. Optionally set `OPENAI_MODEL` (defaults to `gpt-4o-mini`). Client chat text and relevant listing details are sent to OpenAI when enabled. Keep the key server-side; never add it to client code.
- New chats go to a team that has an agent online right now (a team covering the property's area is preferred). Until a person from the team has replied, a chat sitting with an offline team moves to a team that comes online, and the assistant says so.
- An agent counts as online while the website inbox or the Team app is open (a ping every 25 s; 75 s of silence = offline). Agents can switch Online/Away on the Messages page or in the Team app's Me tab.
- Clients and the team can send photos, PDF, Word, Excel, PowerPoint, TXT and CSV (up to 5 per message, 4 MB each on Vercel). Files are checked by content, stored in the database/uploads folder (not the public bucket) and opened through links that expire after an hour.
- Clients can permanently delete a conversation from their Messages page. This removes its messages from the team/admin history too; attachments no longer referenced by another message are deleted as well.
