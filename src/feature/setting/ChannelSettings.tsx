import React from "react";
import useAuth from "context/AuthContext";
import useChannel from "context/ChannelContext";
import ChannelAddMember from "./ChannelAddMember";
import ChannelInfo from "./ChannelInfo";
import ChannelMembers from "./ChannelMembers";
import useMember from "context/MemberContext";
import ChannelInviteLink from "./ChannelInviteLink";

const ChannelSettings = () => {
  const { selectedChannel } = useChannel();
  const { userId } = useAuth();
  const { members } = useMember();
  const { role } =
    Object.values<any>(members).find(
      (member) =>
        member.user_id === userId && member.channel_id === selectedChannel
    ) || {};

  return (
    <div className="w-full sm:border-l sm:border-neutral-700 sm:w-[37%] sm:min-w-[200px] sm:max-w-sm px-5 py-3 overflow-auto">
      <ChannelInfo {...{ role }} />
      {(role === "creator" || role === "admin") && (
        <>
          <ChannelInviteLink className="my-11" />
          <ChannelAddMember />
        </>
      )}
      <div className="mt-6 rounded-lg border border-neutral-800 bg-neutral-900/40 p-3 text-xs leading-relaxed text-neutral-400">
        <p>
          <span className="font-semibold text-secondary">Creator</span> controls
          playback, queue, invites, can promote or demote admins, and delete
          the channel.
        </p>
        <p className="mt-1">
          <span className="font-semibold text-secondary">Admins</span> can
          control playback, search and queue videos, edit the channel name,
          invite members, and remove regular members.
        </p>
        <p className="mt-1">
          <span className="font-semibold text-secondary">Members</span> can
          chat, react to messages and videos, rate and react to the current
          song, and request videos in chat.
        </p>
      </div>
      <ChannelMembers />
    </div>
  );
};

export default ChannelSettings;
