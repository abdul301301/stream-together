import Button from "components/Button";
import DropDown from "components/DropDown";
import useAuth from "context/AuthContext";
import useMessage from "context/MessageContext";
import useModal from "context/ModalContext";
import React, { useState } from "react";
import { BiDotsHorizontalRounded } from "react-icons/bi";

const ChannelMessageMore = ({ message }: any) => {
  const { id, user_id, is_deleted } = message;
  const [dropdown, setDropdown] = useState(false);
  const [element, setElement] = useState<any>(null);
  const { userId } = useAuth();
  const { setReply, messageInputRef, deleteMessage } = useMessage();
  const { setModal } = useModal();

  const onClickReply = () => {
    setReply(id);
    setDropdown(false);
    messageInputRef.current.focus();
  };

  const onClickDelete = () => {
    setDropdown(false);
    setModal(
      <div className="bg-[#202c33] text-secondary w-[340px] max-w-full rounded p-6 shadow-xl">
        <h2 className="text-xl font-semibold mb-3">Delete message?</h2>
        <p className="text-sm text-neutral-300 mb-6">
          This will remove the message for everyone in this chat.
        </p>
        <div className="flex gap-3 justify-end">
          <Button
            type="primary"
            onClick={() => setModal(null)}
            className="border border-neutral-600 hover:bg-neutral-800"
          >
            Cancel
          </Button>
          <Button
            type="danger"
            onClick={async () => {
              setModal(null);
              await deleteMessage(id);
            }}
          >
            Delete
          </Button>
        </div>
      </div>
    );
  };

  const isOwn = userId === user_id;
  const hasActions = !is_deleted && (id ? true : false);

  if (!hasActions) return null;

  return (
    <div className="relative" ref={setElement}>
      <div
        className="cursor-pointer p-1 text-lg"
        onClick={() => setDropdown((val) => !val)}
      >
        <BiDotsHorizontalRounded />
      </div>
      <DropDown
        position={isOwn ? "bottom-end" : "bottom-start"}
        {...{ dropdown, setDropdown }}
        dropdownRef={element}
      >
        {!is_deleted && id && (
          <Button className="w-full" onClick={onClickReply}>
            Reply
          </Button>
        )}
        {!is_deleted && isOwn && id && (
          <Button className="w-full text-red-400" onClick={onClickDelete}>
            Delete
          </Button>
        )}
      </DropDown>
    </div>
  );
};

export default ChannelMessageMore;
