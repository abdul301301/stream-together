import { useSortable } from "@dnd-kit/sortable";
import SoundWaveAnimated from "assets/SoundWaveAnimated";
import useAuth from "context/AuthContext";
import useMember from "context/MemberContext";
import { getStreamThumbnail, decodeHtml } from "helpers";
import { BiPlay, BiTrash, BiVideo } from "react-icons/bi";
import { overrideTailwindClasses } from "tailwind-override";
import { deleteTrackFromQueue, playQueuedTrack } from "db/api";
import useChannel from "context/ChannelContext";
import { sendRoomEvent } from "helpers/realtime";

export default function QueueListItem({ track, channel, isOverlay }: any) {
  const { members } = useMember();
  const { userId } = useAuth();
  const { updateChannel } = useChannel();
  const { role } =
    Object.values<any>(members).find(
      (member) => member.channel_id === channel.id && member.user_id === userId
    ) || {};
  const canControl = role === "creator" || role === "admin";
  const isPlayingTrack = track.id === channel.track_id;

  const sortable = useSortable({
    id: track.id,
    disabled: !canControl || isPlayingTrack,
  });

  const handleRemoveTrackFromQueue = async (track) => {
    try {
      await deleteTrackFromQueue({
        trackId: track.id,
        playlistId: track.playlist_id,
        actorId: userId,
      });
      sendRoomEvent(channel.id, userId, "tracks:update", {
        channelId: channel.id,
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to remove track from queue", error);
    }
  };

  const playTrack = async (id) => {
    try {
      const updated = await playQueuedTrack({
        channelId: channel.id,
        trackId: id,
        actorId: userId,
      });
      if (updated) {
        updateChannel(updated);
      }
      sendRoomEvent(channel.id, userId, "channel:update", {
        channelId: channel.id,
      });
      sendRoomEvent(channel.id, userId, "tracks:update", {
        channelId: channel.id,
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to play queued track", error);
    }
  };

  const isBottom = sortable.overIndex > sortable.activeIndex;
  const indicatorStyles = `after:w-full after:h-[2px] after:absolute after:right-0 after:bg-cta`;
  const thumbnail = getStreamThumbnail(track.track_id, track.metadata);

  return (
    <li
      {...sortable.listeners}
      {...sortable.attributes}
      ref={!isPlayingTrack ? sortable.setNodeRef : undefined}
      className={overrideTailwindClasses(`${isOverlay ? "opacity-40" : ""} ${
        isPlayingTrack ? "bg-neutral-700" : ""
      } flex items-center gap-2 p-4 border-b-[1px] border-neutral-700 first-of-type:border-t-[1px] relative touch-none
      ${
        sortable.isOver
          ? isBottom
            ? ` ${indicatorStyles} after:bottom-0`
            : ` ${indicatorStyles} after:top-0`
          : ""
      }
      `)}
    >
      {thumbnail ? (
        <img src={thumbnail} className="w-12" alt="stream thumbnail" />
      ) : (
        <div className="w-12 h-9 shrink-0 bg-neutral-800 flex items-center justify-center text-xl">
          <BiVideo />
        </div>
      )}
      <p className="line-clamp-2">
        {decodeHtml(track.metadata?.title) || "untitled"}
      </p>
      <div className="ml-auto flex gap-2 text-2xl sm:text-xl">
        {track.id !== channel.track_id ? (
          canControl && (
            <>
              <button type="button" onClick={() => playTrack(track.id)}>
                <BiPlay />
              </button>
              <button
                type="button"
                onClick={() => handleRemoveTrackFromQueue(track)}
              >
                <BiTrash />
              </button>
            </>
          )
        ) : (
          <SoundWaveAnimated />
        )}
      </div>
    </li>
  );
}
