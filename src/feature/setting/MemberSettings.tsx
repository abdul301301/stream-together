import React, { useState } from "react";
import useAuth from "context/AuthContext";
import DropDown from "components/DropDown";
import Button from "components/Button";
import useMember from "context/MemberContext";
import useChannel from "context/ChannelContext";
import { BiDotsHorizontalRounded } from "react-icons/bi";

const MemberSettings = ({ userId }: any) => {
  const [dropdown, setDropdown] = useState(false);
  const [loading, setLoading] = useState<any>("");
  const [error, setError] = useState<any>("");
  const [element, setElement] = useState<any>(null);
  const { userId: authUserId } = useAuth();
  const { members, changeRole, removeMember } = useMember();
  const { selectedChannel } = useChannel();

  const { role: userRole } =
    Object.values<any>(members).find(
      (member) =>
        member.user_id === userId && member.channel_id === selectedChannel
    ) || {};
  const { role: authUserRole } =
    Object.values<any>(members).find(
      (member) =>
        member.user_id === authUserId && member.channel_id === selectedChannel
    ) || {};

  const rolesRules = { creator: 3, admin: 2, member: 1 };

  const handleChangeRole = async (role) => {
    if (loading) return;
    setError("");
    setLoading(role);
    try {
      await changeRole(userId, role);
      setDropdown(false);
    } catch (err) {
      setError(err.message || "Could not change role");
    } finally {
      setLoading("");
    }
  };

  const handleRemoveMember = async () => {
    if (loading) return;
    setError("");
    setLoading("remove");
    try {
      await removeMember(userId);
      setDropdown(false);
    } catch (err) {
      setError(err.message || "Could not remove member");
    } finally {
      setLoading("");
    }
  };

  const promoteButton = (
    <Button
      type="primary"
      key="1"
      loading={loading === "admin"}
      disabled={Boolean(loading)}
      onClick={() => handleChangeRole("admin")}
      className="w-full border-t rounded-none"
    >
      Promote to Admin
    </Button>
  );
  const demoteButton = (
    <Button
      type="primary"
      key="2"
      loading={loading === "member"}
      disabled={Boolean(loading)}
      onClick={() => handleChangeRole("member")}
      className="w-full border-t rounded-none"
    >
      Demote to Member
    </Button>
  );
  const removeButton = (
    <Button
      type="primary"
      key="3"
      loading={loading === "remove"}
      disabled={Boolean(loading)}
      onClick={handleRemoveMember}
      className="w-full rounded-none text-red-500"
    >
      Remove from Channel
    </Button>
  );

  const renderedButtons = (() => {
    const buttons = [];
    if (authUserId === userId) return buttons;
    if (rolesRules[authUserRole] > rolesRules[userRole]) {
      buttons.push(removeButton);
    }
    if (authUserRole === "creator") {
      if (userRole === "admin") {
        buttons.push(demoteButton);
      } else if (userRole === "member") {
        buttons.push(promoteButton);
      }
    }
    return buttons;
  })();

  if (!renderedButtons.length) {
    return null;
  }

  return (
    <div className="ml-auto cursor-pointer relative" ref={setElement}>
      <button
        className="p-1 text-xl"
        type="button"
        title="Member options"
        aria-label="Member options"
        onClick={() => setDropdown(!dropdown)}
      >
        <BiDotsHorizontalRounded />
      </button>
      <DropDown
        className="z-20"
        {...{ dropdown, setDropdown }}
        dropdownRef={element}
      >
        {error && (
          <p className="text-xs text-red-400 px-2 py-1">{error}</p>
        )}
        {renderedButtons}
      </DropDown>
    </div>
  );
};

export default MemberSettings;
