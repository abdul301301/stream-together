import React, { useState } from "react";
import useAuth from "context/AuthContext";
import useChannel from "context/ChannelContext";
import useMember from "context/MemberContext";
import useMessage from "context/MessageContext";
import useUser from "context/UserContext";
import ChannelMessageMore from "./ChannelMessageMore";
import ReactionPicker from "./ReactionPicker";
import ReactionDetails from "./ReactionDetails";
import ChannelMessageImage from "./ChannelMessageImage";
import ImageBlob from "components/ImageBlob";
import ChannelMessageReply from "./ChannelMessageReply";
import { Avatar } from "components/Avatar";
import {
  BiCheckDouble,
  BiFile,
  BiPlay,
  BiSmile,
  BiSolidTime,
  BiVideo,
} from "react-icons/bi";
import { decodeHtml, formatMessageTime, getStreamThumbnail } from "helpers";
import {
  getChannelMemberColor,
  memberColorStyle,
} from "helpers/memberColor";

const ChannelMessage = ({ message }: any) => {
  const { userId } = useAuth();
  const { updateTrack, selectedChannel, channels } = useChannel();
  const { members } = useMember();
  const { users } = useUser();
  const { toggleReaction } = useMessage();
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [showReactionDetails, setShowReactionDetails] = useState(false);
  const {
    created_at,
    users: rawUser,
    content,
    message_type,
    attachments,
    reactions,
  } = message;
  const user = rawUser || { id: null, name: "Unknown", avatar: "" };
  const senderColor = getChannelMemberColor(
    members,
    selectedChannel,
    user.id
  );
  const replyAuthorColor = message.replied_message?.users?.id
    ? getChannelMemberColor(
        members,
        selectedChannel,
        message.replied_message.users.id
      )
    : null;
  const channel = channels[selectedChannel];
  const isListening = (channel?.presence || []).some(
    (item) => item.user_id === user.id && item.isListening
  );
  const { role } =
    Object.values<any>(members).find(
      (member) =>
        member.channel_id === selectedChannel && member.user_id === userId
    ) || {};

  const getMessageTime = () => {
    if (!created_at) return <BiSolidTime className="inline-block" />;
    return formatMessageTime(created_at);
  };

  const messageContent = (() => {
    if (message.is_deleted) {
      return <p className="italic opacity-60 text-sm">This message was deleted</p>;
    }
    if (message_type === "track") {
      const thumbnail = getStreamThumbnail(content.track_id, content);
      return (
        <div className="flex items-center pt-2">
          {thumbnail ? (
            <img
              className="w-14 md:w-20 rounded"
              src={thumbnail}
              alt="stream thumbnail"
            />
          ) : (
            <div className="w-14 md:w-20 aspect-video bg-black/30 rounded flex items-center justify-center text-2xl shrink-0">
              <BiVideo />
            </div>
          )}
          <p className="mx-3">{decodeHtml(content.title)}</p>
          {(role === "creator" || role === "admin") && (
            <button
              onClick={() =>
                updateTrack(content.track_id, {
                  title: content.title,
                  provider: content.provider,
                  url: content.url,
                  thumbnail: content.thumbnail,
                })
              }
              className="ml-auto text-4xl mr-4 cursor-pointer p-2"
            >
              <BiPlay />
            </button>
          )}
        </div>
      );
    } else if (message_type === "text") {
      return <p className="whitespace-pre-wrap break-words">{content.body}</p>;
    } else if (message_type === "image" && !message.is_deleted) {
      return (
        <div className="overflow-hidden max-w-[15rem]">
          <div className="flex flex-col gap-2">
            {attachments.map((image) => (
              <div
                key={image.id || image.name}
                className="cursor-pointer w-60 h-60 rounded overflow-hidden"
              >
                {image.url ? (
                  <ChannelMessageImage key={image.id} image={image} />
                ) : (
                  <ImageBlob key={image.name} blob={image} />
                )}
              </div>
            ))}
          </div>
          {content?.body && <p className="whitespace-pre-wrap break-words">{content.body}</p>}
        </div>
      );
    } else if (message_type === "file" && !message.is_deleted) {
      const fileInfo = content?.files || [];
      return (
        <div className="max-w-[15rem] space-y-2">
          {attachments.map((file, index) => {
            const info = fileInfo[index] || {};
            const name = info.name || file.name || `File ${index + 1}`;
            const size = info.size || file.size;
            const sizeLabel = size
              ? `${Math.max(1, Math.round(size / 1024))} KB`
              : "";
            const card = (
              <>
                <span className="w-9 h-9 rounded bg-black/30 flex items-center justify-center text-xl shrink-0">
                  <BiFile />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm truncate">{name}</span>
                  {sizeLabel && (
                    <span className="block text-[11px] text-neutral-400">
                      {sizeLabel}
                    </span>
                  )}
                </span>
              </>
            );
            return file.url ? (
              <a
                key={file.id || `${name}-${index}`}
                href={file.url}
                download={name}
                title={`Download ${name}`}
                className="flex items-center gap-2 bg-black/25 hover:bg-black/40 rounded p-2"
              >
                {card}
              </a>
            ) : (
              <div
                key={`${name}-${index}`}
                className="flex items-center gap-2 bg-black/25 rounded p-2"
              >
                {card}
              </div>
            );
          })}
          {content?.body && (
            <p className="whitespace-pre-wrap break-words">{content.body}</p>
          )}
        </div>
      );
    }
    return null;
  })();

  const isOwn = userId === user.id;
  const canReact = Boolean(!message.is_deleted && message.id);
  const reactionGroups = (reactions || []).reduce((acc, reaction) => {
    const found = acc.find((group) => group.emoji === reaction.emoji);
    if (found) {
      found.count += 1;
      if (reaction.user_id === userId) found.mine = true;
    } else {
      acc.push({
        emoji: reaction.emoji,
        count: 1,
        mine: reaction.user_id === userId,
      });
    }
    return acc;
  }, []);

  const actions = (
    <div className="flex flex-col items-center gap-1 relative">
      <ChannelMessageMore message={message} />
      {canReact && (
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowReactionPicker((v) => !v)}
            className="p-1 text-lg opacity-60 hover:opacity-100"
            title="React"
            aria-label="React to message"
          >
            <BiSmile />
          </button>
          {showReactionPicker && (
            <ReactionPicker
              align={isOwn ? "right" : "left"}
              onSelect={(emoji) => toggleReaction(message.id, emoji)}
              onClose={() => setShowReactionPicker(false)}
            />
          )}
        </div>
      )}
    </div>
  );

  const reactionsRow =
    reactionGroups.length > 0 ? (
      <div
        className={`flex flex-wrap gap-1 mt-1 ${
          isOwn ? "justify-end" : "justify-start"
        }`}
      >
        {reactionGroups.map((group) => (
          <button
            key={group.emoji}
            type="button"
            onClick={() => setShowReactionDetails(true)}
            className={`flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full bg-black/30 border hover:bg-black/45 ${
              group.mine ? "border-cta" : "border-transparent"
            }`}
            title="See who reacted"
          >
            <span className="text-sm">{group.emoji}</span>
            {group.count > 1 && <span>{group.count}</span>}
          </button>
        ))}
      </div>
    ) : null;

  const reactionDetails = showReactionDetails ? (
    <ReactionDetails
      reactions={reactions || []}
      users={users}
      members={members}
      channelId={selectedChannel}
      currentUserId={userId}
      onClose={() => setShowReactionDetails(false)}
      onRemove={(emoji) => {
        toggleReaction(message.id, emoji);
        setShowReactionDetails(false);
      }}
    />
  ) : null;

  if (isOwn) {
    return (
      <>
      <div className="flex flex-row-reverse items-center ml-auto my-1 min-w-[100px] max-w-[90%] md:max-w-[80%]">
        <div className="bg-[#005c4b] text-secondary rounded-lg rounded-tr-none p-2 ml-2 min-w-[150px] shadow">
          {message.replied_message && (
            <div className="mb-1">
              <ChannelMessageReply
                message={message}
                color={replyAuthorColor}
              />
            </div>
          )}
          <div className="text-secondary">{messageContent}</div>
          <p className="text-[11px] text-neutral-300/80 mt-1 -mb-1 text-right flex items-center justify-end gap-1">
            {message.failed ? (
              <span className="text-red-300">Not sent</span>
            ) : (
              <>
                {getMessageTime()}
                <BiCheckDouble className="text-base text-cyan-300" />
              </>
            )}
          </p>
          {reactionsRow}
        </div>
        {actions}
      </div>
      {reactionDetails}
      </>
    );
  } else {
    return (
      <>
      <div className="flex items-start my-1 max-w-[90%] md:max-w-[80%]">
        <Avatar
          src={user.avatar}
          name={user.name}
          color={senderColor}
          showListening={isListening}
        />
        <div className="flex items-center">
          <div className="bg-[#202c33] text-secondary rounded-lg rounded-tl-none p-2 mx-2 min-w-[200px] shadow">
            <h6
              className="text-sm font-semibold member-color"
              style={memberColorStyle(senderColor)}
            >
              {user.name}
            </h6>
            {message.replied_message && (
              <div className="my-1">
                <ChannelMessageReply
                  message={message}
                  color={replyAuthorColor}
                />
              </div>
            )}
            {messageContent}
            <p className="text-[11px] text-neutral-400 mt-1 -mb-1 text-right">
              {getMessageTime()}
            </p>
            {reactionsRow}
          </div>
          {actions}
        </div>
      </div>
      {reactionDetails}
      </>
    );
  }
};
export default ChannelMessage;
