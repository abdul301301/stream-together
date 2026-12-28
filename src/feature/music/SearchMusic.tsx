import React, { useRef, useState } from "react";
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
  BiSearch,
  BiSolidAddToQueue,
  BiVideo,
  BiX,
} from "react-icons/bi";
import {
  decodeHtml,
  getStreamThumbnail,
  parseStreamLink,
  parseYouTubePlaylistId,
} from "helpers";
import { queueTrack } from "db/api";
import { sendRoomEvent } from "helpers/realtime";

const providerLabel = (provider) => {
  if (provider === "youtube") return "YouTube";
  if (provider === "vimeo") return "Vimeo";
  if (provider === "gdrive") return "Google Drive";
  return "Direct video";
};

const videoMetadata = (video) => ({
  title: video.title,
  provider: "youtube",
  url: video.url,
  thumbnail: video.thumbnail,
});

const SearchMusic = () => {
  const [mode, setMode] = useState("search");
  const [searchQuery, setSearchQuery] = useState<any>("");
  const [lastQuery, setLastQuery] = useState("");
  const [results, setResults] = useState([]);
  const [nextToken, setNextToken] = useState<any>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchError, setSearchError] = useState<any>("");
  const [playlist, setPlaylist] = useState<any>(null);
  const [playlistAdding, setPlaylistAdding] = useState(false);
  const [link, setLink] = useState<any>("");
  const [preview, setPreview] = useState<any>(null);
  const [error, setError] = useState<any>("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<any>(null);
  const isMobile = useMediaQuery();
  const { updateTrack, selectedChannel, channels } = useChannel();
  const { playlists } = usePlaylist();
  const { userId } = useAuth();
  const { members } = useMember();
  const { sendMessage, setReply } = useMessage();
  const { tracks } = useTrack();
  const { setRightSidebar } = useRightSidebar();
  const channel = channels[selectedChannel];
  const queuePlaylist = playlists[selectedChannel];
  const role =
    Object.values<any>(members).find(
      (member) =>
        member.user_id === userId && member.channel_id === selectedChannel
    )?.role || "member";

  const channelTracks = Object.values<any>(tracks[selectedChannel] || {});
  const currentPlayingTrack = tracks[selectedChannel]?.[channel?.track_id];
  const isInQueue =
    preview &&
    channelTracks.some(
      (t) =>
        t.track_id === preview.track_id &&
        t.position > (currentPlayingTrack?.position ?? 0)
    );

  const runSearch = async (rawQuery) => {
    const query = String(rawQuery ?? "").trim();
    setSearchError("");
    if (!query) {
      setSearchError("Type something to search");
      return;
    }
    setSearchQuery(query);
    setSearchLoading(true);
    setPlaylist(null);
    setResults([]);
    setNextToken(null);
    setHasSearched(false);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Search failed");
      setResults(data.videos || []);
      setNextToken(data.next || null);
      setHasSearched(true);
      setLastQuery(query);
    } catch (err) {
      setSearchError(err.message || "Search failed");
      setHasSearched(true);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    runSearch(searchQuery);
  };

  const handleLoadMore = async () => {
    if (!nextToken || loadingMore) return;
    setLoadingMore(true);
    setSearchError("");
    try {
      const res = await fetch(
        `/api/search?continuation=${encodeURIComponent(nextToken)}`
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not load more videos");
      setResults((prev) => {
        const seen = new Set(prev.map((video) => video.videoId));
        return [
          ...prev,
          ...(data.videos || []).filter((video) => !seen.has(video.videoId)),
        ];
      });
      setNextToken(data.next || null);
    } catch (err) {
      setSearchError(err.message || "Could not load more videos");
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSelectResult = (video) => {
    setError("");
    setPreview({
      track_id: video.videoId,
      provider: "youtube",
      title: video.title,
      thumbnail: video.thumbnail,
      url: video.url,
    });
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLoad = async (e) => {
    e.preventDefault();
    const value = link.trim();
    setError("");
    setPreview(null);
    setPlaylist(null);
    if (!value) {
      setError("Paste a YouTube, playlist, Drive, or video link first");
      return;
    }

    const playlistId = parseYouTubePlaylistId(value);
    if (playlistId) {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/playlist?id=${encodeURIComponent(playlistId)}`
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not load playlist");
        if (!data.videos?.length) {
          throw new Error("No videos found in that playlist");
        }
        setPlaylist(data);
        setResults(data.videos);
      } catch (err) {
        setError(err.message || "Could not load playlist");
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const data = await parseStreamLink(value);
      setResults([]);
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
    if (!preview || !queuePlaylist?.id) return;
    setLoading(true);
    setError("");
    try {
      await queueTrack({
        trackId: preview.track_id,
        metadata,
        playlistId: queuePlaylist.id,
        userId,
      });
      sendRoomEvent(selectedChannel, userId, "tracks:update", {
        channelId: selectedChannel,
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

  const handlePlayPlaylistFirst = () => {
    const first = playlist?.videos?.[0];
    if (!first) return;
    updateTrack(first.videoId, videoMetadata(first));
    setRightSidebar("player");
  };

  const handleAddPlaylistToQueue = async () => {
    if (!playlist?.videos?.length || !queuePlaylist?.id || playlistAdding) return;
    setPlaylistAdding(true);
    setError("");
    try {
      for (const video of playlist.videos) {
        await queueTrack({
          trackId: video.videoId,
          metadata: videoMetadata(video),
          playlistId: queuePlaylist.id,
          userId,
        });
      }
      sendRoomEvent(selectedChannel, userId, "tracks:update", {
        channelId: selectedChannel,
      });
    } catch (err) {
      setError(err.message || "Could not add playlist to queue");
    } finally {
      setPlaylistAdding(false);
    }
  };

  const recommendedQueries = lastQuery
    ? [`${lastQuery} remix`, `${lastQuery} live`, `${lastQuery} playlist`, `${lastQuery} mix`]
    : ["Lofi beats", "Top hits", "Relaxing music", "Party songs"];
  const thumbnail = preview
    ? getStreamThumbnail(preview.track_id, preview)
    : null;
  const showVideoList =
    (mode === "search" && results.length > 0) ||
    (mode === "link" && playlist && results.length > 0);

  return (
    <div
      className={`w-full sm:border-l sm:border-neutral-700 sm:w-[37%] sm:min-w-[200px] sm:max-w-sm 
        flex flex-col`}
    >
      <div className="px-5 pt-5">
        <div className="flex justify-between">
          <h2 className="text-2xl font-semibold">Add a Stream</h2>
          <button
            type="button"
            onClick={() => setRightSidebar("")}
            aria-label="Close add stream panel"
          >
            <BiX className="text-3xl" />
          </button>
        </div>
        <p className="text-sm text-neutral-400 mt-1">
          Search YouTube for music, movies, and videos, or paste a video,
          playlist, or Google Drive link.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg bg-neutral-800 p-1 text-sm font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode("search");
              setError("");
              setPlaylist(null);
            }}
            className={`py-1.5 rounded flex items-center justify-center gap-1.5 ${
              mode === "search" ? "bg-cta text-primary" : "text-neutral-300"
            }`}
          >
            <BiSearch className="text-base" />
            Search Videos
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("link");
              setSearchError("");
            }}
            className={`py-1.5 rounded flex items-center justify-center gap-1.5 ${
              mode === "link" ? "bg-cta text-primary" : "text-neutral-300"
            }`}
          >
            <BiLink className="text-base" />
            Paste Link
          </button>
        </div>
        {mode === "search" ? (
          <form onSubmit={handleSearch} className="mt-3">
            <Input
              setValue={(val) => setSearchQuery(val)}
              value={searchQuery}
              placeholder="Search videos, music, movies..."
              type="text"
              className="mb-2"
            />
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 font-semibold sm:text-lg text-cta py-2"
              disabled={searchLoading}
            >
              {searchLoading ? (
                <Spinner className="w-5 h-5" />
              ) : (
                <BiSearch className="text-xl" />
              )}
              {searchLoading ? "Searching..." : "Search YouTube"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLoad} className="mt-3">
            <Input
              setValue={(val) => {
                setLink(val.trimStart());
              }}
              value={link}
              placeholder="Paste video, playlist, Drive, or Vimeo link"
              type="text"
              className="mb-2"
            />
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 font-semibold sm:text-lg text-cta py-2"
              disabled={loading}
            >
              {loading ? (
                <Spinner className="w-5 h-5" />
              ) : (
                <BiLink className="text-xl" />
              )}
              {loading ? "Loading..." : "Load Link"}
            </button>
          </form>
        )}
        {mode === "search" && (
          <div className="mt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
              {lastQuery ? `Recommended for "${lastQuery}"` : "Recommended searches"}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {recommendedQueries.map((query) => (
                <button
                  key={query}
                  type="button"
                  disabled={searchLoading}
                  onClick={() => runSearch(query)}
                  className="text-xs px-2.5 py-1 rounded-full bg-neutral-800 border border-neutral-700 hover:border-cta hover:text-cta disabled:opacity-50"
                >
                  {query}
                </button>
              ))}
            </div>
          </div>
        )}
        {mode === "search" && searchError && (
          <p className="text-sm text-red-400 mt-2 leading-relaxed">
            {searchError}
          </p>
        )}
        {mode === "link" && error && (
          <p className="text-sm text-red-400 mt-2 leading-relaxed">{error}</p>
        )}
      </div>
      <div
        ref={scrollRef}
        className="overflow-y-auto overflow-x-hidden px-5 pb-5"
      >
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
                {providerLabel(preview.provider)}
              </p>
              <button
                type="button"
                onClick={() => {
                  setMode("search");
                  runSearch(preview.title);
                }}
                className="mt-2 text-xs font-semibold text-cta hover:underline"
              >
                Find similar videos
              </button>
              {error && (
                <p className="text-sm text-red-400 mt-2 leading-relaxed">
                  {error}
                </p>
              )}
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
                        aria-label="Add to queue"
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

        {mode === "link" && playlist && (
          <div className="mt-4 border border-neutral-700 rounded p-3">
            <p className="text-xs uppercase tracking-wide text-cta font-semibold">
              Playlist
            </p>
            <p className="font-semibold line-clamp-2 mt-1">
              {decodeHtml(playlist.title)}
            </p>
            <p className="text-xs text-neutral-400 mt-1">
              {playlist.videos.length} videos
            </p>
            {role === "member" ? (
              <p className="text-xs text-neutral-400 mt-3">
                Tap a video below to select it, then request it in chat.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  type="button"
                  onClick={handlePlayPlaylistFirst}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-cta text-primary rounded py-2 px-3 text-sm font-semibold"
                >
                  <BiPlay />
                  Play first
                </button>
                <button
                  type="button"
                  onClick={handleAddPlaylistToQueue}
                  disabled={playlistAdding}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-neutral-700 hover:bg-neutral-600 rounded py-2 px-3 text-sm font-semibold"
                >
                  {playlistAdding ? (
                    <Spinner className="w-4 h-4" />
                  ) : (
                    <BiSolidAddToQueue />
                  )}
                  {playlistAdding ? "Adding..." : "Add all"}
                </button>
              </div>
            )}
          </div>
        )}

        {showVideoList && (
          <div className="mt-4 space-y-2">
            {results.map((video) => {
              const selected = preview?.track_id === video.videoId;
              const info = [video.duration, video.views]
                .filter(Boolean)
                .join(" • ");
              return (
                <button
                  key={video.videoId}
                  type="button"
                  onClick={() => handleSelectResult(video)}
                  className={`w-full flex gap-2 p-2 rounded border text-left ${
                    selected
                      ? "border-cta bg-neutral-800"
                      : "border-neutral-800 hover:bg-neutral-800/60"
                  }`}
                >
                  <img
                    src={video.thumbnail}
                    alt=""
                    className="w-28 aspect-video rounded object-cover bg-neutral-900 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium line-clamp-2">
                      {decodeHtml(video.title)}
                    </p>
                    {video.channel && (
                      <p className="text-xs text-neutral-400 mt-1 truncate">
                        {video.channel}
                      </p>
                    )}
                    {info && (
                      <p className="text-xs text-neutral-500 mt-0.5">{info}</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
        {mode === "search" &&
          hasSearched &&
          !searchLoading &&
          results.length === 0 &&
          !searchError && (
            <p className="text-sm text-neutral-400 text-center py-6">
              No videos found. Try another search.
            </p>
          )}
        {mode === "search" && results.length > 0 && nextToken && (
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="w-full mt-3 py-2 rounded bg-neutral-800 hover:bg-neutral-700 text-sm font-semibold"
          >
            {loadingMore ? "Loading more..." : "Load more videos"}
          </button>
        )}
      </div>
    </div>
  );
};

export default SearchMusic;
