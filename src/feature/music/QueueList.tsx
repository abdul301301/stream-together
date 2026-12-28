import useChannel from "context/ChannelContext";
import useTrack from "context/TrackContext";
import {
  closestCenter,
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import QueueListItem from "./QueueListItem";
import { useEffect, useState } from "react";
import { moveTrack, updateTrackMetadata } from "db/api";
import useAuth from "context/AuthContext";
import useMember from "context/MemberContext";
import { sendRoomEvent } from "helpers/realtime";

export default function QueueList() {
  const { tracks } = useTrack();
  const { selectedChannel, channels, player } = useChannel();
  const { userId } = useAuth();
  const { members } = useMember();
  const [activeId, setActiveId] = useState<any>("");
  const channel = channels[selectedChannel];
  const role =
    Object.values<any>(members).find(
      (member) => member.user_id === userId && member.channel_id === selectedChannel
    )?.role || "member";
  const canControl = role === "creator" || role === "admin";
  const channelTracks = Object.values<any>(tracks[selectedChannel] || {});
  const playingTrack = tracks[selectedChannel]?.[channel.track_id];

  useEffect(() => {
    if (!playingTrack || playingTrack.metadata?.title || !canControl) return;
    const data = player.current?.getVideoData?.();
    if (data?.title) {
      updateTrackMetadata(
        playingTrack.id,
        {
          ...playingTrack.metadata,
          title: data.title,
        },
        userId
      ).catch(() => {});
    }
  }, [playingTrack, player, canControl, userId]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        distance: 5,
        delay: 250,
        tolerance: 5,
      },
    })
  );

  const handleDragStart = (e) => {
    setActiveId(e.active.id);
  };

  const handleDragEnd = async (e) => {
    setActiveId("");

    if (canControl && e.over?.id) {
      const { position } = tracks[selectedChannel][e.over.id];
      try {
        await moveTrack({
          trackId: e.active.id,
          newPosition: position,
          actorId: userId,
        });
        sendRoomEvent(selectedChannel, userId, "tracks:update", {
          channelId: selectedChannel,
        });
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error("Failed to reorder queue", error);
      }
    }
  };

  const currentPosition =
    tracks[selectedChannel]?.[channel.track_id]?.position ?? 0;

  const upcoming = channelTracks
    .sort((a, b) => a.position - b.position)
    .filter((track) => track.position >= currentPosition);

  return (
    <>
      <h2 className="text-2xl font-semibold p-5">Up Next</h2>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          strategy={verticalListSortingStrategy}
          items={upcoming.map((track) => track.id)}
        >
          <ul className="overflow-y-auto select-none">
            {upcoming.map((track) => (
              <QueueListItem key={track.id} track={track} channel={channel} />
            ))}
          </ul>
        </SortableContext>
        <DragOverlay dropAnimation={null}>
          {activeId && (
            <QueueListItem
              track={tracks[selectedChannel][activeId]}
              channel={channel}
              isOverlay
            />
          )}
        </DragOverlay>
      </DndContext>
    </>
  );
}
