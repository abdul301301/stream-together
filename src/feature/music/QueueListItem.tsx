import { useSortable } from "@dnd-kit/sortable";
import SoundWaveAnimated from "assets/SoundWaveAnimated";
import useAuth from "context/AuthContext";
import useMember from "context/MemberContext";
import { getStreamThumbnail, decodeHtml } from "helpers";
import { BiPlay, BiTrash, BiVideo } from "react-icons/bi";
import { overrideTailwindClasses } from "tailwind-override";
import { deleteTrackFromQueue, playQueuedTrack } from "db/api";

export default function QueueListItem({ track, channel, isOverlay }: any) {
  const { members } = useMember();
  const { userId } = useAuth();
  const { role } =
    Object.values<any>(members).find(
      (member) => member.channel_id === channel.id && member.user_id === userId
    ) || {};
  const isPlayingTrack = track.id === channel.track_id;

  const sortable = useSortable({
    id: track.id,
    disabled: isPlayingTrack,
  });

  const handleRemoveTrackFromQueue = async (track) => {
    await deleteTrackFromQueue({
      trackId: track.id,
      playlistId: track.playlist_id,
    });
  };

  const playTrack = async (id) => {
    await playQueuedTrack({ channelId: channel.id, trackId: id });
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
          role !== "member" && (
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
