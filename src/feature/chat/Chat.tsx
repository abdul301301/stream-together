import React, { useState } from "react";
import ChannelNav from "./ChannelNav";
import ChannelConversation from "./ChannelConversation";
import ChannelMessageInput from "./ChannelMessageInput";
import useMember from "context/MemberContext";
import useChannel from "context/ChannelContext";
import ChannelAddMember from "feature/setting/ChannelAddMember";
import Modal from "components/Modal";
import ChannelInviteLink from "feature/setting/ChannelInviteLink";
import ChannelAddMemberBanner from "./ChannelAddMemberBanner";
import ChannelMusicPlayerBanner from "./ChannelMusicPlayerBanner";

const Chat = ({ loading }: any) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showAddMemberBanner, setShowAddMemberBanner] = useState(true);
  const { members } = useMember();
  const { selectedChannel } = useChannel();
  const channelMembers = Object.values<any>(members).filter(
    (membership) => membership.channel_id === selectedChannel
  );

  const handleAddMember = () => {
    setIsModalOpen(true);
  };

  return (
    <>
      <div className="flex flex-col flex-grow relative w-full min-w-0">
        <ChannelNav />
        <ChannelMusicPlayerBanner />
        {channelMembers.length === 1 &&
          channelMembers[0].role !== "member" &&
          showAddMemberBanner &&
          !loading && (
            <ChannelAddMemberBanner
              onClick={handleAddMember}
              onClose={() => setShowAddMemberBanner(false)}
            />
          )}
        <ChannelConversation />
        <ChannelMessageInput />
      </div>
      {isModalOpen && (
        <Modal onClose={() => setIsModalOpen(false)}>
          <div className="bg-primary px-6 sm:px-8 py-6 w-screen h-screen sm:h-auto sm:w-96 max-w-md rounded-lg">
            <ChannelInviteLink />
            <ChannelAddMember className="my-0" />
          </div>
        </Modal>
      )}
    </>
  );
};

export default Chat;
