import { createContext, useContext, useReducer } from "react";
import trackReducer from "./trackReducer";
import useAuth from "context/AuthContext";
import {
  fetchTracks as dbFetchTracks,
  playNextTrack as dbPlayNextTrack,
} from "db/api";

const initValue = {};
const TrackContext = createContext<any>(initValue);

export const TrackProvider = ({ children }: any) => {
  const [state, dispatch] = useReducer(trackReducer, initValue);
  const { userId } = useAuth();

  const setTracks = (channelId, data) => {
    dispatch({ type: "SET_TRACK", payload: { channelId, data } });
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
    const poll = async () => {
      try {
        const data = await dbFetchTracks({ playlistId, minPosition: 0 });
        if (cancelled) return;
        dispatch({ type: "REPLACE_TRACKS", payload: { channelId, data } });
      } catch (error) {
        // ignore transient polling errors
      }
    };
    poll();
    const intervalId = setInterval(poll, 1500);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  };

  const playNextTrack = async (selectedChannel) => {
    try {
      await dbPlayNextTrack({ channelId: selectedChannel, userId });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Error playing next track", error);
    }
  };

  // STORE
  const value = {
    tracks: state,
    setTracks,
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
