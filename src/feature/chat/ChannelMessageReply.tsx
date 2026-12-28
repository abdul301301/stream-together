import { decodeHtml, getStreamThumbnail } from "helpers";
import ChannelMessageReplyImage from "./ChannelMessageReplyImage";
import ImageBlob from "components/ImageBlob";
import { BiVideo } from "react-icons/bi";
import { memberColorStyle } from "helpers/memberColor";

export default function ChannelMessageReply({
  message: { replied_message, users: user },
  color = null,
}: any) {
  if (!replied_message) return null;

  const replyDeleted = Boolean(replied_message.is_deleted);
  const replyAttachment = replied_message.attachments?.[0];
  const replyAuthor = replied_message.users?.name || user?.name || "";
  const replyThumbnail =
    !replyDeleted && replied_message.message_type === "track"
      ? getStreamThumbnail(
          replied_message.content.track_id,
          replied_message.content
        )
      : null;

  const replyText = replyDeleted
    ? "This message was deleted"
    : replied_message.message_type === "text"
    ? replied_message.content.body
    : replied_message.message_type === "track"
    ? decodeHtml(replied_message.content.title)
    : replied_message.message_type === "image"
    ? replied_message.content.body || "Photo"
    : replied_message.message_type === "file"
    ? replied_message.content.body ||
      replied_message.content.files?.[0]?.name ||
      "File"
    : null;

  return (
    <div className="border-l-4 border-cta bg-black/25 rounded p-1.5 flex gap-2 items-center min-w-0">
      {!replyDeleted && replied_message.message_type === "track" &&
        (replyThumbnail ? (
          <div className="w-10 h-10 shrink-0 rounded overflow-hidden">
            <img
              className="w-full h-full object-cover"
              src={replyThumbnail}
              alt=""
            />
          </div>
        ) : (
          <div className="w-10 h-10 shrink-0 bg-neutral-800 rounded flex items-center justify-center">
            <BiVideo />
          </div>
        ))}
      {!replyDeleted &&
        replied_message.message_type === "image" &&
        replyAttachment && (
          <div className="w-10 h-10 shrink-0 rounded overflow-hidden">
            {replyAttachment.url ? (
              <ChannelMessageReplyImage image={replyAttachment} />
            ) : (
              <ImageBlob blob={replyAttachment} />
            )}
          </div>
        )}
      <div className="text-sm min-w-0" style={color ? memberColorStyle(color) : undefined}>
        <p
          className={`font-semibold text-xs ${
            color ? "member-color" : "text-cta"
          }`}
        >
          {replyAuthor}
        </p>
        <p
          className={`truncate ${
            replyDeleted ? "italic opacity-60" : "opacity-90"
          }`}
        >
          {replyText}
        </p>
      </div>
    </div>
  );
}
