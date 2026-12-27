import React, { useState } from "react";

export const EMOJI_GROUPS = [
  {
    label: "😀",
    emojis: [
      "😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "😊", "😇", "🙂", "🙃",
      "😉", "😌", "😍", "🥰", "😘", "😗", "😙", "😚", "😋", "😛", "😝", "😜",
      "🤪", "🤨", "🧐", "🤓", "😎", "🤩", "🥳", "😏", "😒", "😞", "😔", "😟",
      "😕", "🙁", "☹️", "😣", "😖", "😫", "😩", "🥺", "😢", "😭", "😤", "😠",
      "😡", "🤬", "🤯", "😳", "🥵", "🥶", "😱", "😨", "😰", "😥", "😓", "🤗",
      "🤔", "🤭", "🤫", "🤥", "😶", "😐", "😑", "😬", "🙄", "😯", "😦", "😧",
      "😮", "😲", "🥱", "😴", "🤤", "😪", "😵", "🤐", "🥴", "🤢", "🤮", "🤧",
      "😷", "🤒", "🤕", "🥳", "😈", "👻", "💀", "👽", "🤖",
    ],
  },
  {
    label: "👍",
    emojis: [
      "👍", "👎", "👌", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "👇",
      "☝️", "✋", "🤚", "🖐️", "🖖", "👋", "🤝", "🙏", "✍️", "💪", "👏", "🙌",
      "👐", "🤲", "🤜", "🤛", "👊", "✊", "🤌", "🫶", "🫰", "🫡", "🫢",
    ],
  },
  {
    label: "❤️",
    emojis: [
      "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕",
      "💞", "💓", "💗", "💖", "💘", "💝", "💟", "♥️", "💯", "💢", "💥", "✨",
      "⭐", "🌟", "🔥", "⚡", "🎉", "🎊", "🎈", "🎁",
    ],
  },
  {
    label: "🐶",
    emojis: [
      "🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮",
      "🐷", "🐸", "🐵", "🐔", "🐧", "🐦", "🐤", "🦄", "🐝", "🐛", "🦋", "🐌",
      "🐞", "🐢", "🐍", "🐙", "🦀", "🐬", "🐳", "🐟", "🦈", "🦉", "🦋",
    ],
  },
  {
    label: "🍔",
    emojis: [
      "🍏", "🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🍒", "🍑", "🥭",
      "🍍", "🥥", "🥝", "🍅", "🥑", "🥦", "🥕", "🌽", "🌶️", "🥒", "🥬", "🍞",
      "🧀", "🥚", "🍳", "🥞", "🥓", "🍔", "🍟", "🍕", "🌭", "🥪", "🌮", "🌯",
      "🍿", "🍩", "🍪", "🎂", "🍰", "☕", "🍵", "🥤", "🍺", "🍻",
    ],
  },
  {
    label: "⚽",
    emojis: [
      "⚽", "🏀", "🏈", "⚾", "🎾", "🏐", "🏉", "🎱", "🏓", "🏸", "🥅", "🏒",
      "🏑", "🏏", "⛳", "🏹", "🎣", "🥊", "🥋", "🎽", "⛸️", "🥌", "🎿", "⛷️",
      "🏂", "🏋️", "🤸", "🤼", "🤺", "🤾", "🏌️", "🏇", "🧘", "🏄", "🏊", "🤽",
      "🚣", "🎮", "🎲", "🎯", "🎸", "🎺", "🎻", "🥁", "🎤", "🎧",
    ],
  },
  {
    label: "💻",
    emojis: [
      "⌚", "📱", "💻", "⌨️", "🖥️", "🖨️", "🖱️", "💽", "💾", "📀", "📷", "📸",
      "📹", "🎥", "📺", "📻", "🎙️", "⏰", "⏱️", "⌛", "⏳", "📡", "🔋", "🔌",
      "💡", "🔦", "🕯️", "📔", "📕", "📗", "📘", "📙", "📚", "📖", "🔗", "📎",
      "📌", "📍", "✂️", "📐", "📏", "🚀", "✈️", "🚗", "🏠",
    ],
  },
  {
    label: "✅",
    emojis: [
      "✅", "❌", "❓", "❗", "‼️", "⁉️", "⭕", "🚫", "💤", "🔔", "🔕", "🎵",
      "🎶", "💧", "🌈", "☀️", "🌤️", "⛅", "🌧️", "⛈️", "❄️", "☃️", "🌊", "🏆",
      "🥇", "🥈", "🥉", "💯", "🆗", "🆒", "🆕", "🔝", "💬", "💭", "👀", "🤝",
    ],
  },
];

const EmojiPicker = ({ onSelect, onClose }: any) => {
  const [groupIndex, setGroupIndex] = useState(0);
  const group = EMOJI_GROUPS[groupIndex];

  return (
    <div className="absolute bottom-[64px] right-2 sm:right-3 z-30 w-72 max-w-[85vw] bg-[#202c33] border border-neutral-700 rounded-xl shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-neutral-700">
        <span className="text-xs text-neutral-400">Emoji</span>
        <button
          type="button"
          onClick={onClose}
          className="text-sm text-neutral-400 hover:text-white px-1"
          aria-label="Close emoji picker"
        >
          ✕
        </button>
      </div>
      <div className="flex gap-1 px-2 pt-2 overflow-x-auto">
        {EMOJI_GROUPS.map((item, index) => (
          <button
            key={item.label}
            type="button"
            onClick={() => setGroupIndex(index)}
            className={`px-1.5 py-1 text-lg rounded shrink-0 ${
              groupIndex === index ? "bg-neutral-700" : "hover:bg-neutral-800"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-8 gap-1 p-2 max-h-56 overflow-y-auto">
        {group.emojis.map((emoji, index) => (
          <button
            key={`${emoji}-${index}`}
            type="button"
            onClick={() => onSelect(emoji)}
            className="text-xl hover:bg-neutral-700 rounded p-1"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
};

export default EmojiPicker;
