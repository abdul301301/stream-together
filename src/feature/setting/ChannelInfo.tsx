import React, { useEffect, useState } from "react";
import useAuth from "context/AuthContext";
import useChannel from "context/ChannelContext";
import useRightSidebar from "context/RightSidebarContext";
import useModal from "context/ModalContext";
import Button from "components/Button";
import useMember from "context/MemberContext";
import Input from "components/Input";
import { BiLockAlt, BiSolidPencil, BiX } from "react-icons/bi";
import DeleteChannelModal from "./DeleteChannelModal";

const ROLE_LABELS: Record<string, string> = {
  creator: "Creator",
  admin: "Admin",
  member: "Member",
};

const ChannelInfo = ({ role }: any) => {
  const [isEditMode, setIsEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { userId } = useAuth();
  const { channels, selectedChannel, setSelectedChannel, updateChannelName } =
    useChannel();
  const { removeMember } = useMember();
  const { setRightSidebar } = useRightSidebar();
  const { setModal } = useModal();
  const channel = channels[selectedChannel];
  const [channelName, setChannelName] = useState(channel?.name || "");
  const canManage = role === "creator" || role === "admin";
  const canDelete = role === "creator";

  const leaveChannel = async () => {
    if (leaving) return;
    setLeaving(true);
    try {
      await removeMember(userId);
      setSelectedChannel("");
    } finally {
      setLeaving(false);
    }
  };

  const handleUpdateChannelName = async () => {
    const name = channelName.trim();
    if (!name || saving) return;
    setSaving(true);
    try {
      await updateChannelName(name);
      setIsEditMode(false);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    setIsEditMode(false);
    setChannelName(channel?.name || "");
  }, [selectedChannel, channel?.name]);

  return (
    <div className="mt-2">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Info</h2>
        <button type="button" onClick={() => setRightSidebar("")}>
          <BiX className="text-3xl" />
        </button>
      </div>
      <div className="mt-3.5">
        <div className="flex gap-2 items-center text-xl my-3">
          {isEditMode ? (
            <div className="w-full flex gap-2">
              <Input
                className="w-full"
                value={channelName}
                setValue={setChannelName}
              />
              <Button
                type="cta"
                className="text-base"
                loading={saving}
                disabled={!channelName.trim() || saving}
                onClick={handleUpdateChannelName}
              >
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          ) : (
            <>
              <p className="truncate">{channel?.name}</p>
              {canManage && (
                <button
                  type="button"
                  title="Edit channel name"
                  onClick={() => setIsEditMode(true)}
                >
                  <BiSolidPencil className="text-sm text-cta mt-1" />
                </button>
              )}
            </>
          )}
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="inline-flex items-center gap-1 rounded-full border border-neutral-700 bg-neutral-900/50 px-2 py-1 font-semibold text-neutral-300">
            <BiLockAlt className="text-sm" />
            Private · Invite only
          </span>
          <span className="inline-flex items-center rounded-full border border-cta/50 bg-cta/10 px-2 py-1 font-semibold text-cta">
            Your role: {ROLE_LABELS[role] || "Member"}
          </span>
        </div>
        {canDelete ? (
          <Button
            type="danger"
            onClick={() => setModal(<DeleteChannelModal channel={channel} />)}
            className="w-full"
          >
            Delete Channel
          </Button>
        ) : (
          <Button
            type="danger"
            onClick={leaveChannel}
            loading={leaving}
            className="w-full"
          >
            {leaving ? "Leaving..." : "Leave Channel"}
          </Button>
        )}
      </div>
    </div>
  );
};

export default ChannelInfo;
