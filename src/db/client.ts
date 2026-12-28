import "server-only";
import { createClient } from "@libsql/client/web";

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !authToken) {
  // eslint-disable-next-line no-console
  console.error(
    "Missing Turso configuration. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in .env (server-side only, never NEXT_PUBLIC_)."
  );
}

const db = createClient({
  url: url || "libsql://invalid.turso.io",
  authToken: authToken || "",
});

export default db;
