import MessageBanner from "components/MessageBanner";
import useMessage from "context/MessageContext";
import { BiFile } from "react-icons/bi";

export default function ChannelMessageInputAttachments() {
  const { attachments, setAttachments } = useMessage();

  if (!attachments.length) return null;
  return (
    <div className="max-h-[300px] overflow-y-auto">
      {attachments.map((attachment) => {
        const isImage = attachment.type?.startsWith("image/");
        return (
          <MessageBanner
            key={`${attachment.name}-${attachment.size}`}
            image={
              isImage ? (
                <img
                  className="w-full h-full object-cover"
                  src={URL.createObjectURL(attachment)}
                  alt=""
                />
              ) : (
                <div className="w-full h-full bg-neutral-800 flex items-center justify-center text-2xl">
                  <BiFile />
                </div>
              )
            }
            title={attachment.name}
            subtitle={`size: ${Math.floor(attachment.size / 1000)}kb`}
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
        );
      })}
    </div>
  );
}
