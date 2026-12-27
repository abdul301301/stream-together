import { createClient } from "@libsql/client/web";

const url = process.env.REACT_APP_TURSO_DATABASE_URL;
const authToken = process.env.REACT_APP_TURSO_AUTH_TOKEN;

if (!url || !authToken) {
  // eslint-disable-next-line no-console
  console.error(
    "Missing Turso configuration. Set REACT_APP_TURSO_DATABASE_URL and REACT_APP_TURSO_AUTH_TOKEN in .env"
  );
}

const db = createClient({
  url: url || "libsql://invalid.turso.io",
  authToken: authToken || "",
});

export default db;
