import React, { useEffect, useMemo } from "react";
import MessageBanner from "components/MessageBanner";
import useMessage from "context/MessageContext";
import { BiFile } from "react-icons/bi";

export default function ChannelMessageInputAttachments() {
  const { attachments, setAttachments } = useMessage();

  const previews = useMemo(
    () =>
      attachments.map((attachment) => {
        const isImage = attachment.type?.startsWith("image/");
        return {
          key: `${attachment.name}-${attachment.size}`,
          attachment,
          isImage,
          previewUrl: isImage ? URL.createObjectURL(attachment) : null,
        };
      }),
    [attachments]
  );

  useEffect(
    () => () => {
      previews.forEach((preview) => {
        if (preview.previewUrl) URL.revokeObjectURL(preview.previewUrl);
      });
    },
    [previews]
  );

  if (!attachments.length) return null;
  return (
    <div className="max-h-[300px] overflow-y-auto">
      {previews.map(({ key, attachment, isImage, previewUrl }) => (
        <MessageBanner
          key={key}
          image={
            isImage ? (
              <img
                className="w-full h-full object-cover"
                src={previewUrl || ""}
                alt=""
              />
            ) : (
              <div className="w-full h-full bg-neutral-800 flex items-center justify-center text-2xl">
                <BiFile />
              </div>
            )
          }
          title={attachment.name}
          subtitle={`size: ${Math.max(1, Math.floor(attachment.size / 1000))}kb`}
          onClose={() =>
            setAttachments(
              attachments.filter(
                (file) =>
                  !(
                    file.name === attachment.name &&
                    file.size === attachment.size
                  )
              )
            )
          }
        />
      ))}
    </div>
  );
}
