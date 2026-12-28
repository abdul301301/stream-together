import React, { useState } from "react";
import useChannel from "context/ChannelContext";
import useRightSidebar from "context/RightSidebarContext";
import useMessage from "context/MessageContext";
import useMember from "context/MemberContext";
import useAuth from "context/AuthContext";
import useModal from "context/ModalContext";
import DropDown from "components/DropDown";
import ThemeToggle from "components/ThemeToggle";
import Button from "components/Button";
import DeleteChannelModal from "feature/setting/DeleteChannelModal";
import {
  BiDotsHorizontalRounded,
  BiLeftArrowAlt,
  BiSearch,
  BiSolidCog,
  BiSolidMusic,
} from "react-icons/bi";

const ChannelNav = () => {
  const { channels, selectedChannel, setSelectedChannel } = useChannel();
  const { rightSidebar, setRightSidebar } = useRightSidebar();
  const { setReply, setTrack, setAttachments } = useMessage();
  const { members, removeMember } = useMember();
  const { userId } = useAuth();
  const { setModal } = useModal();
  const [dropdown, setDropdown] = useState(false);
  const [menuElement, setMenuElement] = useState<any>(null);
  const [leaving, setLeaving] = useState(false);
  const channel = channels[selectedChannel];
  const role =
    Object.values<any>(members).find(
      (member) =>
        member.user_id === userId && member.channel_id === selectedChannel
    )?.role || "member";
  const canManage = role === "creator" || role === "admin";

  const resetComposer = () => {
    setReply(null);
    setTrack(null);
    setAttachments([]);
  };

  const onClickBack = () => {
    setSelectedChannel("");
    resetComposer();
  };

  const handleLeave = async () => {
    if (leaving) return;
    setLeaving(true);
    try {
      await removeMember(userId);
      setDropdown(false);
      setSelectedChannel("");
      resetComposer();
    } finally {
      setLeaving(false);
    }
  };

  const openFromMenu = (panel) => {
    setDropdown(false);
    setRightSidebar(panel);
  };

  return (
    <nav
      className="flex gap-2 sm:gap-3 items-center border-b border-neutral-700 py-4 px-3 sm:px-7"
      onContextMenu={(event) => {
        if ((event.target as Element).closest("button, input")) return;
        event.preventDefault();
        setDropdown(true);
      }}
    >
      <button
        type="button"
        className="text-2xl p-1"
        onClick={onClickBack}
        title="Back"
        aria-label="Back to channels"
      >
        <BiLeftArrowAlt />
      </button>
      <h2
        title={channel?.name}
        className="text-2xl overflow-hidden text-ellipsis whitespace-nowrap"
      >
        {channel?.name}
      </h2>
      <ThemeToggle className="ml-auto !w-8 !h-8 sm:!w-9 sm:!h-9" />
      <button
        type="button"
        title="Stream player"
        aria-label="Open stream player"
        className={`text-2xl p-1 ${
          rightSidebar === "player" ? "text-cta" : ""
        }`}
        onClick={() =>
          setRightSidebar(rightSidebar === "player" ? "" : "player")
        }
      >
        <BiSolidMusic />
      </button>
      <button
        type="button"
        title="Search videos"
        aria-label="Search videos"
        className={`p-1 text-2xl ${
          rightSidebar === "search" ? "text-cta" : ""
        }`}
        onClick={() =>
          setRightSidebar(rightSidebar === "search" ? "" : "search")
        }
      >
        <BiSearch />
      </button>
      <button
        type="button"
        title="Channel settings"
        aria-label="Channel settings"
        className={`p-1 text-2xl ${
          rightSidebar === "setting" ? "text-cta" : ""
        }`}
        onClick={() =>
          setRightSidebar(rightSidebar === "setting" ? "" : "setting")
        }
      >
        <BiSolidCog />
      </button>
      <div className="relative" ref={setMenuElement}>
        <button
          type="button"
          title="Channel options"
          aria-label="Channel options"
          className="p-1 text-2xl"
          onClick={() => setDropdown((value) => !value)}
        >
          <BiDotsHorizontalRounded />
        </button>
        <DropDown
          position="bottom-end"
          className="z-30"
          {...{ dropdown, setDropdown }}
          dropdownRef={menuElement}
        >
          <Button
            type="primary"
            onClick={() => openFromMenu("search")}
            className="w-full rounded-none border-0 text-sm !py-2"
          >
            Search Videos
          </Button>
          <Button
            type="primary"
            onClick={() => openFromMenu("setting")}
            className="w-full rounded-none border-0 text-sm !py-2"
          >
            {canManage ? "Edit Channel" : "Channel Info"}
          </Button>
          {role === "creator" && (
            <Button
              type="primary"
              onClick={() => {
                setDropdown(false);
                setModal(<DeleteChannelModal channel={channel} />);
              }}
              className="w-full rounded-none border-0 text-sm !py-2 text-red-400"
            >
              Delete Channel
            </Button>
          )}
          {role !== "creator" && (
            <Button
              type="primary"
              loading={leaving}
              onClick={handleLeave}
              className="w-full rounded-none border-0 text-sm !py-2 text-red-400"
            >
              Leave Channel
            </Button>
          )}
        </DropDown>
      </div>
    </nav>
  );
};

export default ChannelNav;
