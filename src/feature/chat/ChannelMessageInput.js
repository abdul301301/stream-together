import React, { useState, useRef } from "react";
import Button from "components/Button";
import useMessage from "context/MessageContext";
import { filterImageFiles, isMobileDevice } from "helpers";
import ChannelMessageInputReply from "./ChannelMessageInputReply";
import ChannelMessageInputAttachments from "./ChannelMessageInputAttachments";
import ChannelMessageInputVideo from "./ChannelMessageInputVideo";
import EmojiPicker from "./EmojiPicker";
import { parseStreamLink } from "helpers";
import { useDebouncedCallback } from "use-debounce";
import { BiPaperclip, BiSmile, BiSolidPaperPlane } from "react-icons/bi";

const ChannelMessageInput = () => {
  const [message, setMessage] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const formRef = useRef(null);
  const fileInputRef = useRef(null);
  const {
    sendMessage,
    setReply,
    setAttachments,
    attachments,
    track,
    setTrack,
    messageInputRef,
  } = useMessage();

  const onSubmitForm = (e) => {
    e.preventDefault();
    messageInputRef.current.focus();
    const trimedMessage = message.trim();

    if (trimedMessage || attachments.length || track) {
      sendMessage(
        track || { body: trimedMessage },
        track ? "track" : attachments.length ? "image" : "text",
        attachments
      );
      setMessage("");
      setReply(null);
      setAttachments([]);
      setTrack(null);
      setShowEmojiPicker(false);
    }
  };

  const insertEmoji = (emoji) => {
    const input = messageInputRef.current;
    if (!input) {
      setMessage((prev) => prev + emoji);
      return;
    }
    const start = input.selectionStart ?? message.length;
    const end = input.selectionEnd ?? message.length;
    const next = message.slice(0, start) + emoji + message.slice(end);
    setMessage(next);
    requestAnimationFrame(() => {
      input.focus();
      const pos = start + emoji.length;
      input.setSelectionRange(pos, pos);
    });
  };

  const onKeyPressEnter = (e) => {
    if (
      e.keyCode === 13 &&
      !e.shiftKey &&
      !isMobileDevice(navigator.userAgent)
    ) {
      e.preventDefault();
      formRef.current.requestSubmit();
    }
  };

  const onChangeFileInput = (e) => {
    const files = Array.from(e.target.files).filter(filterImageFiles);
    setAttachments(files);
  };

  const onPasteMessageInput = (e) => {
    const files = Array.from(e.clipboardData.files).filter(filterImageFiles);
    setAttachments(files);
  };

  const handleChangeMessageInput = (e) => {
    const message = e.target.value.trimStart();
    setMessage(message);

    handleVideoUrl(message);
  };

  const handleVideoUrl = useDebouncedCallback(async (msg) => {
    const value = msg.trim();
    const youtubeRegex =
      /(?:youtube(?:-nocookie)?\.com|youtu\.be)/i;
    const directVideoRegex = /https?:\/\/\S+\.(?:mp4|webm|ogg|ogv|mov|m4v)(?:\?\S*)?/i;
    const directMatch = value.match(directVideoRegex);

    if (!youtubeRegex.test(value) && !directMatch) {
      setTrack(null);
      return;
    }
    try {
      const parsed = await parseStreamLink(
        youtubeRegex.test(value) ? value : directMatch[0]
      );
      setTrack(parsed);
    } catch (error) {
      setTrack(null);
    }
  }, 300);

  return (
    <div>
      <ChannelMessageInputReply />
      {track ? (
        <ChannelMessageInputVideo track={track} />
      ) : (
        <ChannelMessageInputAttachments />
      )}
      <form
        ref={formRef}
        onSubmit={onSubmitForm}
        className="relative flex items-end p-3 bg-[#0b141a] border-t border-neutral-800"
      >
        {showEmojiPicker && (
          <EmojiPicker
            onSelect={insertEmoji}
            onClose={() => setShowEmojiPicker(false)}
          />
        )}
        <div className="flex-grow">
          <input
            onChange={onChangeFileInput}
            accept="image/jpeg, image/jpg, image/png, image/gif"
            multiple
            type="file"
            className="hidden"
            ref={fileInputRef}
          />
          <div className="flex items-end gap-2 w-full bg-[#202c33] rounded-2xl p-2 pr-3">
            <div className="grid w-full">
              <textarea
                ref={messageInputRef}
                onPaste={onPasteMessageInput}
                onKeyDown={onKeyPressEnter}
                onChange={handleChangeMessageInput}
                value={message}
                placeholder="Type a message"
                className="resize-none min-h-[26px] max-h-[100px] overflow-y-auto bg-transparent outline-none col-start-1 row-start-1"
                rows="1"
              />
              <div
                className="invisible max-h-[100px] whitespace-pre-wrap break-words col-start-1 row-start-1 pointer-events-none"
                aria-hidden="true"
              >
                {message + "\n"}
              </div>
            </div>
            <button
              type="button"
              className="text-xl self-stretch px-0.5"
              onClick={() => setShowEmojiPicker((v) => !v)}
              title="Emoji"
              aria-label="Open emoji picker"
            >
              <BiSmile />
            </button>
            <button
              type="button"
              className="text-lg self-stretch -rotate-45"
              onClick={() => fileInputRef.current.click()}
            >
              <BiPaperclip />
            </button>
          </div>
        </div>
        <Button
          type="cta"
          disabled={!(message || attachments.length || track)}
          className="ml-2 text-xl self-stretch"
        >
          <BiSolidPaperPlane />
        </Button>
      </form>
    </div>
  );
};

export default ChannelMessageInput;
