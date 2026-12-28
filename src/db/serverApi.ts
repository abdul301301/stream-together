import "server-only";
import db from "./client";

const now = () => new Date().toISOString();

const plainRows = (result) => {
  const columns = (result.columns || []).map((col) =>
    typeof col === "string" ? col : col.name
  );
  return (result.rows || []).map((row) => {
    const obj = {};
    columns.forEach((col, index) => {
      obj[col] = row[index];
    });
    return obj;
  });
};

const all = async (sql, args = []) => plainRows(await db.execute({ sql, args }));
const get = async (sql, args = []) => (await all(sql, args))[0] || null;
const run = (sql, args = []) => db.execute({ sql, args });

let loopModeSchemaPromise: Promise<any> | null = null;
const ensureLoopModeColumn = async () => {
  if (!loopModeSchemaPromise) {
    loopModeSchemaPromise = run(
      "ALTER TABLE channels ADD COLUMN loop_mode TEXT NOT NULL DEFAULT 'off'"
    ).catch((error) => {
      const message = String(error?.message || error || "");
      if (!/duplicate column|already exists/i.test(message)) {
        // Allow a retry on the next call if the database was temporarily unreachable.
        loopModeSchemaPromise = null;
      }
    });
  }
  await loopModeSchemaPromise;
};

const isControllerRole = (role) => role === "creator" || role === "admin";

const getMemberRole = async (channelId, userId) => {
  if (!channelId || !userId) return null;
  const row = await get(
    "SELECT role FROM members WHERE channel_id = ? AND user_id = ?",
    [channelId, userId]
  );
  return row?.role || null;
};

const assertCanManage = async (channelId, userId, message) => {
  const role = await getMemberRole(channelId, userId);
  if (!isControllerRole(role)) {
    throw new Error(message || "Only channel creators and admins can do that");
  }
  return role;
};

const assertChannelMember = async (channelId, userId) => {
  if (!channelId || !userId) {
    throw new Error("Join the channel to do that");
  }
  const row = await get(
    "SELECT id FROM members WHERE channel_id = ? AND user_id = ?",
    [channelId, userId]
  );
  if (!row) {
    throw new Error("Only channel members can do that");
  }
  return row;
};

let songFeedbackSchemaPromise: Promise<any> | null = null;
const ensureSongFeedbackTable = async () => {
  if (!songFeedbackSchemaPromise) {
    songFeedbackSchemaPromise = run(
      `CREATE TABLE IF NOT EXISTS song_feedback (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        channel_id INTEGER NOT NULL,
        song_key TEXT NOT NULL,
        user_id TEXT NOT NULL,
        rating INTEGER CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
        reaction TEXT,
        UNIQUE (channel_id, song_key, user_id)
      )`
    ).catch((error) => {
      songFeedbackSchemaPromise = null;
      throw error;
    });
  }
  await songFeedbackSchemaPromise;
};

const parseJson = (value, fallback = null) => {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch (error) {
    return fallback;
  }
};

const toBool = (value) => value === 1 || value === true || value === "1";

const mapUser = (row) =>
  row
    ? {
        id: row.id,
        name: row.name,
        username: row.username,
        avatar: row.avatar,
        created_at: row.created_at,
      }
    : null;

const mapTrack = (row) =>
  row
    ? {
        id: Number(row.id),
        created_at: row.created_at,
        track_id: row.track_id,
        metadata: parseJson(row.metadata, {}),
        playlist_id: Number(row.playlist_id),
        user_id: row.user_id,
        position: Number(row.position),
        is_played: toBool(row.is_played),
      }
    : null;

const mapChannel = (row) =>
  row
    ? {
        id: Number(row.id),
        created_at: row.created_at,
        name: row.name,
        is_playing: toBool(row.is_playing),
        position: Number(row.position || 0),
        duration: row.duration === null ? null : Number(row.duration),
        start_at: row.start_at,
        track_id: row.track_id === null ? null : Number(row.track_id),
        playlist_id: row.playlist_id === null ? null : Number(row.playlist_id),
        loop_mode: ["off", "one", "all"].includes(row.loop_mode)
          ? row.loop_mode
          : "off",
      }
    : null;

/* ------------------------------ USERS / AUTH ------------------------------ */

export const createUser = async ({ id, name, avatar }) => {
  const countRow = await get("SELECT COUNT(*) AS c FROM users");
  let number = Number(countRow?.c || 0) + 1001;
  const slug = name.toLowerCase().replace(/\s+/g, "-");
  let username = `${slug}-${number}`;
  // Keep usernames unique even after users leave.
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existing = await get("SELECT id FROM users WHERE username = ?", [
      username,
    ]);
    if (!existing) break;
    number += 1;
    username = `${slug}-${number}`;
  }
  await run(
    "INSERT INTO users (id, created_at, name, username, avatar) VALUES (?, ?, ?, ?, ?)",
    [id, now(), name, username, avatar || ""]
  );
  return { status: "success", username, id, name, avatar: avatar || "" };
};

export const fetchUser = async (userId) => {
  const row = await get("SELECT * FROM users WHERE id = ?", [userId]);
  return mapUser(row);
};

/* -------------------------------- CHANNELS -------------------------------- */

export const getChannelFull = async (channelId) => {
  await ensureLoopModeColumn();
  const channelRow = await get("SELECT * FROM channels WHERE id = ?", [
    channelId,
  ]);
  const channel = mapChannel(channelRow);
  if (!channel) return null;

  const invite = await get(
    "SELECT * FROM channel_invites WHERE channel_id = ? LIMIT 1",
    [channelId]
  );
  const playlist = await get(
    "SELECT * FROM playlists WHERE channel_id = ? AND type = 'queue' LIMIT 1",
    [channelId]
  );
  const currentTrackRow = channel.track_id
    ? await get("SELECT * FROM tracks WHERE id = ?", [channel.track_id])
    : null;

  return {
    ...channel,
    channel_invites: invite ? [invite] : [],
    playlists: playlist
      ? { ...playlist, id: Number(playlist.id), channel_id: Number(playlist.channel_id) }
      : null,
    tracks: mapTrack(currentTrackRow),
  };
};

export const createChannel = async ({ name, url, userId }) => {
  await ensureLoopModeColumn();
  const channelResult = await run(
    "INSERT INTO channels (created_at, name, is_playing, position) VALUES (?, ?, 0, 0)",
    [now(), name]
  );
  const channelId = Number(channelResult.lastInsertRowid);

  await run(
    "INSERT INTO members (created_at, user_id, channel_id, role) VALUES (?, ?, ?, 'creator')",
    [now(), userId, channelId]
  );

  const inviteResult = await run(
    "INSERT INTO channel_invites (created_at, channel_id, url) VALUES (?, ?, ?)",
    [now(), channelId, url]
  );
  const invite = await get("SELECT * FROM channel_invites WHERE id = ?", [
    Number(inviteResult.lastInsertRowid),
  ]);

  const playlistResult = await run(
    "INSERT INTO playlists (created_at, name, channel_id, type) VALUES (?, 'queue', ?, 'queue')",
    [now(), channelId]
  );
  const playlistId = Number(playlistResult.lastInsertRowid);

  const trackResult = await run(
    "INSERT INTO tracks (created_at, track_id, metadata, playlist_id, user_id, position, is_played) VALUES (?, ?, ?, ?, ?, 0, 0)",
    [
      now(),
      "nOubjLM9Cbc",
      JSON.stringify({
        title: "Michael Kiwanuka - Cold Little Heart (Official Video)",
        provider: "youtube",
      }),
      playlistId,
      userId,
    ]
  );
  const trackId = Number(trackResult.lastInsertRowid);

  await run(
    "UPDATE channels SET playlist_id = ?, track_id = ? WHERE id = ?",
    [playlistId, trackId, channelId]
  );

  const channel = await getChannelFull(channelId);
  return { channels: channel, channel_invites: invite ? [invite] : [] };
};

export const updateChannelName = async (channelId, name, actorId = null) => {
  await assertCanManage(
    channelId,
    actorId,
    "Only channel creators and admins can edit the channel"
  );
  await run("UPDATE channels SET name = ? WHERE id = ?", [name, channelId]);
};

export const updateChannelPlayback = async (
  channelId,
  fields,
  actorId = null
) => {
  await ensureLoopModeColumn();
  await assertCanManage(
    channelId,
    actorId,
    "Only channel creators and admins can control playback"
  );
  const current = await get("SELECT * FROM channels WHERE id = ?", [channelId]);
  if (!current) return null;

  const sets = [];
  const args = [];
  if ("is_playing" in fields) {
    sets.push("is_playing = ?");
    args.push(fields.is_playing ? 1 : 0);
  }
  if ("position" in fields) {
    sets.push("position = ?");
    args.push(fields.position ?? 0);
  }
  if ("duration" in fields) {
    sets.push("duration = ?");
    args.push(fields.duration ?? null);
  }
  if ("track_id" in fields) {
    sets.push("track_id = ?");
    args.push(fields.track_id ?? null);
  }
  if ("playlist_id" in fields) {
    sets.push("playlist_id = ?");
    args.push(fields.playlist_id ?? null);
  }
  if ("loop_mode" in fields) {
    const mode = ["off", "one", "all"].includes(fields.loop_mode)
      ? fields.loop_mode
      : "off";
    sets.push("loop_mode = ?");
    args.push(mode);
  }

  const changedPlayback =
    ("position" in fields && fields.position !== current.position) ||
    ("is_playing" in fields &&
      Boolean(fields.is_playing) !== toBool(current.is_playing));

  if (typeof fields.start_at === "string" && fields.start_at) {
    sets.push("start_at = ?");
    args.push(fields.start_at);
  } else if (changedPlayback) {
    sets.push("start_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')");
  }

  if (!sets.length) return null;
  args.push(channelId);
  const result = await run(
    `UPDATE channels SET ${sets.join(", ")} WHERE id = ? RETURNING *`,
    args
  );
  const row =
    plainRows(result)[0] ||
    (await get("SELECT * FROM channels WHERE id = ?", [channelId]));
  return mapChannel(row);
};

export const deleteChannel = async (channelId, userId = null) => {
  const member = await get(
    "SELECT role FROM members WHERE channel_id = ? AND user_id = ?",
    [channelId, userId]
  );
  if (!member || member.role !== "creator") {
    throw new Error("Only the channel creator can delete this channel");
  }
  await run(
    "DELETE FROM message_reactions WHERE message_id IN (SELECT id FROM messages WHERE channel_id = ?)",
    [channelId]
  );
  await run(
    "DELETE FROM attachments WHERE message_id IN (SELECT id FROM messages WHERE channel_id = ?)",
    [channelId]
  );
  await run(
    "UPDATE messages SET reply_id = NULL WHERE channel_id = ?",
    [channelId]
  );
  await run("DELETE FROM messages WHERE channel_id = ?", [channelId]);
  await run(
    "DELETE FROM votes WHERE track_id IN (SELECT id FROM tracks WHERE playlist_id IN (SELECT id FROM playlists WHERE channel_id = ?))",
    [channelId]
  );
  await run(
    "DELETE FROM tracks WHERE playlist_id IN (SELECT id FROM playlists WHERE channel_id = ?)",
    [channelId]
  );
  await run("DELETE FROM playlists WHERE channel_id = ?", [channelId]);
  await run("DELETE FROM members WHERE channel_id = ?", [channelId]);
  await run("DELETE FROM channel_invites WHERE channel_id = ?", [channelId]);
  await run("DELETE FROM presence WHERE channel_id = ?", [channelId]);
  await run("DELETE FROM channels WHERE id = ?", [channelId]);
};

export const playTrack = async ({
  trackId,
  metadata,
  playlistId,
  position,
  channelId,
  userId,
}) => {
  await assertCanManage(
    channelId,
    userId,
    "Only channel creators and admins can control playback"
  );
  const insertPosition = Number(position) + 1;
  await run(
    "UPDATE tracks SET position = position + 1 WHERE playlist_id = ? AND position >= ?",
    [playlistId, insertPosition]
  );
  const inserted = await run(
    "INSERT INTO tracks (created_at, track_id, metadata, playlist_id, user_id, position, is_played) VALUES (?, ?, ?, ?, ?, ?, 1)",
    [
      now(),
      trackId,
      JSON.stringify(metadata || {}),
      playlistId,
      userId,
      insertPosition,
    ]
  );
  const newTrackId = Number(inserted.lastInsertRowid);
  const result = await run(
    "UPDATE channels SET track_id = ?, playlist_id = ?, position = 0, start_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ? RETURNING *",
    [newTrackId, playlistId, channelId]
  );
  const channelRow =
    plainRows(result)[0] ||
    (await get("SELECT * FROM channels WHERE id = ?", [channelId]));
  const trackRow = await get("SELECT * FROM tracks WHERE id = ?", [newTrackId]);
  return {
    trackId: newTrackId,
    track: mapTrack(trackRow),
    channel: mapChannel(channelRow),
  };
};

export const updateTrackMetadata = async (
  trackId,
  metadata,
  actorId = null
) => {
  const track = await get("SELECT playlist_id FROM tracks WHERE id = ?", [
    trackId,
  ]);
  if (!track) throw new Error("Track not found");
  const playlist = await get(
    "SELECT channel_id FROM playlists WHERE id = ?",
    [track.playlist_id]
  );
  if (!playlist) throw new Error("Playlist not found");
  await assertCanManage(
    playlist.channel_id,
    actorId,
    "Only channel creators and admins can manage the queue"
  );
  await run("UPDATE tracks SET metadata = ? WHERE id = ?", [
    JSON.stringify(metadata || {}),
    trackId,
  ]);
};

/* --------------------------------- MEMBERS -------------------------------- */

export const addMember = async ({ username, channelId, actorId }) => {
  const actor = await get(
    "SELECT role FROM members WHERE user_id = ? AND channel_id = ?",
    [actorId, channelId]
  );
  if (!actor || !["creator", "admin"].includes(actor.role)) {
    throw new Error("Not Authorized");
  }
  const user = await get("SELECT * FROM users WHERE username = ?", [username]);
  if (!user) {
    throw new Error("User Not Found");
  }
  const existing = await get(
    "SELECT id FROM members WHERE user_id = ? AND channel_id = ?",
    [user.id, channelId]
  );
  if (existing) {
    return "User is already a member";
  }
  await run(
    "INSERT INTO members (created_at, user_id, channel_id, role) VALUES (?, ?, ?, 'member')",
    [now(), user.id, channelId]
  );
  return "Member added successfully";
};

export const addMemberWithInvite = async ({ link, userId }) => {
  const invite = await get("SELECT * FROM channel_invites WHERE url = ?", [
    link,
  ]);
  if (!invite || !invite.channel_id) {
    throw new Error("Invalid invite link");
  }
  const existing = await get(
    "SELECT id FROM members WHERE user_id = ? AND channel_id = ?",
    [userId, invite.channel_id]
  );
  if (!existing) {
    await run(
      "INSERT INTO members (created_at, user_id, channel_id, role) VALUES (?, ?, ?, 'member')",
      [now(), userId, invite.channel_id]
    );
  }
  const channel = await getChannelFull(Number(invite.channel_id));
  return { channels: channel, channel_invites: [invite] };
};

export const changeMemberRole = async ({ userId, role, channelId, actorId }) => {
  if (!["admin", "member"].includes(role)) {
    throw new Error("Role must be admin or member");
  }
  const actor = await get(
    "SELECT role FROM members WHERE channel_id = ? AND user_id = ?",
    [channelId, actorId]
  );
  if (!actor || actor.role !== "creator") {
    throw new Error("Only the channel creator can change roles");
  }
  const target = await get(
    "SELECT role FROM members WHERE channel_id = ? AND user_id = ?",
    [channelId, userId]
  );
  if (!target) throw new Error("Member not found");
  if (target.role === "creator") {
    throw new Error("The channel creator role cannot be changed");
  }
  await run("UPDATE members SET role = ? WHERE user_id = ? AND channel_id = ?", [
    role,
    userId,
    channelId,
  ]);
};

export const removeMember = async ({ userId, channelId, actorId }) => {
  const target = await get(
    "SELECT role FROM members WHERE channel_id = ? AND user_id = ?",
    [channelId, userId]
  );
  if (!target) return;
  if (target.role === "creator") {
    throw new Error("The channel creator cannot be removed");
  }
  if (!actorId) {
    throw new Error("Not authorized");
  }
  if (actorId !== userId) {
    const actor = await get(
      "SELECT role FROM members WHERE channel_id = ? AND user_id = ?",
      [channelId, actorId]
    );
    if (!actor || !["creator", "admin"].includes(actor.role)) {
      throw new Error("Only channel admins can remove members");
    }
    if (actor.role === "admin" && target.role !== "member") {
      throw new Error("Admins can only remove members");
    }
  }
  await run("DELETE FROM members WHERE user_id = ? AND channel_id = ?", [
    userId,
    channelId,
  ]);
  await run("DELETE FROM presence WHERE user_id = ? AND channel_id = ?", [
    userId,
    channelId,
  ]);
};

export const fetchUsersMember = async (userId) => {
  await ensureLoopModeColumn();
  const rows = await all(
    `SELECT m.id, m.role, m.user_id, m.channel_id,
            c.created_at AS channel_created_at, c.name AS channel_name,
            c.is_playing, c.position, c.duration, c.start_at, c.track_id,
            c.playlist_id, c.loop_mode
     FROM members m JOIN channels c ON c.id = m.channel_id
     WHERE m.user_id = ?`,
    [userId]
  );
  return rows.map((row) => ({
    id: Number(row.id),
    role: row.role,
    user_id: row.user_id,
    channel_id: Number(row.channel_id),
    channels: {
      id: Number(row.channel_id),
      created_at: row.channel_created_at,
      name: row.channel_name,
      is_playing: Boolean(row.is_playing),
      position: row.position ?? 0,
      duration: row.duration,
      start_at: row.start_at,
      track_id: row.track_id ?? null,
      playlist_id: row.playlist_id ?? null,
      loop_mode: ["off", "one", "all"].includes(row.loop_mode)
        ? row.loop_mode
        : "off",
    },
  }));
};

export const fetchChannelsMember = async (channelId) => {
  const rows = await all(
    `SELECT m.id, m.channel_id, m.role, u.id AS user_id, u.name, u.avatar, u.username
     FROM members m JOIN users u ON u.id = m.user_id
     WHERE m.channel_id = ?
     ORDER BY m.created_at ASC`,
    [channelId]
  );
  return rows.map((row) => ({
    id: Number(row.id),
    channel_id: Number(row.channel_id),
    role: row.role,
    user_id: row.user_id,
    users: {
      id: row.user_id,
      name: row.name,
      avatar: row.avatar,
      username: row.username,
    },
  }));
};

/* ----------------------------- PRESENCE / LIVE ---------------------------- */

export const upsertPresence = async ({ userId, channelId, isListening }) => {
  await run(
    `INSERT INTO presence (user_id, channel_id, is_listening, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, channel_id) DO UPDATE SET is_listening = excluded.is_listening, updated_at = excluded.updated_at`,
    [userId, channelId, isListening ? 1 : 0, now()]
  );
};

export const removePresence = async ({ userId, channelId }) => {
  await run("DELETE FROM presence WHERE user_id = ? AND channel_id = ?", [
    userId,
    channelId,
  ]);
};

export const fetchPresence = async (channelId) => {
  const cutoff = new Date(Date.now() - 20000).toISOString();
  const rows = await all(
    "SELECT user_id, is_listening FROM presence WHERE channel_id = ? AND updated_at >= ?",
    [channelId, cutoff]
  );
  return rows.map((row) => ({
    user_id: row.user_id,
    isListening: toBool(row.is_listening),
  }));
};

/* -------------------------------- MESSAGES -------------------------------- */

const mapAttachment = (row) => ({
  id: Number(row.id),
  url: row.url,
  mime_type: row.mime_type,
  thumbnail_url: row.thumbnail_url,
});

const resolveMessageType = (rawType, content) => {
  // Older live databases have a CHECK constraint that only allows
  // track/text/image. General file messages are persisted as image rows with
  // content.files metadata; present them as files again when read.
  if (
    rawType === "image" &&
    content &&
    Array.isArray(content.files) &&
    content.files.length > 0
  ) {
    return "file";
  }
  return rawType;
};

const mapMessage = async (row) => {
  const isDeleted = toBool(row.is_deleted);
  const content = isDeleted ? {} : parseJson(row.content, {});
  const messageType = resolveMessageType(row.message_type, content);
  const userRow = row.user_id
    ? await get(
        "SELECT id, name, avatar, username FROM users WHERE id = ?",
        [row.user_id]
      )
    : null;
  const attachments = isDeleted
    ? []
    : (
        await all(
          "SELECT id, url, mime_type, thumbnail_url FROM attachments WHERE message_id = ? ORDER BY id ASC",
          [row.id]
        )
      ).map(mapAttachment);
  const reactions = isDeleted
    ? []
    : (await all(
        "SELECT emoji, user_id FROM message_reactions WHERE message_id = ? ORDER BY id ASC",
        [row.id]
      )).map((reaction) => ({
        emoji: reaction.emoji,
        user_id: reaction.user_id,
      }));

  let repliedMessage = null;
  if (row.reply_id) {
    const replyRow = await get("SELECT * FROM messages WHERE id = ?", [
      row.reply_id,
    ]);
    if (replyRow) {
      const replyDeleted = toBool(replyRow.is_deleted);
      const replyUser = replyRow.user_id
        ? await get("SELECT id, name FROM users WHERE id = ?", [
            replyRow.user_id,
          ])
        : null;
      const replyContent = replyDeleted ? {} : parseJson(replyRow.content, {});
      const replyAttachments = replyDeleted
        ? []
        : (
            await all(
              "SELECT id, url FROM attachments WHERE message_id = ? ORDER BY id ASC",
              [replyRow.id]
            )
          ).map(mapAttachment);
      repliedMessage = {
        id: Number(replyRow.id),
        content: replyContent,
        message_type: resolveMessageType(replyRow.message_type, replyContent),
        is_deleted: replyDeleted,
        attachments: replyAttachments,
        users: replyUser
          ? { id: replyUser.id, name: replyUser.name }
          : { id: null, name: "" },
      };
    }
  }

  return {
    id: Number(row.id),
    created_at: row.created_at,
    channel_id: Number(row.channel_id),
    user_id: row.user_id,
    client_id: row.client_id,
    reply_id: row.reply_id === null ? null : Number(row.reply_id),
    content,
    message_type: messageType,
    is_deleted: isDeleted,
    users: mapUser(userRow),
    attachments,
    reactions,
    replied_message: repliedMessage,
  };
};

export const fetchMessages = async ({
  channelId,
  offset = 0,
  limit = 11,
}) => {
  const countRow = await get(
    "SELECT COUNT(*) AS c FROM messages WHERE channel_id = ?",
    [channelId]
  );
  const rows = await all(
    "SELECT * FROM messages WHERE channel_id = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
    [channelId, limit, offset]
  );
  const messages = [];
  for (const row of rows) {
    messages.push(await mapMessage(row));
  }
  return { messages, count: Number(countRow?.c || 0) };
};

export const deleteMessage = async ({ messageId, userId }) => {
  const row = await get("SELECT id, user_id FROM messages WHERE id = ?", [
    messageId,
  ]);
  if (!row) throw new Error("Message not found");
  if (row.user_id !== userId) throw new Error("Not allowed");
  await run(
    "UPDATE messages SET is_deleted = 1, content = '{}' WHERE id = ?",
    [messageId]
  );
  await run("DELETE FROM attachments WHERE message_id = ?", [messageId]);
  await run("DELETE FROM message_reactions WHERE message_id = ?", [messageId]);
  return fetchMessageById(messageId);
};

export const toggleReaction = async ({ messageId, userId, emoji }) => {
  const message = await get(
    "SELECT id, is_deleted FROM messages WHERE id = ?",
    [messageId]
  );
  if (!message) throw new Error("Message not found");
  if (toBool(message.is_deleted)) throw new Error("Message was deleted");

  const existing = await get(
    "SELECT id, emoji FROM message_reactions WHERE message_id = ? AND user_id = ?",
    [messageId, userId]
  );
  if (existing && existing.emoji === emoji) {
    await run("DELETE FROM message_reactions WHERE id = ?", [existing.id]);
  } else if (existing) {
    await run("UPDATE message_reactions SET emoji = ? WHERE id = ?", [
      emoji,
      existing.id,
    ]);
  } else {
    await run(
      "INSERT INTO message_reactions (created_at, message_id, user_id, emoji) VALUES (?, ?, ?, ?)",
      [now(), messageId, userId, emoji]
    );
  }
  const rows = await all(
    "SELECT emoji, user_id FROM message_reactions WHERE message_id = ? ORDER BY id ASC",
    [messageId]
  );
  return rows.map((reaction) => ({
    emoji: reaction.emoji,
    user_id: reaction.user_id,
  }));
};

export const fetchChannelReactions = async (channelId) => {
  const rows = await all(
    `SELECT r.message_id, r.emoji, r.user_id
     FROM message_reactions r
     JOIN messages m ON m.id = r.message_id
     WHERE m.channel_id = ? AND m.is_deleted = 0
     ORDER BY r.id ASC`,
    [channelId]
  );
  const map = {};
  rows.forEach((row) => {
    const id = Number(row.message_id);
    if (!map[id]) map[id] = [];
    map[id].push({ emoji: row.emoji, user_id: row.user_id });
  });
  return map;
};

export const fetchDeletedMessageIds = async (channelId) => {
  const rows = await all(
    "SELECT id FROM messages WHERE channel_id = ? AND is_deleted = 1",
    [channelId]
  );
  return rows.map((row) => Number(row.id));
};

export const fetchMessageById = async (messageId) => {
  const row = await get("SELECT * FROM messages WHERE id = ?", [messageId]);
  return row ? mapMessage(row) : null;
};

export const fetchRecentMessages = async (channelId, limit = 30, excludeIds = []) => {
  const excluded = Array.from(
    new Set((excludeIds || []).map((id) => Number(id)).filter(Number.isFinite))
  );
  const exclusion = excluded.length
    ? ` AND id NOT IN (${excluded.map(() => "?").join(", ")})`
    : "";
  const rows = await all(
    `SELECT id FROM messages
     WHERE channel_id = ?${exclusion}
     ORDER BY id DESC LIMIT ?`,
    [channelId, ...excluded, limit]
  );
  const messages = [];
  for (const row of rows.reverse()) {
    const full = await fetchMessageById(Number(row.id));
    if (full) messages.push(full);
  }
  return messages;
};

export const insertMessage = async ({
  userId,
  channelId,
  clientId,
  content,
  messageType,
  replyId,
}) => {
  const result = await run(
    "INSERT INTO messages (created_at, channel_id, user_id, content, client_id, reply_id, message_type) VALUES (strftime('%Y-%m-%dT%H:%M:%fZ','now'), ?, ?, ?, ?, ?, ?)",
    [
      channelId,
      userId,
      JSON.stringify(content || {}),
      clientId,
      replyId || null,
      messageType || "text",
    ]
  );
  return Number(result.lastInsertRowid);
};

export const insertAttachment = async ({
  messageId,
  url,
  mimeType,
  thumbnailUrl = null,
}) => {
  await run(
    "INSERT INTO attachments (created_at, message_id, url, mime_type, thumbnail_url) VALUES (?, ?, ?, ?, ?)",
    [now(), messageId, url, mimeType || null, thumbnailUrl]
  );
};

export const insertMessageWithAttachments = async ({
  userId,
  channelId,
  clientId,
  content,
  messageType,
  replyId,
  attachments = [],
}) => {
  // The live Turso table was created with CHECK (message_type IN
  // ('track','text','image')). Attachments are stored as "image" rows; the
  // client marks general files with content.files and renders them as files.
  const storedType =
    messageType === "file" ? "image" : messageType || "text";
  const messageResult = await run(
    `INSERT INTO messages (created_at, channel_id, user_id, content, client_id, reply_id, message_type)
     VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *`,
    [
      now(),
      channelId,
      userId,
      JSON.stringify(content || {}),
      clientId,
      replyId || null,
      storedType,
    ]
  );
  const messageRow = plainRows(messageResult)[0];
  const messageId = Number(messageRow?.id ?? messageResult.lastInsertRowid);
  let attachmentRows = [];
  if (attachments.length) {
    const placeholders = attachments.map(() => "(?, ?, ?, ?, ?)").join(", ");
    const args = [];
    attachments.forEach((attachment) => {
      args.push(
        now(),
        messageId,
        attachment.url,
        attachment.mimeType || attachment.mime_type || null,
        attachment.thumbnailUrl || attachment.thumbnail_url || null
      );
    });
    const attachmentResult = await run(
      `INSERT INTO attachments (created_at, message_id, url, mime_type, thumbnail_url)
       VALUES ${placeholders} RETURNING id, url, mime_type, thumbnail_url`,
      args
    );
    attachmentRows = plainRows(attachmentResult).map(mapAttachment);
  }
  return {
    id: messageId,
    created_at: messageRow?.created_at || now(),
    attachments: attachmentRows,
  };
};

/* --------------------------------- TRACKS --------------------------------- */

export const fetchTracks = async ({ playlistId, minPosition = 0 }) => {
  const rows = await all(
    "SELECT * FROM tracks WHERE playlist_id = ? AND position >= ? ORDER BY position ASC",
    [playlistId, minPosition]
  );
  return rows.map(mapTrack);
};

export const fetchTrackById = async (trackId) => {
  const row = await get("SELECT * FROM tracks WHERE id = ?", [trackId]);
  return mapTrack(row);
};

export const queueTrack = async ({
  trackId,
  metadata,
  playlistId,
  userId,
}) => {
  const playlist = await get(
    "SELECT channel_id FROM playlists WHERE id = ?",
    [playlistId]
  );
  if (!playlist) throw new Error("Playlist not found");
  await assertCanManage(
    playlist.channel_id,
    userId,
    "Only channel creators and admins can manage the queue"
  );
  const maxRow = await get(
    "SELECT COALESCE(MAX(position), 0) AS m FROM tracks WHERE playlist_id = ?",
    [playlistId]
  );
  const position = Number(maxRow?.m || 0) + 1;
  const result = await run(
    "INSERT INTO tracks (created_at, track_id, metadata, playlist_id, user_id, position, is_played) VALUES (?, ?, ?, ?, ?, ?, 0)",
    [
      now(),
      trackId,
      JSON.stringify(metadata || {}),
      playlistId,
      userId,
      position,
    ]
  );
  const row = await get("SELECT * FROM tracks WHERE id = ?", [
    Number(result.lastInsertRowid),
  ]);
  return mapTrack(row);
};

export const deleteTrackFromQueue = async ({
  trackId,
  playlistId,
  actorId = null,
}) => {
  const playlist = await get(
    "SELECT channel_id FROM playlists WHERE id = ?",
    [playlistId]
  );
  if (!playlist) throw new Error("Playlist not found");
  await assertCanManage(
    playlist.channel_id,
    actorId,
    "Only channel creators and admins can manage the queue"
  );
  const track = await get("SELECT position FROM tracks WHERE id = ?", [trackId]);
  if (!track) return;
  await run("DELETE FROM tracks WHERE id = ?", [trackId]);
  await run(
    "UPDATE tracks SET position = position - 1 WHERE playlist_id = ? AND position > ?",
    [playlistId, track.position]
  );
};

export const moveTrack = async ({
  trackId,
  newPosition,
  actorId = null,
}) => {
  const track = await get(
    "SELECT position, playlist_id FROM tracks WHERE id = ?",
    [trackId]
  );
  if (!track) return;
  const currentPosition = Number(track.position);
  const targetPosition = Number(newPosition);
  const playlistId = Number(track.playlist_id);
  const playlist = await get(
    "SELECT channel_id FROM playlists WHERE id = ?",
    [playlistId]
  );
  if (!playlist) throw new Error("Playlist not found");
  await assertCanManage(
    playlist.channel_id,
    actorId,
    "Only channel creators and admins can manage the queue"
  );
  if (currentPosition === targetPosition) return;

  if (currentPosition > targetPosition) {
    await run(
      "UPDATE tracks SET position = position + 1 WHERE playlist_id = ? AND position >= ? AND position < ?",
      [playlistId, targetPosition, currentPosition]
    );
  } else {
    await run(
      "UPDATE tracks SET position = position - 1 WHERE playlist_id = ? AND position <= ? AND position > ?",
      [playlistId, targetPosition, currentPosition]
    );
  }
  await run("UPDATE tracks SET position = ? WHERE id = ?", [
    targetPosition,
    trackId,
  ]);
};

export const playNextTrack = async ({
  channelId,
  userId,
  endedTrackId = null,
}) => {
  await ensureLoopModeColumn();
  const channelRow = await get("SELECT * FROM channels WHERE id = ?", [
    channelId,
  ]);
  if (!channelRow || !channelRow.track_id) return null;
  const currentChannel = mapChannel(channelRow);

  if (
    endedTrackId !== null &&
    Number(channelRow.track_id) !== Number(endedTrackId)
  ) {
    return { channel: currentChannel, track: null, changed: false };
  }

  await assertCanManage(
    channelId,
    userId,
    "Only channel creators and admins can control playback"
  );

  const currentTrack = await get("SELECT * FROM tracks WHERE id = ?", [
    channelRow.track_id,
  ]);
  if (!currentTrack) return null;

  const loopMode = currentChannel.loop_mode || "off";
  if (loopMode === "one") {
    const result = await run(
      "UPDATE channels SET position = 0, is_playing = 1, start_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ? AND track_id = ? RETURNING *",
      [channelId, currentTrack.id]
    );
    const row =
      plainRows(result)[0] ||
      (await get("SELECT * FROM channels WHERE id = ?", [channelId]));
    return {
      channel: mapChannel(row),
      track: mapTrack(currentTrack),
      changed: Boolean(plainRows(result)[0]),
    };
  }

  await run("UPDATE tracks SET is_played = 1 WHERE id = ?", [currentTrack.id]);

  let nextTrack = await get(
    "SELECT * FROM tracks WHERE playlist_id = ? AND position = ? LIMIT 1",
    [currentTrack.playlist_id, Number(currentTrack.position) + 1]
  );
  if (!nextTrack && loopMode === "all") {
    nextTrack = await get(
      "SELECT * FROM tracks WHERE playlist_id = ? ORDER BY position ASC, id ASC LIMIT 1",
      [currentTrack.playlist_id]
    );
  }
  if (!nextTrack) {
    const result = await run(
      "UPDATE channels SET position = 0, is_playing = 0, start_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ? AND track_id = ? RETURNING *",
      [channelId, currentTrack.id]
    );
    const row =
      plainRows(result)[0] ||
      (await get("SELECT * FROM channels WHERE id = ?", [channelId]));
    return {
      channel: mapChannel(row),
      track: null,
      changed: Boolean(plainRows(result)[0]),
    };
  }

  const result = await run(
    "UPDATE channels SET track_id = ?, position = 0, is_playing = 1, start_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ? AND track_id = ? RETURNING *",
    [nextTrack.id, channelId, currentTrack.id]
  );
  const updatedRow = plainRows(result)[0];
  if (!updatedRow) {
    const latest = await get("SELECT * FROM channels WHERE id = ?", [
      channelId,
    ]);
    return { channel: mapChannel(latest), track: null, changed: false };
  }
  return {
    channel: mapChannel(updatedRow),
    track: mapTrack(nextTrack),
    changed: true,
  };
};

export const playQueuedTrack = async ({
  channelId,
  trackId,
  actorId = null,
}) => {
  await assertCanManage(
    channelId,
    actorId,
    "Only channel creators and admins can control playback"
  );
  const result = await run(
    "UPDATE channels SET track_id = ?, position = 0, is_playing = 1, start_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ? RETURNING *",
    [trackId, channelId]
  );
  await run("UPDATE tracks SET is_played = 1 WHERE id = ?", [trackId]);
  const row =
    plainRows(result)[0] ||
    (await get("SELECT * FROM channels WHERE id = ?", [channelId]));
  return mapChannel(row);
};

export const subscribeChannelState = async (channelId) => {
  await ensureLoopModeColumn();
  const row = await get("SELECT * FROM channels WHERE id = ?", [channelId]);
  return mapChannel(row);
};

/* ------------------------------ SONG FEEDBACK ----------------------------- */

export const fetchSongFeedback = async ({
  channelId,
  songKey,
  userId = null,
}: any) => {
  await ensureSongFeedbackTable();
  const key = String(songKey || "").trim();
  if (!channelId || !key) {
    return {
      channelId: channelId ? Number(channelId) : null,
      songKey: key,
      averageRating: 0,
      ratingCount: 0,
      reactions: [],
      members: [],
      myRating: null,
      myReaction: null,
    };
  }

  const rows = await all(
    `SELECT sf.user_id, sf.rating, sf.reaction, u.name, u.avatar
     FROM song_feedback sf
     LEFT JOIN users u ON u.id = sf.user_id
     WHERE sf.channel_id = ? AND sf.song_key = ?
     ORDER BY sf.updated_at DESC`,
    [Number(channelId), key]
  );

  let ratingSum = 0;
  let ratingCount = 0;
  let myRating = null;
  let myReaction = null;
  const reactionCounts: Record<string, number> = {};
  const detailedMembers = [];

  rows.forEach((row) => {
    const rating =
      row.rating === null || row.rating === undefined
        ? null
        : Number(row.rating);
    const hasRating = rating !== null && rating >= 1 && rating <= 5;
    if (hasRating) {
      ratingSum += rating;
      ratingCount += 1;
      if (userId && row.user_id === userId) myRating = rating;
    }
    if (row.reaction) {
      reactionCounts[row.reaction] = (reactionCounts[row.reaction] || 0) + 1;
      if (userId && row.user_id === userId) myReaction = row.reaction;
    }
    if (hasRating || row.reaction) {
      detailedMembers.push({
        user_id: row.user_id,
        name: row.name || "Member",
        avatar: row.avatar || "",
        rating: hasRating ? rating : null,
        reaction: row.reaction || null,
      });
    }
  });

  return {
    channelId: Number(channelId),
    songKey: key,
    averageRating: ratingCount
      ? Number((ratingSum / ratingCount).toFixed(1))
      : 0,
    ratingCount,
    reactions: Object.entries(reactionCounts)
      .map(([emoji, count]) => ({ emoji, count }))
      .sort((a, b) => b.count - a.count || a.emoji.localeCompare(b.emoji)),
    members: detailedMembers,
    myRating,
    myReaction,
  };
};

const cleanupEmptySongFeedback = async (channelId, songKey, userId) => {
  await run(
    `DELETE FROM song_feedback
     WHERE channel_id = ? AND song_key = ? AND user_id = ?
       AND rating IS NULL AND reaction IS NULL`,
    [Number(channelId), songKey, userId]
  );
};

export const setSongRating = async ({
  channelId,
  songKey,
  userId,
  rating,
}: any) => {
  await ensureSongFeedbackTable();
  const key = String(songKey || "").trim();
  if (!channelId || !key) throw new Error("No song selected");
  await assertChannelMember(channelId, userId);

  const nextRating =
    rating === null || rating === undefined || rating === "" || Number(rating) === 0
      ? null
      : Number(rating);
  if (
    nextRating !== null &&
    (!Number.isInteger(nextRating) || nextRating < 1 || nextRating > 5)
  ) {
    throw new Error("Rating must be between 1 and 5 stars");
  }

  if (nextRating === null) {
    await run(
      `UPDATE song_feedback
       SET rating = NULL, updated_at = ?
       WHERE channel_id = ? AND song_key = ? AND user_id = ?`,
      [now(), Number(channelId), key, userId]
    );
  } else {
    await run(
      `INSERT INTO song_feedback
         (created_at, updated_at, channel_id, song_key, user_id, rating, reaction)
       VALUES (?, ?, ?, ?, ?, ?, NULL)
       ON CONFLICT(channel_id, song_key, user_id)
       DO UPDATE SET rating = excluded.rating, updated_at = excluded.updated_at`,
      [now(), now(), Number(channelId), key, userId, nextRating]
    );
  }
  await cleanupEmptySongFeedback(channelId, key, userId);
  return fetchSongFeedback({ channelId, songKey: key, userId });
};

export const setSongReaction = async ({
  channelId,
  songKey,
  userId,
  emoji,
}: any) => {
  await ensureSongFeedbackTable();
  const key = String(songKey || "").trim();
  if (!channelId || !key) throw new Error("No song selected");
  await assertChannelMember(channelId, userId);

  const nextReaction =
    emoji === null || emoji === undefined
      ? null
      : String(emoji).trim().slice(0, 16) || null;

  if (nextReaction === null) {
    await run(
      `UPDATE song_feedback
       SET reaction = NULL, updated_at = ?
       WHERE channel_id = ? AND song_key = ? AND user_id = ?`,
      [now(), Number(channelId), key, userId]
    );
  } else {
    await run(
      `INSERT INTO song_feedback
         (created_at, updated_at, channel_id, song_key, user_id, rating, reaction)
       VALUES (?, ?, ?, ?, ?, NULL, ?)
       ON CONFLICT(channel_id, song_key, user_id)
       DO UPDATE SET reaction = excluded.reaction, updated_at = excluded.updated_at`,
      [now(), now(), Number(channelId), key, userId, nextReaction]
    );
  }
  await cleanupEmptySongFeedback(channelId, key, userId);
  return fetchSongFeedback({ channelId, songKey: key, userId });
};
