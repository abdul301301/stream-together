import React, { useEffect, useRef, useState } from "react";
import { BiSolidStar, BiStar } from "react-icons/bi";
import useAuth from "context/AuthContext";
import useChannel from "context/ChannelContext";
import useMember from "context/MemberContext";
import useTrack from "context/TrackContext";
import { fetchSongFeedback, setSongRating, setSongReaction } from "db/api";
import { getStreamProvider } from "helpers";
import { sendRoomEvent, subscribeRoom } from "helpers/realtime";
import SongFeedbackDetails from "./SongFeedbackDetails";

const SONG_REACTIONS = ["❤️", "🔥", "😂", "👏", "😮", "🙌"];

const emptyFeedback = () => ({
  averageRating: 0,
  ratingCount: 0,
  reactions: [],
  members: [],
  myRating: null,
  myReaction: null,
});

const SongFeedback = () => {
  const { userId } = useAuth();
  const { selectedChannel, channels } = useChannel();
  const { members } = useMember();
  const { tracks } = useTrack();
  const [feedback, setFeedback] = useState<any>(emptyFeedback);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [showDetails, setShowDetails] = useState(false);
  const songKeyRef = useRef("");

  const channel = channels[selectedChannel];
  const track = tracks[selectedChannel]?.[channel?.track_id];
  const trackId = track?.track_id;
  const provider = trackId ? getStreamProvider(trackId, track?.metadata) : "";
  const songKey = trackId ? `${provider || "stream"}:${trackId}` : "";
  songKeyRef.current = songKey;

  const membership = Object.values<any>(members).find(
    (member) =>
      member.channel_id === selectedChannel && member.user_id === userId
  );
  const isMember = Boolean(membership);

  useEffect(() => {
    let cancelled = false;
    setError("");
    setShowDetails(false);
    setFeedback(emptyFeedback());
    if (!selectedChannel || !songKey || !userId) return;
    fetchSongFeedback({ channelId: selectedChannel, songKey, userId })
      .then((data) => {
        if (!cancelled && data) setFeedback(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Could not load song reactions");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedChannel, songKey, userId]);

  useEffect(() => {
    if (!selectedChannel || !userId) return;
    const unsubscribe = subscribeRoom(selectedChannel, userId, (event, payload) => {
      if (event !== "song:feedback") return;
      const key = songKeyRef.current;
      if (!key) return;
      if (payload?.songKey && payload.songKey !== key) return;
      fetchSongFeedback({ channelId: selectedChannel, songKey: key, userId })
        .then((data) => {
          if (data && songKeyRef.current === key) setFeedback(data);
        })
        .catch(() => {});
    });
    return unsubscribe;
  }, [selectedChannel, userId]);

  if (!trackId || !songKey) return null;

  const reactionCounts: Record<string, number> = {};
  (feedback.reactions || []).forEach((item: any) => {
    reactionCounts[item.emoji] = item.count;
  });

  const handleRate = async (star: number) => {
    if (!isMember || !songKey || busy) return;
    const nextRating = feedback.myRating === star ? null : star;
    setBusy(`rate-${star}`);
    setError("");
    try {
      const updated = await setSongRating({
        channelId: selectedChannel,
        songKey,
        userId,
        rating: nextRating,
      });
      if (updated) setFeedback(updated);
      sendRoomEvent(selectedChannel, userId, "song:feedback", {
        channelId: selectedChannel,
        songKey,
      });
    } catch (err) {
      setError(err.message || "Could not save rating");
    } finally {
      setBusy("");
    }
  };

  const handleReact = async (emoji: string) => {
    if (!isMember || !songKey || busy) return;
    const nextReaction = feedback.myReaction === emoji ? null : emoji;
    setBusy(`react-${emoji}`);
    setError("");
    try {
      const updated = await setSongReaction({
        channelId: selectedChannel,
        songKey,
        userId,
        emoji: nextReaction,
      });
      if (updated) setFeedback(updated);
      sendRoomEvent(selectedChannel, userId, "song:feedback", {
        channelId: selectedChannel,
        songKey,
      });
    } catch (err) {
      setError(err.message || "Could not save reaction");
    } finally {
      setBusy("");
    }
  };

  const disabled = !isMember || Boolean(busy);

  return (
    <div className="border-b border-neutral-700 px-4 sm:px-5 py-2.5 text-xs">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-semibold uppercase tracking-wide text-neutral-500">
          Rate
        </span>
        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((star) => {
            const active = Number(feedback.myRating) >= star;
            const Icon = active ? BiSolidStar : BiStar;
            return (
              <button
                key={star}
                type="button"
                disabled={disabled}
                onClick={() => handleRate(star)}
                title={
                  isMember
                    ? `${star} star${star > 1 ? "s" : ""}`
                    : "Join the channel to rate songs"
                }
                aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                className={`text-base leading-none transition disabled:cursor-not-allowed ${
                  active
                    ? "text-amber-400"
                    : "text-neutral-500 enabled:hover:text-amber-300"
                } ${busy === `rate-${star}` ? "animate-pulse" : ""}`}
              >
                <Icon />
              </button>
            );
          })}
        </div>
        <span className="text-neutral-400">
          {feedback.ratingCount > 0
            ? `${Number(feedback.averageRating).toFixed(1)} (${feedback.ratingCount})`
            : "No ratings yet"}
        </span>
        {feedback.myRating && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => handleRate(Number(feedback.myRating))}
            className="text-[11px] font-semibold text-neutral-400 underline decoration-dotted underline-offset-2 hover:text-red-300 disabled:cursor-not-allowed"
          >
            Clear rating
          </button>
        )}
      </div>
      <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
        {SONG_REACTIONS.map((emoji) => {
          const active = feedback.myReaction === emoji;
          const count = reactionCounts[emoji] || 0;
          return (
            <button
              key={emoji}
              type="button"
              disabled={disabled}
              onClick={() => handleReact(emoji)}
              title={
                isMember
                  ? active
                    ? "Remove your reaction"
                    : `React with ${emoji}`
                  : "Join the channel to react to songs"
              }
              aria-label={
                active ? `Remove ${emoji} reaction` : `React with ${emoji}`
              }
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 transition disabled:cursor-not-allowed ${
                active
                  ? "border-cta bg-neutral-800 text-cta"
                  : "border-neutral-700 text-neutral-300 enabled:hover:bg-neutral-800"
              } ${busy === `react-${emoji}` ? "animate-pulse" : ""}`}
            >
              <span className="text-sm leading-none">{emoji}</span>
              {count > 0 && (
                <span className="text-[10px] font-semibold leading-none">
                  {count}
                </span>
              )}
            </button>
          );
        })}
        {feedback.myReaction && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => handleReact(feedback.myReaction)}
            className="text-[11px] font-semibold text-neutral-400 underline decoration-dotted underline-offset-2 hover:text-red-300 disabled:cursor-not-allowed"
          >
            Remove reaction
          </button>
        )}
        {(feedback.members || []).length > 0 && (
          <button
            type="button"
            onClick={() => setShowDetails(true)}
            className="ml-auto text-[11px] font-semibold text-cta hover:underline"
          >
            View all ({feedback.members.length})
          </button>
        )}
        {!isMember && (
          <span className="ml-auto text-[11px] text-neutral-500">
            Join the channel to rate
          </span>
        )}
      </div>
      {error && <p className="mt-1 text-[11px] text-red-400">{error}</p>}
      {showDetails && (
        <SongFeedbackDetails
          members={feedback.members || []}
          currentUserId={userId}
          songTitle={track?.metadata?.title || ""}
          onClose={() => setShowDetails(false)}
        />
      )}
    </div>
  );
};

export default SongFeedback;
