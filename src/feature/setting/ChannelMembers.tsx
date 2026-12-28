import React from "react";
import useAuth from "context/AuthContext";
import useChannel from "context/ChannelContext";
import useUser from "context/UserContext";
import MemberSettings from "./MemberSettings";
import useMember from "context/MemberContext";
import { Avatar } from "components/Avatar";
import {
  getMemberColor,
  memberColorStyle,
  ROLE_BADGE_CLASSES,
} from "helpers/memberColor";

const ROLE_LABELS: Record<string, string> = {
  creator: "Creator",
  admin: "Admin",
  member: "Member",
};

const ChannelMembers = () => {
  const { selectedChannel, channels } = useChannel();
  const { users } = useUser();
  const { members } = useMember();
  const { userId: authUserId } = useAuth();
  const channel = channels[selectedChannel];

  const renderMembers = () => {
    return Object.values<any>(members)
      .filter((member) => {
        return member.channel_id === selectedChannel;
      })
      .sort((a, b) => Number(a.id) - Number(b.id))
      .map(({ user_id, role }, index) => {
        const color = getMemberColor(user_id, index);
        return (
          <div key={user_id} className="flex items-center my-2.5">
            <Avatar
              src={users[user_id]?.avatar}
              name={users[user_id]?.name}
              color={color}
              showListening={(channel.presence || []).some(
                (item) => item.user_id === user_id && item.isListening
              )}
              className="w-11 sm:w-12"
            />
            <div className="ml-2 min-w-0 flex flex-col items-start gap-0.5">
              <p
                className="text-lg truncate max-w-[10rem] sm:max-w-[13rem] font-semibold member-color"
                style={memberColorStyle(color)}
              >
                {users[user_id]?.name}
                {user_id === authUserId ? " (You)" : ""}
              </p>
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                  ROLE_BADGE_CLASSES[role] || ROLE_BADGE_CLASSES.member
                }`}
                title={
                  role === "creator"
                    ? "Channel owner and admin"
                    : role === "admin"
                    ? "Channel admin"
                    : "Regular member"
                }
              >
                {ROLE_LABELS[role] || "Member"}
              </span>
            </div>
            <MemberSettings userId={user_id} />
          </div>
        );
      });
  };

  return (
    <div className="my-11">
      <h2 className="text-2xl font-semibold">Members</h2>
      <div className="mt-3.5">{renderMembers()}</div>
    </div>
  );
};

export default ChannelMembers;
