import React from "react";
import { BiX } from "react-icons/bi";
import {
  getChannelMemberColor,
  memberColorStyle,
} from "helpers/memberColor";

const ReactionDetails = ({
  reactions = [],
  users = {},
  members = {},
  channelId,
  currentUserId,
  onClose,
  onRemove,
}: any) => {
  const groups = [];
  reactions.forEach((reaction) => {
    let group = groups.find((item) => item.emoji === reaction.emoji);
    if (!group) {
      group = { emoji: reaction.emoji, people: [] };
      groups.push(group);
    }
    const user = users[reaction.user_id] || {};
    group.people.push({
      id: reaction.user_id,
      name: user.name || "Unknown member",
      avatar: user.avatar || "",
      color: getChannelMemberColor(members, channelId, reaction.user_id),
    });
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Message reactions"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full sm:w-96 max-w-full max-h-[75vh] rounded-t-2xl sm:rounded-2xl bg-primary text-secondary border border-neutral-700 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-700">
          <h3 className="text-lg font-semibold">Reactions</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reactions"
            className="text-2xl hover:text-cta"
          >
            <BiX />
          </button>
        </div>
        <div className="overflow-y-auto p-3 space-y-2">
          {groups.length === 0 && (
            <p className="text-sm text-neutral-400 text-center py-6">
              No reactions yet.
            </p>
          )}
          {groups.map((group) => {
            const mine = group.people.some(
              (person) => person.id === currentUserId
            );
            return (
              <div
                key={group.emoji}
                className="rounded-xl bg-[#202c33] border border-neutral-700 p-3"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="flex items-center gap-1.5">
                    <span className="text-2xl leading-none">{group.emoji}</span>
                    <span className="text-sm font-semibold text-neutral-400">
                      {group.people.length}
                    </span>
                  </span>
                  {mine && onRemove && (
                    <button
                      type="button"
                      onClick={() => onRemove(group.emoji)}
                      className="text-xs font-semibold px-2.5 py-1 rounded-full border border-neutral-600 hover:border-cta hover:text-cta"
                    >
                      Remove my reaction
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {group.people.map((person) => (
                    <div
                      key={person.id}
                      className="flex items-center gap-2.5"
                      style={memberColorStyle(person.color)}
                    >
                      {person.avatar ? (
                        <img
                          src={person.avatar}
                          alt=""
                          className="member-avatar w-8 h-8 object-cover bg-neutral-700 shrink-0"
                        />
                      ) : (
                        <span className="member-avatar-fallback member-color w-8 h-8 flex items-center justify-center text-xs font-semibold shrink-0">
                          {(person.name || "?").slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <span className="text-sm truncate member-color font-medium">
                        {person.name}
                        {person.id === currentUserId ? " (You)" : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ReactionDetails;
