import React from "react";
import { BiSolidStar, BiX } from "react-icons/bi";

const SongFeedbackDetails = ({
  members = [],
  currentUserId,
  songTitle,
  onClose,
}: any) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Song ratings and reactions"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full sm:w-96 max-w-full max-h-[75vh] rounded-t-2xl sm:rounded-2xl bg-primary text-secondary border border-neutral-700 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-neutral-700">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold">Song reactions</h3>
            {songTitle && (
              <p className="text-xs text-neutral-400 truncate">{songTitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close song reactions"
            className="text-2xl hover:text-cta shrink-0"
          >
            <BiX />
          </button>
        </div>
        <div className="overflow-y-auto p-3 space-y-2">
          {members.length === 0 && (
            <p className="text-sm text-neutral-400 text-center py-6">
              No ratings or reactions yet.
            </p>
          )}
          {members.map((member: any) => (
            <div
              key={member.user_id}
              className="flex items-center gap-3 rounded-xl border border-neutral-700 bg-neutral-900/40 p-3"
            >
              {member.avatar ? (
                <img
                  src={member.avatar}
                  alt=""
                  className="w-9 h-9 rounded-full object-cover bg-neutral-700 shrink-0"
                />
              ) : (
                <span className="w-9 h-9 rounded-full flex items-center justify-center bg-neutral-700 text-sm font-semibold shrink-0">
                  {(member.name || "?").slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">
                  {member.name}
                  {member.user_id === currentUserId ? " (You)" : ""}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                  {member.rating ? (
                    <span className="inline-flex items-center gap-1">
                      <BiSolidStar className="text-amber-400" />
                      {member.rating}/5
                    </span>
                  ) : (
                    <span>No star rating</span>
                  )}
                  {member.reaction && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-neutral-700 px-2 py-0.5 text-sm">
                      {member.reaction}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SongFeedbackDetails;
