import React, { useState } from "react";
import useChannel from "context/ChannelContext";
import useAuth from "context/AuthContext";
import useMember from "context/MemberContext";
import useMessage from "context/MessageContext";
import usePlaylist from "context/PlaylistContex";
import useTrack from "context/TrackContext";
import useRightSidebar from "context/RightSidebarContext";
import useMediaQuery from "hooks/useMediaQuery";
import Input from "components/Input";
import Spinner from "components/Spinner";
import {
  BiCheck,
  BiLink,
  BiPaperPlane,
  BiPlay,
  BiSolidAddToQueue,
  BiVideo,
  BiX,
} from "react-icons/bi";
import { decodeHtml, getStreamThumbnail, parseStreamLink } from "helpers";
import { queueTrack } from "db/api";

const SearchMusic = () => {
  const [link, setLink] = useState("");
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isMobile = useMediaQuery();
  const { updateTrack, selectedChannel, channels } = useChannel();
  const { playlists } = usePlaylist();
  const { userId } = useAuth();
  const { members } = useMember();
  const { sendMessage, setReply } = useMessage();
  const { tracks } = useTrack();
  const { setRightSidebar } = useRightSidebar();
  const channel = channels[selectedChannel];
  const playlist = playlists[selectedChannel];
  const role =
    Object.values(members).find(
      (member) =>
        member.user_id === userId && member.channel_id === selectedChannel
    )?.role || "member";

  const channelTracks = Object.values(tracks[selectedChannel] || {});
  const currentPlayingTrack = tracks[selectedChannel]?.[channel?.track_id];
  const isInQueue =
    preview &&
    channelTracks.some(
      (t) =>
        t.track_id === preview.track_id &&
        t.position > (currentPlayingTrack?.position ?? 0)
    );

  const handleLoad = async (e) => {
    e.preventDefault();
    setError("");
    setPreview(null);
    if (!link.trim()) {
      setError("Paste a YouTube or video link first");
      return;
    }
    setLoading(true);
    try {
      const data = await parseStreamLink(link);
      setPreview(data);
    } catch (err) {
      setError(err.message || "Could not read that link");
    } finally {
      setLoading(false);
    }
  };

  const metadata = preview
    ? {
        title: preview.title,
        provider: preview.provider,
        url: preview.url,
        thumbnail: preview.thumbnail,
      }
    : null;

  const handlePlayNow = () => {
    if (!preview) return;
    updateTrack(preview.track_id, metadata);
    setRightSidebar("player");
  };

  const handleQueue = async () => {
    if (!preview || !playlist?.id) return;
    setLoading(true);
    setError("");
    try {
      await queueTrack({
        trackId: preview.track_id,
        metadata,
        playlistId: playlist.id,
        userId,
      });
      setPreview(null);
      setLink("");
    } catch (err) {
      setError(err.message || "Could not add to queue");
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = () => {
    if (!preview) return;
    sendMessage(
      {
        title: preview.title,
        track_id: preview.track_id,
        provider: preview.provider,
        url: preview.url,
        thumbnail: preview.thumbnail,
      },
      "track"
    );
    setReply(null);
    if (isMobile) {
      setRightSidebar("");
    }
  };

  const thumbnail = preview
    ? getStreamThumbnail(preview.track_id, preview)
    : null;

  return (
    <div
      className={`w-full sm:border-l sm:border-neutral-700 sm:w-[37%] sm:min-w-[200px] sm:max-w-sm 
        flex flex-col`}
    >
      <div className="px-5 pt-5">
        <div className="flex justify-between">
          <h2 className="text-2xl font-semibold">Add a Stream</h2>
          <button type="button" onClick={() => setRightSidebar("")}>
            <BiX className="text-3xl" />
          </button>
        </div>
        <p className="text-sm text-neutral-400 mt-1">
          Paste a YouTube or Vimeo link for music and videos, or a direct .mp4
          / .webm link to watch movies together.
        </p>
        <form onSubmit={handleLoad} className="mt-5">
          <Input
            setValue={(val) => {
              setLink(val.trimStart());
            }}
            value={link}
            placeholder="Paste YouTube, Vimeo or video link"
            type="text"
            className="mb-2"
          />
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 font-semibold sm:text-lg text-cta py-2"
            disabled={loading}
          >
            <BiLink className="text-xl" />
            Load Link
          </button>
        </form>
        {error && (
          <p className="text-sm text-red-400 mt-2 leading-relaxed">{error}</p>
        )}
      </div>
      <div className="overflow-y-auto overflow-x-hidden px-5 pb-5">
        {loading && !preview && (
          <div className="flex justify-center py-6">
            <Spinner className="w-8 h-8" />
          </div>
        )}
        {preview && (
          <div className="mt-4 border border-neutral-700 rounded overflow-hidden">
            {thumbnail ? (
              <img
                src={thumbnail}
                alt="stream thumbnail"
                className="w-full aspect-video object-cover"
              />
            ) : (
              <div className="w-full aspect-video bg-neutral-900 flex items-center justify-center text-4xl text-neutral-500">
                <BiVideo />
              </div>
            )}
            <div className="p-3">
              <p className="font-semibold line-clamp-2">
                {decodeHtml(preview.title)}
              </p>
              <p className="text-xs text-neutral-400 mt-1 uppercase tracking-wide">
                {preview.provider === "youtube"
                  ? "YouTube"
                  : preview.provider === "vimeo"
                  ? "Vimeo"
                  : "Direct video"}
              </p>
              <div className="flex items-center gap-2 mt-3">
                {role === "member" ? (
                  <button
                    type="button"
                    onClick={handleRequest}
                    className="flex-1 flex items-center justify-center gap-2 bg-neutral-700 rounded py-2 px-3 font-semibold"
                  >
                    <BiPaperPlane />
                    Request in Chat
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handlePlayNow}
                      className="flex-1 flex items-center justify-center gap-2 bg-cta text-primary rounded py-2 px-3 font-semibold"
                    >
                      <BiPlay />
                      Play Now
                    </button>
                    {loading ? (
                      <Spinner className="w-8 h-8 mx-2" />
                    ) : isInQueue ? (
                      <span className="px-2 text-xl">
                        <BiCheck />
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleQueue}
                        title="Add to queue"
                        className="px-2 text-2xl"
                      >
                        <BiSolidAddToQueue />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchMusic;
