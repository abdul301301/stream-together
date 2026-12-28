import { createContext, useContext, useReducer } from "react";
import trackReducer from "./trackReducer";
import useAuth from "context/AuthContext";
import {
  fetchTracks as dbFetchTracks,
  playNextTrack as dbPlayNextTrack,
} from "db/api";
import {
  isRealtimeConfigured,
  sendRoomEvent,
  subscribeRoom,
} from "helpers/realtime";

const initValue = {};
const TrackContext = createContext<any>(initValue);

export const TrackProvider = ({ children }: any) => {
  const [state, dispatch] = useReducer(trackReducer, initValue);
  const { userId } = useAuth();

  const setTracks = (channelId, data) => {
    dispatch({ type: "SET_TRACK", payload: { channelId, data } });
  };

  const removeTrack = (channelId, trackId) => {
    dispatch({ type: "DELETE_TRACK", payload: { channelId, trackId } });
  };

  const fetchTracks = async (channelId, playlistId, currentTrackId) => {
    const position = currentTrackId
      ? state[channelId]?.[currentTrackId]?.position || 0
      : 0;
    try {
      const data = await dbFetchTracks({ playlistId, minPosition: position });
      dispatch({ type: "SET_TRACKS", payload: { channelId, data } });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Error fetching tracks", error);
    }
  };

  const subscribeTracksChannel = (playlistId, channelId) => {
    let cancelled = false;
    let refreshTimer: any = null;
    const poll = async () => {
      try {
        const data = await dbFetchTracks({ playlistId, minPosition: 0 });
        if (cancelled) return;
        dispatch({ type: "REPLACE_TRACKS", payload: { channelId, data } });
      } catch (error) {
        // ignore transient polling errors
      }
    };
    const scheduleRefresh = () => {
      if (cancelled) return;
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(poll, 80);
    };
    poll();
    const intervalId = setInterval(
      poll,
      isRealtimeConfigured ? 15000 : 1500
    );
    const unsubscribeRealtime =
      isRealtimeConfigured && userId
        ? subscribeRoom(channelId, userId, (event, payload) => {
            if (event === "channel:update") {
              if (payload?.track) {
                setTracks(channelId, payload.track);
              }
              if (
                payload?.replacedTrackId !== undefined &&
                payload?.replacedTrackId !== null
              ) {
                removeTrack(channelId, payload.replacedTrackId);
              }
              return;
            }
            if (event === "tracks:update" || event === "__connected") {
              scheduleRefresh();
            }
          })
        : () => {};
    return () => {
      cancelled = true;
      clearInterval(intervalId);
      clearTimeout(refreshTimer);
      unsubscribeRealtime();
    };
  };

  const playNextTrack = async (selectedChannel, endedTrackId = null) => {
    try {
      const result = await dbPlayNextTrack({
        channelId: selectedChannel,
        userId,
        endedTrackId,
      });
      if (result?.track) {
        setTracks(selectedChannel, result.track);
      }
      if (result?.changed) {
        sendRoomEvent(selectedChannel, userId, "channel:update", {
          channelId: selectedChannel,
          channel: result.channel || null,
          track: result.track || null,
        });
        if (result.track) {
          sendRoomEvent(selectedChannel, userId, "tracks:update", {
            channelId: selectedChannel,
          });
        }
      }
      return result;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Error playing next track", error);
      return null;
    }
  };

  // STORE
  const value = {
    tracks: state,
    setTracks,
    removeTrack,
    fetchTracks,
    playNextTrack,
    subscribeTracksChannel,
  };
  return (
    <TrackContext.Provider {...{ value }}>{children}</TrackContext.Provider>
  );
};

const useTrack = () => {
  const context = useContext(TrackContext);

  if (context === undefined) {
    throw new Error("useTrack should be use within its provider");
  }

  return context;
};

export default useTrack;
