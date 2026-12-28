import { createClient, SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isRealtimeConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const ROOM_EVENTS = [
  "message:new",
  "message:update",
  "message:reaction",
  "message:delete",
  "channel:update",
  "channel:deleted",
  "tracks:update",
  "members:update",
  "video:reaction",
  "song:feedback",
];

type RoomListener = (event: string, payload: any) => void;
type PresenceListener = (presence: any[]) => void;

interface RoomConnection {
  channelId: any;
  userId: any;
  channel: any;
  listeners: Set<RoomListener>;
  presenceListeners: Set<PresenceListener>;
  lastPresence: any[];
  status: string;
  presenceMeta: any;
  pendingEvents: Array<{ event: string; payload: any }>;
}

let client: SupabaseClient | null = null;
const connections = new Map<string, RoomConnection>();

const getClient = () => {
  if (!isRealtimeConfigured) return null;
  if (!client) {
    client = createClient(SUPABASE_URL as string, SUPABASE_ANON_KEY as string, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 20,
        },
      },
    });
  }
  return client;
};

const roomKey = (channelId: any, userId: any) => `${channelId}:${userId || "anon"}`;

const normalizePresence = (state: any) => {
  const byUser = new Map<string, any>();
  Object.entries<any>(state || {}).forEach(([key, metas]) => {
    const list = Array.isArray(metas) ? metas : [metas];
    list.forEach((meta: any) => {
      if (!meta) return;
      const userId = meta.user_id || meta.userId || key;
      byUser.set(String(userId), {
        ...meta,
        user_id: userId,
        isListening: Boolean(meta.isListening ?? meta.is_listening),
      });
    });
  });
  return Array.from(byUser.values());
};

const createConnection = (
  channelId: any,
  userId: any,
  presenceMeta: any = {}
): RoomConnection | null => {
  const supabase = getClient();
  if (!supabase) return null;

  const key = roomKey(channelId, userId);
  const channel = supabase.channel(`room:${channelId}`, {
    config: {
      broadcast: { self: false, ack: false },
      presence: { key: String(userId || "anon") },
    },
  });

  const connection: RoomConnection = {
    channelId,
    userId,
    channel,
    listeners: new Set(),
    presenceListeners: new Set(),
    lastPresence: [],
    status: "joining",
    presenceMeta: {
      user_id: userId,
      isListening: false,
      ...presenceMeta,
    },
    pendingEvents: [],
  };

  const emit = (event: string, payload: any) => {
    connection.listeners.forEach((listener) => {
      try {
        listener(event, payload);
      } catch (error) {
        // A single failing listener should not break other subscribers.
      }
    });
  };

  const syncPresence = () => {
    const presence = normalizePresence(channel.presenceState());
    connection.lastPresence = presence;
    connection.presenceListeners.forEach((listener) => {
      try {
        listener(presence);
      } catch (error) {
        // Ignore listener errors.
      }
    });
  };

  ROOM_EVENTS.forEach((event) => {
    channel.on("broadcast", { event }, (message: any) => {
      emit(event, message?.payload ?? {});
    });
  });

  channel.on("presence", { event: "sync" }, syncPresence);
  channel.on("presence", { event: "join" }, syncPresence);
  channel.on("presence", { event: "leave" }, syncPresence);

  channel.subscribe((status: string) => {
    connection.status = status;
    if (status === "SUBSCRIBED") {
      if (connection.presenceMeta) {
        channel.track(connection.presenceMeta).catch(() => {});
      }
      const queued = connection.pendingEvents.splice(0);
      queued.forEach((item) => {
        channel
          .send({ type: "broadcast", event: item.event, payload: item.payload })
          .catch(() => {});
      });
      emit("__connected", { channelId });
    }
  });

  connections.set(key, connection);
  return connection;
};

const getOrCreateConnection = (
  channelId: any,
  userId: any,
  presenceMeta: any = {}
) => {
  if (!isRealtimeConfigured || !channelId) return null;
  const key = roomKey(channelId, userId);
  return (
    connections.get(key) || createConnection(channelId, userId, presenceMeta)
  );
};

export const subscribeRoom = (
  channelId: any,
  userId: any,
  listener?: RoomListener,
  presenceListener?: PresenceListener
) => {
  const connection = getOrCreateConnection(channelId, userId);
  if (!connection) return () => {};

  if (listener) connection.listeners.add(listener);
  if (presenceListener) {
    connection.presenceListeners.add(presenceListener);
    if (connection.lastPresence.length) {
      presenceListener(connection.lastPresence);
    }
  }

  if (connection.status === "SUBSCRIBED" && listener) {
    // Let the new subscriber load fresh data without waiting for the next event.
    listener("__connected", { channelId });
  }

  return () => {
    if (listener) connection.listeners.delete(listener);
    if (presenceListener) connection.presenceListeners.delete(presenceListener);
    if (!connection.listeners.size && !connection.presenceListeners.size) {
      const supabase = getClient();
      try {
        supabase?.removeChannel(connection.channel);
      } catch (error) {
        // Ignore cleanup errors while navigating.
      }
      connections.delete(roomKey(channelId, userId));
    }
  };
};

export const sendRoomEvent = (
  channelId: any,
  userId: any,
  event: string,
  payload: any = {}
) => {
  if (!isRealtimeConfigured || !channelId) return Promise.resolve("skipped");
  const connection = getOrCreateConnection(channelId, userId);
  if (!connection) return Promise.resolve("skipped");
  if (connection.status !== "SUBSCRIBED") {
    connection.pendingEvents.push({ event, payload });
    return Promise.resolve("queued");
  }
  try {
    return connection.channel
      .send({ type: "broadcast", event, payload })
      .catch(() => "error");
  } catch (error) {
    return Promise.resolve("error");
  }
};

export const setRoomPresence = (
  channelId: any,
  userId: any,
  meta: any = {}
) => {
  if (!isRealtimeConfigured || !channelId || !userId) return;
  const connection = getOrCreateConnection(channelId, userId, meta);
  if (!connection) return;
  connection.presenceMeta = {
    ...connection.presenceMeta,
    ...meta,
    user_id: userId,
  };
  if (connection.status === "SUBSCRIBED") {
    connection.channel.track(connection.presenceMeta).catch(() => {});
  }
};

export const getRoomPresence = (channelId: any, userId: any) => {
  const connection = connections.get(roomKey(channelId, userId));
  return connection?.lastPresence || [];
};
