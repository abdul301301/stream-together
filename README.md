<p align="center">
  <img src="./public/stream-together-logo.png" width="96" alt="Stream Together logo">
</p>

<h1 align="center">Stream Together</h1>

<p align="center">
  Watch movies and listen to music together with your friends.<br>
  Group chat like WhatsApp, plus video search and synced streaming from a link.
</p>

## Features

- Written in TypeScript with Next.js App Router (Next.js 16) and React 19
- Light and dark theme with the animated circle-reveal toggle (View Transitions API), saved in the browser, with no flash on first load
- Server-rendered landing page with hero, features, how it works, FAQ, creator section, and start buttons
- SEO: descriptive title and meta description, canonical URL, Open Graph and Twitter cards, JSON-LD structured data, `robots.txt`, and `sitemap.xml`
- Creator credits and links for Ali Hamza (AliHamza-Coder), founder of Hamvero, with GitHub profile and source repository
- Search YouTube videos inside the app and press "Load more videos" for more
- Paste YouTube playlist links to play the first video or add the whole playlist to the queue
- Support for YouTube, Vimeo, Google Drive video links, and direct video files
- WhatsApp-style chat: replies, emoji picker, emoji sender, reactions with any emoji, a WhatsApp-style list of who reacted, and delete own message
- Every channel member gets their own distinct name, avatar ring, and reaction color, with colored role badges (creator, admin, member)
- "Paste a link" in chat shows a small video preview before you send it
- Search recommendations based on your last search, plus a "Find similar videos" button on a selected result
- Player keeps every video inside the container edges on desktop and mobile, and the fullscreen button expands it to the whole screen
- Light and dark theme toggle in the channel bar, landing page, and sign-up screen
- Group channels with private invite links and roles (creator, admin, member)
- 3-dot channel menu and right-click menu for edit, search, delete, and leave options
- Role controls: creator has full control and can promote/demote admins or delete the channel; admins control playback, the queue, and remove regular members; members chat, react, and request videos
- Mini loaders on buttons while actions are running
- Shared queue with drag-to-reorder and "Up Next" list (creator/admin controls)
- Loop playback modes: **Off** (stop after the last video), **One** (repeat the current song/video), and **All** (loop the whole queue/playlist)
- Live floating video reactions inside the player (ephemeral, not stored in the database)
- Persistent per-song ratings (1–5 stars) and emoji reactions for every channel member, synced in realtime
- Presence indicator (who is watching or listening)
- Invite links, live sync, queue, chat, members, and presence via Supabase Realtime Broadcast + Presence (with polling fallback)
- Guest access and optional Google sign-in

## Tech Stack

- [Next.js 16](https://nextjs.org) (App Router, Turbopack)
- [React 19](https://react.dev)
- [TypeScript](https://www.typescriptlang.org)
- [Turso](https://turso.tech) database (SQLite / libSQL) with `@libsql/client`
- [Tailwind CSS](https://tailwindcss.com)
- [TanStack Query](https://tanstack.com/query) v5
- React Context + Reducer

## Requirements

- [Node.js](https://nodejs.org/en/download/) version 20.9 or newer

## Setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create a Turso database and get its URL and token:

   ```sh
   turso db create stream-together
   turso db show stream-together --url
   turso db tokens create stream-together
   ```

3. Create the tables in your Turso database:

   ```sh
   turso db shell stream-together < schema.sql
   ```

   Or paste the contents of [`schema.sql`](./schema.sql) into the SQL console of the Turso dashboard.

4. Copy `.env.example` to `.env` and fill in the values:

   ```env
   TURSO_DATABASE_URL = libsql://your-database-org.region.turso.io
   TURSO_AUTH_TOKEN = your-turso-auth-token
   NEXT_PUBLIC_GOOGLE_CLIENT_ID =
   NEXT_PUBLIC_SUPABASE_URL =
   NEXT_PUBLIC_SUPABASE_ANON_KEY =
   NEXT_PUBLIC_SITE_URL = http://localhost:3000
   NEXT_PUBLIC_BASE_URL = http://localhost:3000
   NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION =
   ```

   > `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are server-only secrets. Never add `NEXT_PUBLIC_` to them.

5. Start the app:

   ```sh
   npm run dev
   ```

   Open http://localhost:3000.

Do not commit `.env`. It is already listed in `.gitignore`.

## Google Sign-In (Optional)

The app works with guest access without any Google setup. To turn on **Continue with Google**:

1. Open [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
2. Create an OAuth client ID of type **Web application**.
3. Add your site to **Authorized JavaScript origins**. For local use, add `http://localhost:3000`. Add your production URL too.
4. Copy the Client ID into `.env`:

   ```env
   NEXT_PUBLIC_GOOGLE_CLIENT_ID = your-client-id.apps.googleusercontent.com
   ```

5. Restart the app.

Google sign-in only verifies who you are. Your channels, messages, and queue data are stored in your Turso database, not in your Gmail account. Users who sign in with Google get a stable user id based on their Google account.

If `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is empty, the Google button shows a small setup note.

## Supabase Realtime (Optional)

Turso remains the database and source of truth for users, channels, messages, queue, roles, and playback state. Supabase is used **only** for Realtime Broadcast + Presence, not Auth or Postgres.

1. Create a Supabase project and copy the Project URL and the publishable (or legacy anon public) key.
2. Add both values to `.env`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL = https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY = your-publishable-or-anon-key
   ```

3. Restart the dev server.

If these variables are blank, the app falls back to polling automatically. Realtime events are trigger-only; clients refetch authoritative state from Turso after receiving them. Video reactions travel over Broadcast and are never saved to the database.

Existing Turso databases created before `loop_mode` was added are upgraded automatically on first use. To apply it manually, run:

```sql
ALTER TABLE channels ADD COLUMN loop_mode TEXT NOT NULL DEFAULT 'off';
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Run the app in development mode |
| `npm run build` | Create a production build in `.next/` |
| `npm run start` | Run the production build |

## Project Structure

```text
app/
  layout.tsx                 Root layout, SEO metadata, JSON-LD, theme bootstrap, and global CSS
  page.tsx                   Server entry page that renders the client app
  robots.ts                  Generates /robots.txt
  sitemap.ts                 Generates /sitemap.xml
  api/search/route.ts        YouTube video search server route
  api/playlist/route.ts      YouTube playlist server route
  api/auth/google/route.ts   Google sign-in check and user setup
src/
  components/                Shared UI components (ThemeToggle.tsx has the animated theme toggle)
  context/                   App state providers (auth, channels, chat, tracks)
  db/                        Turso client and database functions
  feature/                   Chat, player, settings, and queue features
  helpers/                   Link parsing, site details, FAQ copy, and small helpers
  hooks/                     Custom React hooks
  screens/                   Landing, sign-up, and home screens
  index.css                  Tailwind layers, light/dark theme tokens, toggle and View Transition styles
public/                      Icons, logo, and manifest
schema.sql                   SQLite schema for Turso
```

## Database Schema

The full schema is in [`schema.sql`](./schema.sql).

Main tables:

- `users` – profile name, username, avatar
- `channels` – channel name and current playback state
- `members` – user membership and role in a channel
- `messages` – text, track, image, and file messages (with delete flag)
- `message_reactions` – emoji reaction per user per message
- `attachments` – legacy attachment rows (kept for older messages; new file uploads are disabled)
- `channel_invites` – invite links
- `playlists` and `tracks` – queue and track metadata
- `presence` – who is watching/listening in a channel
- `song_feedback` – one 1–5 star rating and one emoji reaction per member per song

## Video Search and Streaming Links

Open **Add a Stream** in a channel (or press the search icon in the channel bar).

- **Search Videos:** Searches YouTube through `/api/search`. No YouTube API key is needed. Click a result, then use **Play Now**, add it to the queue, or request it in chat. Press **Load more videos** to get more results.
- **YouTube video link:** Paste a watch, share, Shorts, or live link. The title is read from YouTube's public oEmbed endpoint.
- **YouTube playlist link:** Paste a playlist link such as `https://youtube.com/playlist?list=...` or a YouTube Mix link. The app loads up to 50 videos. Admins and creators can press **Play first** or **Add all**. Members can select a video and request it in chat.
- **Google Drive video link:** Paste a public Google Drive file link. The video plays in Google Drive's embedded player. Google Drive does not provide a playback control bridge, so automatic play/pause sync inside the Drive player is limited; use YouTube, Vimeo, or a direct video link for full sync.
- **Vimeo:** Paste a Vimeo video link. The title and thumbnail are read from Vimeo's public oEmbed endpoint.
- **Direct video:** Paste a link that ends in `.mp4`, `.webm`, `.ogg`, `.ogv`, `.mov`, or `.m4v`. The file name becomes the title.

### When a YouTube video asks to sign in

Some YouTube videos block embedding or need a sign-in (age restricted, region locked, or the owner disabled embedding). App login does not change this, because YouTube enforces it inside the embedded player.

- Use a direct video link for blocked movies or videos.
- Prefer embeddable videos (official audio, lyric videos, and normal videos with embedding enabled).
- YouTube links that are embeddable work without any login.

## Channel Roles and Permissions

New members join with the **member** role. The creator can promote a member to admin from channel settings.

- **Creator:** Full control: playback and loop mode, queue, edit channel name, invite and add members, promote or demote admins, remove members, delete the channel. The creator cannot be removed.
- **Admin:** Control playback and loop mode, search and queue videos, manage the queue, edit the channel name, invite and add members, and remove regular members. Admins cannot change roles or delete the channel.
- **Member:** Chat, react to messages and videos, rate and react to the current song, reply, request videos in chat, and leave the channel. Members cannot control playback, manage the queue, edit or delete the channel, or change roles.

Open the 3-dot menu in the channel bar (or right-click the channel bar) to find search, edit/info, delete, and leave options.

## Deployment

- The easiest option is [Vercel](https://vercel.com/new): import the repository and add the environment variables from `.env`.
- Set `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_BASE_URL` to your public site URL so invite links, canonical URL, sitemap, metadata, and the player origin are correct.
- Add `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` with the Google Search Console HTML tag code if you verify the site with a meta tag. You can also verify with DNS or a Google-hosted HTML file.
- Add `NEXT_PUBLIC_GOOGLE_CLIENT_ID` if you want Google sign-in. Add your production URL to Google OAuth origins.
- Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to enable Supabase Realtime. Leave them blank to keep polling fallback.
- For any Node.js host, run `npm run build` and then `npm run start`.
- Turso credentials are server-only and never exposed to the browser. All database calls go through the server route `/api/db`; set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` (never prefix them with `NEXT_PUBLIC_`).

## SEO and Google Search Console

- The landing page is server-rendered, so search engines can read the main text, headings, FAQ, and links without running JavaScript.
- `app/layout.tsx` sets the title, description, keywords, canonical URL, robots directives, Open Graph, Twitter card, author, and Google verification tag.
- `app/sitemap.ts` serves `/sitemap.xml`, and `app/robots.ts` serves `/robots.txt` with the sitemap link.
- Structured data describes the website, the free web app, the creator (Ali Hamza, founder of Hamvero), and the FAQ.
- To submit the site in Google Search Console: verify the domain, open **Sitemaps**, submit `https://your-domain/sitemap.xml`, then use **URL Inspection** to request indexing for `/`.
- Search Console must confirm indexing and ranking changes. A build or local check cannot guarantee rankings.

## Checks

Run these before deploying:

```sh
npx tsc --noEmit
npm run build
```

`npm run build` must pass for Vercel. The GitHub repository root is the Next.js app root, so Vercel can import it directly without a subfolder.

## Author

**Ali Hamza (AliHamza-Coder)** — founder of [Hamvero](https://hamvero.space) and creator of Stream Together.

- GitHub: [github.com/AliHamza-Coder](https://github.com/AliHamza-Coder)
- Repository: [github.com/AliHamza-Coder/stream-together](https://github.com/AliHamza-Coder/stream-together)
- Hamvero: [hamvero.space](https://hamvero.space)
- Email: [mralihamza.bz@gmail.com](mailto:mralihamza.bz@gmail.com)

## License

Licensed under the [MIT license](./LICENSE).
