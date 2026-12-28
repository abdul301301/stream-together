import React, {
  createContext,
  useContext,
  useReducer,
  useRef,
  useState,
} from "react";
import channelReducer from "./channelReducer";
import useModal from "context/ModalContext";
import { nanoid } from "nanoid";
import useAuth from "context/AuthContext";
import useTrack from "context/TrackContext";
import usePlaylist from "context/PlaylistContex";
import useEventCallback from "hooks/useEventCallback";
import {
  createChannel as dbCreateChannel,
  getChannelFull,
  updateChannelName as dbUpdateChannelName,
  updateChannelPlayback,
  deleteChannel as dbDeleteChannel,
  playTrack as dbPlayTrack,
  subscribeChannelState,
  fetchTrackById,
  upsertPresence,
  removePresence,
  fetchPresence,
} from "db/api";
import {
  isRealtimeConfigured,
  sendRoomEvent,
  setRoomPresence,
  subscribeRoom,
} from "helpers/realtime";

const initValue = {};
const statusInitValue = "idle";
const ChannelContext = createContext<any>(initValue);

export const ChannelProvider = ({ children }: any) => {
  const { userId } = useAuth();
  const { setModal } = useModal();
  const { setTracks, removeTrack, tracks } = useTrack();
  const { setPlaylists, playlists } = usePlaylist();
  const [state, dispatch] = useReducer(channelReducer, initValue);
  const [selectedChannel, setSelectedChannel] = useState<any>("");
  const [status, setStatus] = useState(statusInitValue);
  const [videoTitle, setVideoTitle] = useState<any>("");
  const [playerState, setPlayerState] = useState(0);
  const player = useRef<any>(null);
  const channelPresence = useRef<any>(null);
  const tracksRef = useRef<any>(tracks);
  tracksRef.current = tracks;

  // ACTIONS
  const createChannel = async (name) => {
    setStatus("loading");
    const url = nanoid(12);
    try {
      const { channels } = await dbCreateChannel({ name, url, userId });
      dispatch({
        type: "FETCH_CHANNEL",
        payload: { ...channels, track_id: channels.tracks?.id ?? channels.track_id },
      });
      setModal(null);
      setSelectedChannel(channels.id);
    } finally {
      setStatus("idle");
    }
  };

  const refreshChannelState = async (channelId) => {
    try {
      const channel = await subscribeChannelState(channelId);
      if (!channel) {
        dispatch({ type: "DELETE_CHANNEL", payload: channelId });
        setSelectedChannel((prev) =>
          Number(prev) === Number(channelId) ? "" : prev
        );
        return;
      }
      dispatch({ type: "UPDATE_CHANNEL", payload: channel });
      if (channel.track_id && !tracksRef.current?.[channelId]?.[channel.track_id]) {
        const trackRow = await fetchTrackById(channel.track_id);
        if (trackRow) setTracks(channelId, trackRow);
      }
    } catch (error) {
      // Ignore transient refresh errors; polling and the next event will retry.
    }
  };

  const updateChannelName = async (name) => {
    setStatus("loading");
    const optimisticChannel = {
      ...(state[selectedChannel] || {}),
      id: selectedChannel,
      name,
    };
    dispatch({
      type: "UPDATE_CHANNEL",
      payload: { id: selectedChannel, name },
    });
    sendRoomEvent(selectedChannel, userId, "channel:update", {
      channelId: selectedChannel,
      channel: optimisticChannel,
    });
    try {
      await dbUpdateChannelName(selectedChannel, name, userId);
    } catch (error) {
      refreshChannelState(selectedChannel);
    } finally {
      setStatus("idle");
    }
  };

  const removeChannel = async (channelId) => {
    dispatch({ type: "DELETE_CHANNEL", payload: channelId });
  };

  const deleteChannel = async (channelId) => {
    setStatus("loading");
    try {
      await dbDeleteChannel(channelId, userId);
      dispatch({ type: "DELETE_CHANNEL", payload: channelId });
      setSelectedChannel("");
      setModal(null);
      sendRoomEvent(channelId, userId, "channel:deleted", { channelId });
      return { success: true };
    } catch (err) {
      return { success: false, error: err };
    } finally {
      setStatus("idle");
    }
  };

  const playTrack = async ({ position, duration }) => {
    const start_at = new Date().toISOString();
    const optimistic = {
      ...(state[selectedChannel] || {}),
      id: selectedChannel,
      is_playing: true,
      position,
      ...(duration !== undefined ? { duration } : {}),
      start_at,
    };
    dispatch({ type: "UPDATE_CHANNEL", payload: optimistic });
    sendRoomEvent(selectedChannel, userId, "channel:update", {
      channelId: selectedChannel,
      channel: optimistic,
    });
    try {
      const fields: any = { is_playing: true, position, start_at };
      if (duration !== undefined) fields.duration = duration;
      const updated = await updateChannelPlayback(
        selectedChannel,
        fields,
        userId
      );
      if (updated) {
        dispatch({ type: "UPDATE_CHANNEL", payload: updated });
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to sync playback state", error);
      refreshChannelState(selectedChannel);
    }
  };

  const pauseTrack = async (playback: any = {}) => {
    const start_at = new Date().toISOString();
    const optimistic = {
      ...(state[selectedChannel] || {}),
      id: selectedChannel,
      is_playing: false,
      ...(playback.position !== undefined ? { position: playback.position } : {}),
      ...(playback.duration !== undefined ? { duration: playback.duration } : {}),
      start_at,
    };
    dispatch({ type: "UPDATE_CHANNEL", payload: optimistic });
    sendRoomEvent(selectedChannel, userId, "channel:update", {
      channelId: selectedChannel,
      channel: optimistic,
    });
    try {
      const fields: any = { is_playing: false, start_at };
      if (playback.position !== undefined) fields.position = playback.position;
      if (playback.duration !== undefined) fields.duration = playback.duration;
      const updated = await updateChannelPlayback(
        selectedChannel,
        fields,
        userId
      );
      if (updated) {
        dispatch({ type: "UPDATE_CHANNEL", payload: updated });
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to sync playback state", error);
      refreshChannelState(selectedChannel);
    }
  };

  const seekTrack = async ({ position, duration, isPlaying }: any = {}) => {
    const nextPosition = Math.max(0, Number(position) || 0);
    const nextIsPlaying =
      typeof isPlaying === "boolean"
        ? isPlaying
        : Boolean(state[selectedChannel]?.is_playing);
    const start_at = new Date().toISOString();
    const optimistic = {
      ...(state[selectedChannel] || {}),
      id: selectedChannel,
      is_playing: nextIsPlaying,
      position: nextPosition,
      ...(duration !== undefined && Number.isFinite(Number(duration))
        ? { duration: Number(duration) }
        : {}),
      start_at,
    };
    dispatch({ type: "UPDATE_CHANNEL", payload: optimistic });
    sendRoomEvent(selectedChannel, userId, "channel:update", {
      channelId: selectedChannel,
      channel: optimistic,
      reason: "seek",
    });
    try {
      const fields: any = {
        is_playing: nextIsPlaying,
        position: nextPosition,
        start_at,
      };
      if (duration !== undefined && Number.isFinite(Number(duration))) {
        fields.duration = Number(duration);
      }
      const updated = await updateChannelPlayback(
        selectedChannel,
        fields,
        userId
      );
      if (updated) {
        dispatch({ type: "UPDATE_CHANNEL", payload: updated });
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to sync playback position", error);
      refreshChannelState(selectedChannel);
    }
  };

  const setLoopMode = async (loopMode) => {
    const mode = ["off", "one", "all"].includes(loopMode) ? loopMode : "off";
    const optimistic = {
      ...(state[selectedChannel] || {}),
      id: selectedChannel,
      loop_mode: mode,
    };
    dispatch({ type: "UPDATE_CHANNEL", payload: optimistic });
    sendRoomEvent(selectedChannel, userId, "channel:update", {
      channelId: selectedChannel,
      channel: optimistic,
    });
    try {
      const updated = await updateChannelPlayback(
        selectedChannel,
        { loop_mode: mode },
        userId
      );
      if (updated) {
        dispatch({ type: "UPDATE_CHANNEL", payload: updated });
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to update loop mode", error);
      refreshChannelState(selectedChannel);
    }
  };

  const updateTrack = async (trackId, metadata = {}) => {
    const playlist = playlists[selectedChannel];
    const currentChannel = state[selectedChannel] || {};
    const currentTrack =
      tracks[selectedChannel]?.[currentChannel?.track_id] ||
      currentChannel?.tracks;
    const playlistId = playlist?.id ?? currentChannel?.playlist_id;
    const tempTrackId = -Math.max(1, Date.now());
    const start_at = new Date().toISOString();
    const optimisticTrack = {
      id: tempTrackId,
      created_at: start_at,
      track_id: trackId,
      metadata: metadata || {},
      playlist_id: playlistId ?? null,
      user_id: userId,
      position: currentTrack?.position ?? 0,
      is_played: true,
    };
    const optimisticChannel = {
      ...currentChannel,
      id: selectedChannel,
      track_id: tempTrackId,
      playlist_id: playlistId ?? currentChannel?.playlist_id,
      position: 0,
      is_playing: true,
      start_at,
    };
    setTracks(selectedChannel, optimisticTrack);
    dispatch({ type: "UPDATE_CHANNEL", payload: optimisticChannel });
    sendRoomEvent(selectedChannel, userId, "channel:update", {
      channelId: selectedChannel,
      channel: optimisticChannel,
      track: optimisticTrack,
    });
    try {
      const result = await dbPlayTrack({
        trackId,
        metadata,
        playlistId,
        position: currentTrack?.position ?? 0,
        channelId: selectedChannel,
        userId,
      });
      if (result?.track) {
        setTracks(selectedChannel, result.track);
      }
      removeTrack(selectedChannel, tempTrackId);
      if (result?.channel) {
        dispatch({ type: "UPDATE_CHANNEL", payload: result.channel });
      }
      sendRoomEvent(selectedChannel, userId, "channel:update", {
        channelId: selectedChannel,
        channel: result?.channel || null,
        track: result?.track || null,
        replacedTrackId: tempTrackId,
      });
      sendRoomEvent(selectedChannel, userId, "tracks:update", {
        channelId: selectedChannel,
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to play track", error);
      removeTrack(selectedChannel, tempTrackId);
      refreshChannelState(selectedChannel);
    }
  };

  const setChannels = (channels) => {
    dispatch({ type: "FETCH_CHANNELS", payload: channels });
  };

  const updateChannel = (payload) => {
    dispatch({ type: "UPDATE_CHANNEL", payload });
  };

  const fetchChannel = async (channelId) => {
    const data = await getChannelFull(channelId);
    if (data) {
      dispatch({
        type: "FETCH_CHANNEL",
        payload: { ...data, track_id: data.tracks?.id ?? data.track_id },
      });
      if (data.playlists) {
        setPlaylists(data.playlists);
      }
      if (data.tracks) {
        setTracks(channelId, data.tracks);
      }
    }
  };

  const subscribePresenceChannel = (channelId) => {
    let lastListening = null;
    let statePollId: any = null;

    const applyChannelEvent = (payload: any) => {
      const nextChannel = payload?.channel;
      if (!nextChannel || Number(nextChannel.id) !== Number(channelId)) {
        return false;
      }
      if (payload?.track) {
        setTracks(channelId, payload.track);
      }
      if (payload?.replacedTrackId !== undefined && payload?.replacedTrackId !== null) {
        removeTrack(channelId, payload.replacedTrackId);
      }
      dispatch({ type: "UPDATE_CHANNEL", payload: nextChannel });
      if (
        nextChannel.track_id &&
        !tracksRef.current?.[channelId]?.[nextChannel.track_id] &&
        !payload?.track
      ) {
        fetchTrackById(nextChannel.track_id)
          .then((trackRow) => {
            if (trackRow) setTracks(channelId, trackRow);
          })
          .catch(() => {});
      }
      return true;
    };

    if (isRealtimeConfigured && userId) {
      const unsubscribe = subscribeRoom(
        channelId,
        userId,
        (event, payload) => {
          if (event === "__connected") {
            refreshChannelState(channelId);
            return;
          }
          if (event === "channel:update") {
            if (!applyChannelEvent(payload)) {
              refreshChannelState(channelId);
            }
            return;
          }
          if (
            event === "channel:deleted" &&
            Number(payload?.channelId) === Number(channelId)
          ) {
            dispatch({ type: "DELETE_CHANNEL", payload: channelId });
            setSelectedChannel((prev) =>
              Number(prev) === Number(channelId) ? "" : prev
            );
          }
        },
        (presence) => {
          dispatch({
            type: "SET_CHANNEL_PRESENCE",
            payload: { id: channelId, presence },
          });
        }
      );
      statePollId = setInterval(() => {
        refreshChannelState(channelId);
      }, 60000);
      const refreshWhenVisible = () => {
        if (!document.hidden) refreshChannelState(channelId);
      };
      document.addEventListener("visibilitychange", refreshWhenVisible);
      window.addEventListener("focus", refreshWhenVisible);
      window.addEventListener("online", refreshWhenVisible);
      setRoomPresence(channelId, userId, {
        user_id: userId,
        isListening: false,
      });
      channelPresence.current = {
        track: (presenceState) => {
          const isListening = Boolean(presenceState?.isListening);
          lastListening = isListening;
          setRoomPresence(channelId, userId, {
            user_id: userId,
            isListening,
          });
          return Promise.resolve();
        },
        unsubscribe: () => {
          unsubscribe();
          clearInterval(statePollId);
          document.removeEventListener("visibilitychange", refreshWhenVisible);
          window.removeEventListener("focus", refreshWhenVisible);
          window.removeEventListener("online", refreshWhenVisible);
          lastListening = null;
        },
      };
      return;
    }

    const updatePresence = async () => {
      try {
        const presence = await fetchPresence(channelId);
        dispatch({
          type: "SET_CHANNEL_PRESENCE",
          payload: { id: channelId, presence },
        });
      } catch (error) {
        // Presence is best-effort; ignore transient errors.
      }
    };

    const updateChannelState = () => {
      refreshChannelState(channelId);
    };

    updatePresence();
    updateChannelState();
    const pollId = setInterval(updatePresence, 2500);
    const channelPollId = setInterval(updateChannelState, 3000);
    const heartbeatId = setInterval(() => {
      if (lastListening === null || !userId) return;
      upsertPresence({ userId, channelId, isListening: lastListening }).catch(
        () => {}
      );
    }, 5000);

    channelPresence.current = {
      track: (presenceState) => {
        const isListening = Boolean(presenceState?.isListening);
        lastListening = isListening;
        return upsertPresence({ userId, channelId, isListening });
      },
      unsubscribe: () => {
        clearInterval(pollId);
        clearInterval(channelPollId);
        clearInterval(heartbeatId);
        if (userId) {
          removePresence({ userId, channelId }).catch(() => {});
        }
      },
    };
  };

  const setChannelPresenceState = useEventCallback(
    async (isListening) => {
      if (!selectedChannel || !userId) return;
      return channelPresence.current?.track({
        user_id: userId,
        isListening,
      });
    },
    [selectedChannel, userId]
  );

  // STORE
  const value = {
    channels: state,
    status,
    selectedChannel,
    setSelectedChannel,
    setStatus,
    createChannel,
    removeChannel,
    deleteChannel,
    playTrack,
    pauseTrack,
    seekTrack,
    setLoopMode,
    updateTrack,
    refreshChannelState,
    setChannels,
    fetchChannel,
    updateChannel,
    player,
    videoTitle,
    setVideoTitle,
    playerState,
    setPlayerState,
    updateChannelName,
    subscribePresenceChannel,
    channelPresence,
    setChannelPresenceState,
  };
  return (
    <ChannelContext.Provider {...{ value }}>{children}</ChannelContext.Provider>
  );
};

const useChannel = () => {
  const context = useContext(ChannelContext);

  if (context === undefined) {
    throw new Error("usechannel should be use within its provider");
  }

  return context;
};

export default useChannel;
