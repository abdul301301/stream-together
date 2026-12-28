import { createContext, useContext, useReducer, useRef, useState } from "react";
import messageReducer from "./messageReducer";
import useUser from "context/UserContext";
import useAuth from "context/AuthContext";
import useChannel from "context/ChannelContext";
import { v4 as uuidv4 } from "uuid";
import useEventCallback from "hooks/useEventCallback";
import { fileToDataUrl } from "helpers";
import {
  isRealtimeConfigured,
  sendRoomEvent,
  subscribeRoom,
} from "helpers/realtime";
import {
  fetchMessages as dbFetchMessages,
  fetchMessageById,
  fetchRecentMessages,
  fetchDeletedMessageIds,
  fetchChannelReactions,
  insertMessageWithAttachments,
  deleteMessage as dbDeleteMessage,
  toggleReaction as dbToggleReaction,
} from "db/api";

const initVal = {};
const MessageContext = createContext<any>(initVal);

export const MessageProvider = ({ children }: any) => {
  const [state, dispatch] = useReducer(messageReducer, initVal);
  const [reply, setReply] = useState<any>(null);
  const [attachments, setAttachments] = useState([]);
  const [track, setTrack] = useState<any>(null);
  const [hasNext, setHasNext] = useState(false);
  const [hasUnreadMessages, setHasUnreadMessages] = useState(false);
  const conversionContainerElement = useRef<any>(null);
  const messageInputRef = useRef<any>(null);
  const { users } = useUser();
  const { userId } = useAuth();
  const { selectedChannel } = useChannel();

  // ACTIONS
  const fetchMessages = async (channelId, next = false) => {
    const RANGE = 10;
    const messagesCurrentCount = Object.keys(state[channelId] || {}).length;
    const offset = next ? messagesCurrentCount : 0;
    try {
      const { messages, count } = await dbFetchMessages({
        channelId,
        offset,
        limit: RANGE + 1,
      });
      dispatch({
        type: "FETCH_MESSAGES",
        payload: { messages, channelId },
      });
      setHasNext(offset + messages.length < count);
    } catch (error) {
      // ignore transient fetch errors
    }
  };

  const pollMessagesChannel = useEventCallback(
    async (channelId, isCancelled) => {
      try {
        const existing = state[channelId] || {};
        const existingIds = new Set(
          Object.values<any>(existing)
            .map((message) => message.id)
            .filter(Boolean)
        );
        const recent = await fetchRecentMessages(
          channelId,
          30,
          Array.from(existingIds)
        );
        if (isCancelled()) return;
        recent.forEach((message) => {
          dispatch({ type: "INSERT_MESSAGE", payload: message });
          if (message.user_id !== userId) {
            setHasUnreadMessages(true);
          }
        });

        const deletedIds = await fetchDeletedMessageIds(channelId);
        if (isCancelled()) return;
        for (const deletedId of deletedIds) {
          const current = existing[deletedId];
          if (current && !current.is_deleted) {
            const full = await fetchMessageById(deletedId);
            if (full) dispatch({ type: "UPDATE_MESSAGE", payload: full });
          }
        }

        const reactions = await fetchChannelReactions(channelId);
        if (isCancelled()) return;
        dispatch({
          type: "SET_CHANNEL_REACTIONS",
          payload: { channelId, reactions },
        });
      } catch (error) {
        // ignore transient polling errors
      }
    },
    [state, userId]
  );

  const subscribeMessagesChannel = (channelId) => {
    let cancelled = false;
    let connectPollId: any = null;
    const tick = () => {
      if (!cancelled) pollMessagesChannel(channelId, () => cancelled);
    };
    const intervalId = setInterval(
      tick,
      isRealtimeConfigured ? 15000 : 1500
    );

    const loadMessageFallback = async (messageId) => {
      if (!messageId) return;
      try {
        const full = await fetchMessageById(messageId);
        if (
          cancelled ||
          !full ||
          Number(full.channel_id) !== Number(channelId)
        ) {
          return;
        }
        dispatch({ type: "INSERT_MESSAGE", payload: full });
      } catch (error) {
        // The slow fallback poll will reconcile missed updates.
      }
    };

    const unsubscribeRealtime =
      isRealtimeConfigured && userId
        ? subscribeRoom(channelId, userId, async (event, payload) => {
            if (cancelled) return;
            if (event === "__connected") {
              clearTimeout(connectPollId);
              connectPollId = setTimeout(tick, 5000);
              return;
            }
            if (event === "message:new") {
              const message = payload?.message;
              if (
                message &&
                Number(message.channel_id) === Number(channelId)
              ) {
                dispatch({ type: "INSERT_MESSAGE", payload: message });
                if (message.user_id !== userId) {
                  setHasUnreadMessages(true);
                }
                return;
              }
              await loadMessageFallback(payload?.messageId);
              return;
            }
            if (event === "message:update") {
              if (payload?.message) {
                dispatch({ type: "INSERT_MESSAGE", payload: payload.message });
                return;
              }
              if (payload?.messageId && payload?.reactions) {
                dispatch({
                  type: "UPDATE_MESSAGE_REACTIONS",
                  payload: {
                    channelId,
                    messageId: payload.messageId,
                    reactions: payload.reactions,
                  },
                });
                return;
              }
              if (payload?.failed && payload?.clientId) {
                dispatch({
                  type: "MARK_MESSAGE_FAILED",
                  payload: { channelId, clientId: payload.clientId },
                });
                return;
              }
              if (payload?.messageId && payload?.deleted) {
                dispatch({
                  type: "PATCH_MESSAGE",
                  payload: {
                    channelId,
                    messageId: payload.messageId,
                    patch: {
                      is_deleted: true,
                      content: {},
                      attachments: [],
                      reactions: [],
                    },
                  },
                });
                return;
              }
              await loadMessageFallback(payload?.messageId);
              return;
            }
            if (event === "message:reaction") {
              if (payload?.messageId && payload?.reactions) {
                dispatch({
                  type: "UPDATE_MESSAGE_REACTIONS",
                  payload: {
                    channelId,
                    messageId: payload.messageId,
                    reactions: payload.reactions,
                  },
                });
              }
              return;
            }
            if (event === "message:delete") {
              if (payload?.messageId) {
                dispatch({
                  type: "PATCH_MESSAGE",
                  payload: {
                    channelId,
                    messageId: payload.messageId,
                    patch: {
                      is_deleted: true,
                      content: {},
                      attachments: [],
                      reactions: [],
                    },
                  },
                });
              }
              return;
            }
          })
        : () => {};

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      clearTimeout(connectPollId);
      unsubscribeRealtime();
    };
  };

  const findChannelMessage = (channelId, messageId) => {
    const channelMessages = state[channelId] || {};
    if (channelMessages[messageId]) return channelMessages[messageId];
    return Object.values<any>(channelMessages).find(
      (message) => String(message.id) === String(messageId)
    );
  };

  const toggleReaction = async (messageId, emoji) => {
    if (!selectedChannel || !messageId || !userId) return;
    const channelId = selectedChannel;
    const current = findChannelMessage(channelId, messageId);
    if (!current || !current.id) return;
    const previous = current.reactions || [];
    let next;
    const existing = previous.find((item) => item.user_id === userId);
    if (existing && existing.emoji === emoji) {
      next = previous.filter(
        (item) => !(item.user_id === userId && item.emoji === emoji)
      );
    } else if (existing) {
      next = previous.map((item) =>
        item.user_id === userId ? { ...item, emoji } : item
      );
    } else {
      next = [...previous, { emoji, user_id: userId }];
    }
    dispatch({
      type: "UPDATE_MESSAGE_REACTIONS",
      payload: { channelId, messageId, reactions: next },
    });
    sendRoomEvent(channelId, userId, "message:reaction", {
      messageId,
      reactions: next,
    });
    try {
      const reactions = await dbToggleReaction({
        messageId,
        userId,
        emoji,
      });
      dispatch({
        type: "UPDATE_MESSAGE_REACTIONS",
        payload: { channelId, messageId, reactions },
      });
      if (JSON.stringify(reactions) !== JSON.stringify(next)) {
        sendRoomEvent(channelId, userId, "message:reaction", {
          messageId,
          reactions,
        });
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to react to message", error);
      dispatch({
        type: "UPDATE_MESSAGE_REACTIONS",
        payload: { channelId, messageId, reactions: previous },
      });
      sendRoomEvent(channelId, userId, "message:reaction", {
        messageId,
        reactions: previous,
      });
    }
  };

  const deleteMessage = async (messageId) => {
    if (!selectedChannel || !messageId || !userId) return;
    const channelId = selectedChannel;
    const current = findChannelMessage(channelId, messageId);
    if (!current) return;
    const previous = current;
    dispatch({
      type: "PATCH_MESSAGE",
      payload: {
        channelId,
        messageId,
        patch: {
          is_deleted: true,
          content: {},
          attachments: [],
          reactions: [],
        },
      },
    });
    sendRoomEvent(channelId, userId, "message:delete", {
      messageId,
      deleted: true,
    });
    try {
      const full = await dbDeleteMessage({ messageId, userId });
      if (full) {
        dispatch({ type: "UPDATE_MESSAGE", payload: full });
        sendRoomEvent(channelId, userId, "message:update", {
          messageId,
          message: full,
        });
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to delete message", error);
      dispatch({ type: "UPDATE_MESSAGE", payload: previous });
      sendRoomEvent(channelId, userId, "message:update", {
        messageId,
        message: previous,
      });
    }
  };

  const sendMessage = async (
    content,
    message_type = "text",
    files = []
  ) => {
    if (!selectedChannel || !userId) return;
    const client_id = uuidv4();
    const channelId = selectedChannel;
    const replyId = reply;
    const repliedMessage = replyId ? state[channelId]?.[replyId] : null;
    const createdAt = new Date().toISOString();
    const currentUser = users[userId] || { name: "Member", avatar: "" };
    const baseMessage = {
      content,
      users: {
        id: userId,
        name: currentUser.name,
        avatar: currentUser.avatar,
      },
      channel_id: channelId,
      client_id,
      user_id: userId,
      created_at: createdAt,
      replied_message: replyId
        ? {
            id: replyId,
            content: repliedMessage?.content,
            message_type: repliedMessage?.message_type,
            attachments: repliedMessage?.attachments,
            users: repliedMessage?.users,
          }
        : undefined,
      message_type,
    };
    const localAttachments = files.map((file, index) => ({
      id: `local-${client_id}-${index}`,
      name: file.name,
      size: file.size,
      mime_type: file.type || "application/octet-stream",
      url: URL.createObjectURL(file),
      pending: true,
    }));
    const broadcastAttachments = localAttachments.map((attachment) => ({
      ...attachment,
      url: null,
    }));

    dispatch({
      type: "INSERT_MESSAGE",
      payload: {
        ...baseMessage,
        attachments: localAttachments,
        pending: true,
      },
    });
    setTimeout(() => {
      conversionContainerElement.current?.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }, 0);

    // Deliver to every member immediately over Supabase Broadcast. Database
    // persistence and attachment encoding happen afterwards and reconcile via
    // a single message:update event.
    sendRoomEvent(channelId, userId, "message:new", {
      message: {
        ...baseMessage,
        attachments: broadcastAttachments,
        pending: true,
      },
    });

    (async () => {
      try {
        const convertedAttachments = await Promise.all(
          files.map(async (file) => ({
            url: await fileToDataUrl(file),
            mimeType: file.type || "application/octet-stream",
          }))
        );
        const saved = await insertMessageWithAttachments({
          userId,
          channelId,
          clientId: client_id,
          content,
          messageType: message_type,
          replyId,
          attachments: convertedAttachments,
        });
        const persistedAttachments = (saved?.attachments || []).map(
          (attachment, index) => ({
            ...attachment,
            name: files[index]?.name,
            size: files[index]?.size,
            pending: false,
          })
        );
        const persisted = {
          ...baseMessage,
          id: saved?.id,
          created_at: saved?.created_at || createdAt,
          attachments: persistedAttachments,
          pending: false,
        };
        dispatch({ type: "INSERT_MESSAGE", payload: persisted });
        const attachmentsTooLargeForBroadcast = persistedAttachments.some(
          (attachment) =>
            typeof attachment.url === "string" && attachment.url.length > 500000
        );
        sendRoomEvent(channelId, userId, "message:update", {
          messageId: saved?.id,
          clientId: client_id,
          ...(attachmentsTooLargeForBroadcast ? {} : { message: persisted }),
        });
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error("Failed to send message", error);
        dispatch({
          type: "MARK_MESSAGE_FAILED",
          payload: { channelId, clientId: client_id },
        });
        sendRoomEvent(channelId, userId, "message:update", {
          clientId: client_id,
          failed: true,
        });
      }
    })();
  };

  const value = {
    messages: state,
    reply,
    setReply,
    attachments,
    setAttachments,
    track,
    setTrack,
    sendMessage,
    deleteMessage,
    toggleReaction,
    fetchMessages,
    subscribeMessagesChannel,
    conversionContainerElement,
    hasNext,
    hasUnreadMessages,
    setHasUnreadMessages,
    messageInputRef,
  };
  return (
    <MessageContext.Provider {...{ value }}>{children}</MessageContext.Provider>
  );
};

const useMessage = () => {
  const context = useContext(MessageContext);
  if (context === undefined) {
    throw new Error("useMessage should be use within its provider");
  }
  return context;
};

export default useMessage;
