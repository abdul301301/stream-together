import React from "react";
import useAuth from "context/AuthContext";
import useChannel from "context/ChannelContext";
import useMember from "context/MemberContext";
import ChannelMessageMore from "./ChannelMessageMore";
import ChannelMessageImage from "./ChannelMessageImage";
import ImageBlob from "components/ImageBlob";
import ChannelMessageReply from "./ChannelMessageReply";
import { Avatar } from "components/Avatar";
import { BiCheckDouble, BiPlay, BiSolidTime, BiVideo } from "react-icons/bi";
import { decodeHtml, getStreamThumbnail } from "helpers";

const ChannelMessage = ({ message }) => {
  const { userId } = useAuth();
  const { updateTrack, selectedChannel, channels } = useChannel();
  const { members } = useMember();
  const {
    created_at,
    users: rawUser,
    content,
    message_type,
    attachments,
  } = message;
  const user = rawUser || { id: null, name: "Unknown", avatar: "" };
  const channel = channels[selectedChannel];
  const isListening = (channel?.presence || []).some(
    (item) => item.user_id === user.id && item.isListening
  );
  const { role } =
    Object.values(members).find(
      (member) =>
        member.channel_id === selectedChannel && member.user_id === userId
    ) || {};

  const getMessageTime = () => {
    if (!created_at) return <BiSolidTime className="inline-block" />;
    const time = new Date(created_at);
    const hour = time.getHours().toString();
    const minute = time.getMinutes().toString();
    return `${hour.length === 1 ? "0" : ""}${hour}:${
      minute.length === 1 ? "0" : ""
    }${minute}`;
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
          {role !== "member" && (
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
    }
    return null;
  })();

  if (userId === user.id) {
    return (
      <div className="flex flex-row-reverse items-center ml-auto my-1 min-w-[100px] max-w-[90%] md:max-w-[80%]">
        <div className="bg-[#005c4b] text-secondary rounded-lg rounded-tr-none p-2 ml-2 min-w-[150px] shadow">
          {message.replied_message && (
            <div className="mb-1">
              <ChannelMessageReply message={message} />
            </div>
          )}
          <div className="text-secondary">{messageContent}</div>
          <p className="text-[11px] text-neutral-300/80 mt-1 -mb-1 text-right flex items-center justify-end gap-1">
            {getMessageTime()}
            <BiCheckDouble className="text-base text-cyan-300" />
          </p>
        </div>
        <ChannelMessageMore message={message} />
      </div>
    );
  } else {
    return (
      <div className="flex items-start my-1 max-w-[90%] md:max-w-[80%]">
        <Avatar src={user.avatar} showListening={isListening} />
        <div className="flex items-center">
          <div className="bg-[#202c33] text-secondary rounded-lg rounded-tl-none p-2 mx-2 min-w-[200px] shadow">
            <h6 className="text-sm font-semibold text-cta">{user.name}</h6>
            {message.replied_message && (
              <div className="my-1">
                <ChannelMessageReply message={message} />
              </div>
            )}
            {messageContent}
            <p className="text-[11px] text-neutral-400 mt-1 -mb-1 text-right">
              {getMessageTime()}
            </p>
          </div>
          <ChannelMessageMore message={message} />
        </div>
      </div>
    );
  }
};
export default ChannelMessage;
