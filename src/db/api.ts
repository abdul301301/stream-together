const callDatabase = async (action: string, args: any[] = []) => {
  const response = await fetch("/api/db", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, args }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error || "Database request failed");
  }
  return payload?.data ?? null;
};

/* ------------------------------ USERS / AUTH ------------------------------ */

export const createUser = (payload: any) => callDatabase("createUser", [payload]);
export const fetchUser = (userId: any) => callDatabase("fetchUser", [userId]);

/* -------------------------------- CHANNELS -------------------------------- */

export const getChannelFull = (channelId: any) =>
  callDatabase("getChannelFull", [channelId]);
export const createChannel = (payload: any) =>
  callDatabase("createChannel", [payload]);
export const updateChannelName = (channelId: any, name: any, actorId: any = null) =>
  callDatabase("updateChannelName", [channelId, name, actorId]);
export const updateChannelPlayback = (
  channelId: any,
  fields: any,
  actorId: any = null
) => callDatabase("updateChannelPlayback", [channelId, fields, actorId]);
export const deleteChannel = (channelId: any, userId: any = null) =>
  callDatabase("deleteChannel", [channelId, userId]);
export const playTrack = (payload: any) => callDatabase("playTrack", [payload]);
export const updateTrackMetadata = (
  trackId: any,
  metadata: any,
  actorId: any = null
) => callDatabase("updateTrackMetadata", [trackId, metadata, actorId]);

/* --------------------------------- MEMBERS -------------------------------- */

export const addMember = (payload: any) => callDatabase("addMember", [payload]);
export const addMemberWithInvite = (payload: any) =>
  callDatabase("addMemberWithInvite", [payload]);
export const changeMemberRole = (payload: any) =>
  callDatabase("changeMemberRole", [payload]);
export const removeMember = (payload: any) =>
  callDatabase("removeMember", [payload]);
export const fetchUsersMember = (userId: any) =>
  callDatabase("fetchUsersMember", [userId]);
export const fetchChannelsMember = (channelId: any) =>
  callDatabase("fetchChannelsMember", [channelId]);

/* ----------------------------- PRESENCE / LIVE ---------------------------- */

export const upsertPresence = (payload: any) =>
  callDatabase("upsertPresence", [payload]);
export const removePresence = (payload: any) =>
  callDatabase("removePresence", [payload]);
export const fetchPresence = (channelId: any) =>
  callDatabase("fetchPresence", [channelId]);

/* -------------------------------- MESSAGES -------------------------------- */

export const fetchMessages = (payload: any) =>
  callDatabase("fetchMessages", [payload]);
export const deleteMessage = (payload: any) =>
  callDatabase("deleteMessage", [payload]);
export const toggleReaction = (payload: any) =>
  callDatabase("toggleReaction", [payload]);
export const fetchChannelReactions = (channelId: any) =>
  callDatabase("fetchChannelReactions", [channelId]);
export const fetchDeletedMessageIds = (channelId: any) =>
  callDatabase("fetchDeletedMessageIds", [channelId]);
export const fetchMessageById = (messageId: any) =>
  callDatabase("fetchMessageById", [messageId]);
export const fetchRecentMessages = (
  channelId: any,
  limit: any = 30,
  excludeIds: any = []
) => callDatabase("fetchRecentMessages", [channelId, limit, excludeIds]);
export const insertMessage = (payload: any) =>
  callDatabase("insertMessage", [payload]);
export const insertAttachment = (payload: any) =>
  callDatabase("insertAttachment", [payload]);
export const insertMessageWithAttachments = (payload: any) =>
  callDatabase("insertMessageWithAttachments", [payload]);

/* --------------------------------- TRACKS --------------------------------- */

export const fetchTracks = (payload: any) =>
  callDatabase("fetchTracks", [payload]);
export const fetchTrackById = (trackId: any) =>
  callDatabase("fetchTrackById", [trackId]);
export const queueTrack = (payload: any) =>
  callDatabase("queueTrack", [payload]);
export const deleteTrackFromQueue = (payload: any) =>
  callDatabase("deleteTrackFromQueue", [payload]);
export const moveTrack = (payload: any) => callDatabase("moveTrack", [payload]);
export const playNextTrack = (payload: any) =>
  callDatabase("playNextTrack", [payload]);
export const playQueuedTrack = (payload: any) =>
  callDatabase("playQueuedTrack", [payload]);
export const subscribeChannelState = (channelId: any) =>
  callDatabase("subscribeChannelState", [channelId]);

/* ------------------------------ SONG FEEDBACK ----------------------------- */

export const fetchSongFeedback = (payload: any) =>
  callDatabase("fetchSongFeedback", [payload]);
export const setSongRating = (payload: any) =>
  callDatabase("setSongRating", [payload]);
export const setSongReaction = (payload: any) =>
  callDatabase("setSongReaction", [payload]);
