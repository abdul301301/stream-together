import { useCopyToClipboard } from "@uidotdev/usehooks";
import useChannel from "context/ChannelContext";
import { useState } from "react";
import { BiSolidCopy, BiSolidShareAlt } from "react-icons/bi";
import { overrideTailwindClasses } from "tailwind-override";

export default function ChannelInviteLink({ className }: any) {
  const [showPopover, setShowPopover] = useState(false);
  const [, copyToClipboard] = useCopyToClipboard();
  const { channels, selectedChannel } = useChannel();
  const channel = channels[selectedChannel];
  const inviteUrl = channel?.channel_invites?.[0]?.url;
  const createInviteUrl = (url) => {
    const base = (
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.NEXT_PUBLIC_BASE_URL ||
      (typeof window !== "undefined" ? window.location.origin : "")
    ).replace(/\/+$/, "");
    return `${base}/?invite=${url}`;
  };

  const handleCopy = async () => {
    if (!inviteUrl) return;
    copyToClipboard(createInviteUrl(inviteUrl));
    setShowPopover(true);
    setTimeout(() => {
      setShowPopover(false);
    }, 1500);
  };

  const handleShare = async () => {
    if (!inviteUrl) return;
    const url = createInviteUrl(inviteUrl);
    if (navigator.share) {
      try {
        await navigator.share({ url });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }
    handleCopy();
  };

  return (
    <div className={overrideTailwindClasses(`mb-6 ${className}`)}>
      <h2 className="text-2xl font-semibold">Invite Link</h2>
      <div className="mt-3.5 relative">
        <input
          readOnly
          className="text-ellipsis overflow-hidden whitespace-nowrap w-full bg-neutral-700 rounded p-2 pr-14"
          value={createInviteUrl(inviteUrl || "")}
        />
        <div className="absolute flex gap-2 top-0 right-2 h-full text-2xl sm:text-lg">
          <button onClick={handleCopy} type="button" title="Copy invite link">
            <BiSolidCopy />
          </button>
          {showPopover && (
            <div className="absolute right-0 top-full mt-1 rounded bg-neutral-800 shadow-md py-1 px-3">
              Copied
            </div>
          )}
          <button onClick={handleShare} type="button" title="Share invite link">
            <BiSolidShareAlt />
          </button>
        </div>
      </div>
    </div>
  );
}
