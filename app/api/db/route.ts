import {
  createUser,
  fetchUser,
  getChannelFull,
  createChannel,
  updateChannelName,
  updateChannelPlayback,
  deleteChannel,
  playTrack,
  updateTrackMetadata,
  addMember,
  addMemberWithInvite,
  changeMemberRole,
  removeMember,
  fetchUsersMember,
  fetchChannelsMember,
  upsertPresence,
  removePresence,
  fetchPresence,
  fetchMessages,
  deleteMessage,
  toggleReaction,
  fetchChannelReactions,
  fetchDeletedMessageIds,
  fetchMessageById,
  fetchRecentMessages,
  insertMessage,
  insertAttachment,
  insertMessageWithAttachments,
  fetchTracks,
  fetchTrackById,
  queueTrack,
  deleteTrackFromQueue,
  moveTrack,
  playNextTrack,
  playQueuedTrack,
  subscribeChannelState,
  fetchSongFeedback,
  setSongRating,
  setSongReaction,
} from "../../../src/db/serverApi";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ACTIONS: Record<string, (...args: any[]) => any> = {
  createUser,
  fetchUser,
  getChannelFull,
  createChannel,
  updateChannelName,
  updateChannelPlayback,
  deleteChannel,
  playTrack,
  updateTrackMetadata,
  addMember,
  addMemberWithInvite,
  changeMemberRole,
  removeMember,
  fetchUsersMember,
  fetchChannelsMember,
  upsertPresence,
  removePresence,
  fetchPresence,
  fetchMessages,
  deleteMessage,
  toggleReaction,
  fetchChannelReactions,
  fetchDeletedMessageIds,
  fetchMessageById,
  fetchRecentMessages,
  insertMessage,
  insertAttachment,
  insertMessageWithAttachments,
  fetchTracks,
  fetchTrackById,
  queueTrack,
  deleteTrackFromQueue,
  moveTrack,
  playNextTrack,
  playQueuedTrack,
  subscribeChannelState,
  fetchSongFeedback,
  setSongRating,
  setSongReaction,
};

const sanitizeErrorMessage = (error: any) => {
  let message = String(error?.message || "Database request failed");
  const secrets = [
    process.env.TURSO_AUTH_TOKEN,
    process.env.TURSO_DATABASE_URL,
  ].filter(Boolean) as string[];
  secrets.forEach((secret) => {
    if (secret) message = message.split(secret).join("[redacted]");
  });
  return message;
};

export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const action = typeof body?.action === "string" ? body.action : "";
  const handler = ACTIONS[action];
  if (!handler) {
    return Response.json({ error: "Unknown database action" }, { status: 404 });
  }

  const args = Array.isArray(body?.args) ? body.args : [];
  try {
    const data = await handler(...args);
    return Response.json({ data: data ?? null });
  } catch (error) {
    return Response.json(
      { error: sanitizeErrorMessage(error) },
      { status: 400 }
    );
  }
}
