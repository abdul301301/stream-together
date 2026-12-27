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
  upsertPresence,
  removePresence,
  fetchPresence,
} from "db/api";

const initValue = {};
const statusInitValue = "idle";
const ChannelContext = createContext<any>(initValue);

export const ChannelProvider = ({ children }: any) => {
  const { userId } = useAuth();
  const { setModal } = useModal();
  const { setTracks, tracks } = useTrack();
  const { setPlaylists, playlists } = usePlaylist();
  const [state, dispatch] = useReducer(channelReducer, initValue);
  const [selectedChannel, setSelectedChannel] = useState<any>("");
  const [status, setStatus] = useState(statusInitValue);
  const [videoTitle, setVideoTitle] = useState<any>("");
  const [playerState, setPlayerState] = useState(0);
  const player = useRef<any>(null);
  const channelPresence = useRef<any>(null);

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

  const updateChannelName = async (name) => {
    setStatus("loading");
    try {
      await dbUpdateChannelName(selectedChannel, name);
      dispatch({
        type: "UPDATE_CHANNEL",
        payload: { id: selectedChannel, name },
      });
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
      return { success: true };
    } catch (err) {
      return { success: false, error: err };
    } finally {
      setStatus("idle");
    }
  };

  const playTrack = async ({ position, duration }) => {
    dispatch({
      type: "UPDATE_CHANNEL",
      payload: {
        id: selectedChannel,
        is_playing: true,
        position,
        duration,
        start_at: new Date().toISOString(),
      },
    });
    await updateChannelPlayback(selectedChannel, {
      is_playing: true,
      position,
      duration,
    });
  };

  const pauseTrack = async (playback: any = {}) => {
    dispatch({
      type: "UPDATE_CHANNEL",
      payload: {
        id: selectedChannel,
        is_playing: false,
        ...(playback.position !== undefined ? { position: playback.position } : {}),
        ...(playback.duration !== undefined ? { duration: playback.duration } : {}),
        start_at: new Date().toISOString(),
      },
    });
    await updateChannelPlayback(selectedChannel, {
      is_playing: false,
      ...(playback.position !== undefined ? { position: playback.position } : {}),
      ...(playback.duration !== undefined ? { duration: playback.duration } : {}),
    });
  };

  const updateTrack = async (trackId, metadata = {}) => {
    const playlist = playlists[selectedChannel];
    const currentChannel = state[selectedChannel];
    const currentTrack =
      tracks[selectedChannel]?.[currentChannel?.track_id] ||
      currentChannel?.tracks;
    await dbPlayTrack({
      trackId,
      metadata,
      playlistId: playlist?.id ?? currentChannel?.playlist_id,
      position: currentTrack?.position ?? 0,
      channelId: selectedChannel,
      userId,
    });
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

    updatePresence();
    const pollId = setInterval(updatePresence, 2500);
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
    updateTrack,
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
