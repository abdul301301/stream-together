import React from "react";
import useRightSidebar from "context/RightSidebarContext";
import useMessage from "context/MessageContext";
import useChannel from "context/ChannelContext";
import useMember from "context/MemberContext";
import useAuth from "context/AuthContext";
import Player from "./Player";
import SongFeedback from "./SongFeedback";
import { BiMessageDetail, BiX } from "react-icons/bi";
import QueueList from "./QueueList";

const LOOP_OPTIONS = [
  { value: "off", label: "Off", title: "Stop after the last video" },
  { value: "one", label: "One", title: "Repeat the current video" },
  { value: "all", label: "All", title: "Repeat the whole queue" },
];

const MusicSettings = () => {
  const { rightSidebar, setRightSidebar } = useRightSidebar();
  const { hasUnreadMessages } = useMessage();
  const { selectedChannel, channels, setLoopMode } = useChannel();
  const { members } = useMember();
  const { userId } = useAuth();
  const channel = channels[selectedChannel];
  const loopMode = channel?.loop_mode || "off";
  const role =
    Object.values<any>(members).find(
      (member) =>
        member.user_id === userId && member.channel_id === selectedChannel
    )?.role || "member";
  const canControl = role === "creator" || role === "admin";

  return (
    <div
      className={`${
        rightSidebar === "player" ? "" : "hidden"
      } w-full sm:border-l sm:border-neutral-700 sm:w-[37%] sm:min-w-[200px] sm:max-w-sm 
        flex flex-col min-h-0`}
    >
      <div className="p-4 sm:p-5">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">Now Streaming</h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setRightSidebar("")}
              className="relative sm:hidden"
              aria-label="Back to chat"
            >
              <BiMessageDetail className="text-2xl" />
              {hasUnreadMessages && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-red-500 rounded-full" />
              )}
            </button>
            <button type="button" onClick={() => setRightSidebar("")}>
              <BiX className="text-3xl" />
            </button>
          </div>
        </div>
      </div>
      <Player />
      <SongFeedback />
      <div className="flex items-center gap-2 border-b border-neutral-700 px-4 sm:px-5 py-2 text-xs">
        <span className="font-semibold uppercase tracking-wide text-neutral-500">
          Loop
        </span>
        <div className="flex overflow-hidden rounded-md border border-neutral-700">
          {LOOP_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              title={
                canControl
                  ? option.title
                  : "Only channel creators and admins can change loop mode"
              }
              disabled={!canControl || loopMode === option.value}
              onClick={() => setLoopMode(option.value)}
              className={`px-2.5 py-1 font-semibold transition disabled:cursor-not-allowed ${
                loopMode === option.value
                  ? "bg-cta text-primary"
                  : "text-neutral-300 enabled:hover:bg-neutral-700"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        {!canControl && (
          <span className="ml-auto text-[11px] text-neutral-500">
            Admin only
          </span>
        )}
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto">
        {rightSidebar === "player" && <QueueList />}
      </div>
    </div>
  );
};

export default MusicSettings;
