import { createClient } from "@libsql/client/web";

const url = process.env.NEXT_PUBLIC_TURSO_DATABASE_URL;
const authToken = process.env.NEXT_PUBLIC_TURSO_AUTH_TOKEN;

if (!url || !authToken) {
  // eslint-disable-next-line no-console
  console.error(
    "Missing Turso configuration. Set NEXT_PUBLIC_TURSO_DATABASE_URL and NEXT_PUBLIC_TURSO_AUTH_TOKEN in .env"
  );
}

const db = createClient({
  url: url || "libsql://invalid.turso.io",
  authToken: authToken || "",
});

export default db;
