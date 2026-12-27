import { createClient } from "@libsql/client";

export const dynamic = "force-dynamic";

const now = () => new Date().toISOString();

export async function POST(request) {
  try {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      return Response.json(
        {
          error:
            "Google login is not set up. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID to .env.",
        },
        { status: 503 }
      );
    }

    const { credential } = await request.json().catch(() => ({}));
    if (!credential) {
      return Response.json({ error: "Missing Google credential" }, { status: 400 });
    }

    const verify = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(
        credential
      )}`,
      { signal: AbortSignal.timeout(8000), cache: "no-store" }
    );
    const payload = await verify.json().catch(() => null);
    if (!verify.ok || !payload?.sub) {
      return Response.json(
        { error: "Google sign-in failed. Try again." },
        { status: 401 }
      );
    }
    if (payload.aud !== clientId) {
      return Response.json(
        { error: "This Google token is for another app." },
        { status: 401 }
      );
    }

    const url = process.env.NEXT_PUBLIC_TURSO_DATABASE_URL;
    const authToken = process.env.NEXT_PUBLIC_TURSO_AUTH_TOKEN;
    if (!url || !authToken) {
      return Response.json(
        { error: "Database is not configured" },
        { status: 500 }
      );
    }

    const db = createClient({ url, authToken });
    const userId = `google-${payload.sub}`;
    const existing = await db.execute({
      sql: "SELECT id FROM users WHERE id = ?",
      args: [userId],
    });

    if (!existing.rows.length) {
      const name =
        payload.name || payload.email?.split("@")[0] || "Google User";
      const countResult = await db.execute("SELECT COUNT(*) AS c FROM users");
      let number = Number(countResult.rows[0]?.c || 0) + 1001;
      const slug =
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || "user";
      let username = `${slug}-${number}`;
      // Keep usernames unique.
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const taken = await db.execute({
          sql: "SELECT id FROM users WHERE username = ?",
          args: [username],
        });
        if (!taken.rows.length) break;
        number += 1;
        username = `${slug}-${number}`;
      }
      await db.execute({
        sql: "INSERT INTO users (id, created_at, name, username, avatar) VALUES (?, ?, ?, ?, ?)",
        args: [userId, now(), name, username, payload.picture || ""],
      });
    }

    return Response.json({ userId });
  } catch {
    return Response.json(
      { error: "Google sign-in failed. Try again." },
      { status: 500 }
    );
  }
}
