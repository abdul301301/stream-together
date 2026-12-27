<p align="center">
  <img src="./public/stream-together-logo.png" width="96" alt="Stream Together logo">
</p>

<h1 align="center">Stream Together</h1>

<p align="center">
  Watch movies and listen to music together with your friends.<br>
  Group chat like WhatsApp, plus synced video and music streaming from a link.
</p>

## Features

- Group channels with invite links and roles (creator, admin, member)
- WhatsApp-style chat bubbles, replies, and delete message for everyone
- Emoji reactions on messages (tap to react, synced for the whole group)
- Emoji picker in the message bar to send emojis
- Image attachments in chat with drag, paste, and file picker
- Synced playback of YouTube, Vimeo, and direct video links
- Queue with drag-to-reorder and "Up Next" list
- Add a stream by pasting a link (no YouTube API key needed)
- Presence indicator (who is watching or listening)
- Local anonymous accounts (no external auth service)

## Tech Stack

- [React.js](https://react.dev) (Create React App)
- [Turso](https://turso.tech) database (SQLite / libSQL) with `@libsql/client`
- [Tailwind CSS](https://tailwindcss.com)
- [React Query](https://tanstack.com/query/v3/)
- React Context + Reducer

## Requirements

- [Node.js](https://nodejs.org/en/download/) version 18 or newer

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
   REACT_APP_TURSO_DATABASE_URL = libsql://your-database-org.region.turso.io
   REACT_APP_TURSO_AUTH_TOKEN = your-turso-auth-token
   REACT_APP_SENTRY_DSN =
   REACT_APP_BASE_URL = http://localhost:3000
   ```

5. Start the app:

   ```sh
   npm start
   ```

   Open http://localhost:3000.

Do not commit `.env`. It is already listed in `.gitignore`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Run the app in development mode |
| `npm run build` | Create a production build in `build/` |
| `npm test` | Run tests |

## Database Schema

The full schema is in [`schema.sql`](./schema.sql).

Main tables:

- `users` – profile name, username, avatar
- `channels` – channel name and current playback state
- `members` – user membership and role in a channel
- `messages` – text, track, and image messages (with delete flag)
- `message_reactions` – emoji reaction per user per message
- `attachments` – images attached to messages
- `channel_invites` – invite links
- `playlists` and `tracks` – queue and track metadata
- `presence` – who is watching/listening in a channel

## Streaming Links

- **YouTube:** Paste a normal YouTube watch, share, Shorts, or live link. The title is read from YouTube's public oEmbed endpoint. No API key is needed.
- **Vimeo:** Paste a Vimeo video link. The title and thumbnail are read from Vimeo's public oEmbed endpoint. No API key is needed.
- **Direct video:** Paste a link that ends in `.mp4`, `.webm`, `.ogg`, `.ogv`, `.mov`, or `.m4v`. The file name becomes the title.

### When a YouTube video asks to sign in

Some YouTube videos block embedding or need a sign-in (age restricted, region locked, or the owner disabled embedding). App login does not change this, because YouTube enforces it inside the embedded player.

- Use a direct video link for blocked movies or videos.
- Prefer embeddable videos (official audio, lyric videos, and normal videos with embedding enabled).
- YouTube links that are embeddable work without any login.

## Deployment

- `npm run build` creates the production files in `build/`.
- Set `REACT_APP_BASE_URL` to your public site URL so invite links and the player origin are correct.
- The Turso token is used from the browser, so it is visible in the frontend code. For a public app, add a small backend between the browser and Turso later to keep the token private.

## Author

**Ali Hamza (AliHamza-Coder)**

- GitHub: [github.com/AliHamza-Coder](https://github.com/AliHamza-Coder)
- Email: [mralihamza.bz@gmail.com](mailto:mralihamza.bz@gmail.com)

## Credits

Based on the original Listen Together project by [Aryan](https://www.linkedin.com/in/aryan-mehrabi/).

## License

Licensed under the [MIT license](./LICENSE).
