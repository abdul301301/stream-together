import React, { useState } from "react";
import { EMOJI_GROUPS } from "./EmojiPicker";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏", "🔥", "🎉"];

const ReactionPicker = ({ onSelect, onClose, align = "left" }: any) => {
  const [showAll, setShowAll] = useState(false);
  const [groupIndex, setGroupIndex] = useState(0);
  const group = EMOJI_GROUPS[groupIndex];
  const choose = (emoji) => {
    onSelect(emoji);
    onClose?.();
  };

  return (
    <>
      <div className="fixed inset-0 z-10" onClick={onClose} />
      <div
        className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-30 w-72 max-w-[90vw] sm:absolute sm:bottom-8 sm:left-auto sm:translate-x-0 ${
          align === "right" ? "sm:right-0" : "sm:left-0"
        } bg-[#202c33] border border-neutral-700 rounded-2xl shadow-2xl p-2 text-secondary`}
      >
        {!showAll ? (
          <div className="flex flex-wrap items-center justify-center gap-1">
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => choose(emoji)}
                className="text-xl hover:scale-125 transition-transform p-1 rounded hover:bg-neutral-700/70"
              >
                {emoji}
              </button>
            ))}
            <button
              type="button"
              title="More emojis"
              aria-label="More reaction emojis"
              onClick={() => setShowAll(true)}
              className="text-xs font-semibold px-2 py-1.5 rounded-full bg-neutral-700 hover:bg-neutral-600"
            >
              + More
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-1 pb-1">
              <span className="text-xs text-neutral-400">
                Pick any reaction
              </span>
              <button
                type="button"
                onClick={() => setShowAll(false)}
                className="text-xs font-semibold text-cta px-1"
              >
                Back
              </button>
            </div>
            <div className="flex gap-1 overflow-x-auto pb-1">
              {EMOJI_GROUPS.map((item, index) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setGroupIndex(index)}
                  className={`px-1.5 py-0.5 text-base rounded shrink-0 ${
                    groupIndex === index
                      ? "bg-neutral-700"
                      : "hover:bg-neutral-800"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-8 gap-1 max-h-48 overflow-y-auto pt-1 pr-1">
              {group.emojis.map((emoji, index) => (
                <button
                  key={`${emoji}-${index}`}
                  type="button"
                  onClick={() => choose(emoji)}
                  className="text-xl hover:bg-neutral-700 rounded p-1"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default ReactionPicker;
