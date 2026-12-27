import { createContext, useContext, useReducer, useRef, useState } from "react";
import messageReducer from "./messageReducer";
import useUser from "context/UserContext";
import useAuth from "context/AuthContext";
import useChannel from "context/ChannelContext";
import { v4 as uuidv4 } from "uuid";
import useTrack from "context/TrackContext";
import useEventCallback from "hooks/useEventCallback";
import { fileToDataUrl } from "helpers";
import {
  fetchMessages as dbFetchMessages,
  fetchMessageById,
  fetchRecentMessages,
  fetchDeletedMessageIds,
  fetchChannelReactions,
  insertMessage,
  insertAttachment,
  deleteMessage as dbDeleteMessage,
  toggleReaction as dbToggleReaction,
  subscribeChannelState,
  fetchTrackById,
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
  const lastChannelState = useRef<any>("");
  const { users } = useUser();
  const { userId } = useAuth();
  const { selectedChannel, updateChannel } = useChannel();
  const { tracks, setTracks } = useTrack();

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

        const channel = await subscribeChannelState(channelId);
        if (channel && !isCancelled()) {
          const serialized = JSON.stringify(channel);
          if (serialized !== lastChannelState.current) {
            lastChannelState.current = serialized;
            updateChannel(channel);
            if (channel.track_id && !tracks[channelId]?.[channel.track_id]) {
              const trackRow = await fetchTrackById(channel.track_id);
              if (trackRow) setTracks(channelId, trackRow);
            }
          }
        }
      } catch (error) {
        // ignore transient polling errors
      }
    },
    [state, tracks, userId]
  );

  const subscribeMessagesChannel = (channelId) => {
    let cancelled = false;
    lastChannelState.current = "";
    const tick = () => {
      if (!cancelled) pollMessagesChannel(channelId, () => cancelled);
    };
    tick();
    const intervalId = setInterval(tick, 1500);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  };

  const toggleReaction = async (messageId, emoji) => {
    if (!selectedChannel || !messageId) return;
    try {
      const reactions = await dbToggleReaction({
        messageId,
        userId,
        emoji,
      });
      dispatch({
        type: "UPDATE_MESSAGE_REACTIONS",
        payload: { channelId: selectedChannel, messageId, reactions },
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to react to message", error);
    }
  };

  const deleteMessage = async (messageId) => {
    try {
      const full = await dbDeleteMessage({ messageId, userId });
      if (full) {
        dispatch({ type: "UPDATE_MESSAGE", payload: full });
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to delete message", error);
    }
  };

  const sendMessage = async (
    content,
    message_type = "text",
    files = []
  ) => {
    const client_id = uuidv4();
    const message = {
      content,
      users: {
        id: userId,
        name: users[userId]?.name,
        avatar: users[userId]?.avatar,
      },
      channel_id: selectedChannel,
      client_id,
      user_id: userId,
      replied_message: reply
        ? {
            id: reply,
            content: state[selectedChannel][reply].content,
            message_type: state[selectedChannel][reply].message_type,
            attachments: state[selectedChannel][reply].attachments,
          }
        : undefined,
      message_type,
    };
    dispatch({
      type: "INSERT_MESSAGE",
      payload: { ...message, attachments: files, id: undefined },
    });
    setTimeout(() => {
      conversionContainerElement.current?.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }, 0);

    try {
      const messageId = await insertMessage({
        userId,
        channelId: selectedChannel,
        clientId: client_id,
        content,
        messageType: message_type,
        replyId: reply,
      });
      for (const file of files) {
        const url = await fileToDataUrl(file);
        await insertAttachment({
          messageId,
          url,
          mimeType: file.type,
        });
      }
      const full = await fetchMessageById(messageId);
      if (full) {
        dispatch({ type: "INSERT_MESSAGE", payload: full });
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to send message", error);
    }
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
