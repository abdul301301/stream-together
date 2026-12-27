import React, { useState, useRef } from "react";
import Button from "components/Button";
import useMessage from "context/MessageContext";
import { isMobileDevice, parseStreamLink } from "helpers";
import ChannelMessageInputReply from "./ChannelMessageInputReply";
import ChannelMessageInputVideo from "./ChannelMessageInputVideo";
import EmojiPicker from "./EmojiPicker";
import { useDebouncedCallback } from "use-debounce";
import { BiSmile, BiSolidPaperPlane } from "react-icons/bi";

const ChannelMessageInput = () => {
  const [message, setMessage] = useState<any>("");
  const [sending, setSending] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const formRef = useRef<any>(null);
  const {
    sendMessage,
    setReply,
    track,
    setTrack,
    messageInputRef,
  } = useMessage();

  const onSubmitForm = async (e) => {
    e.preventDefault();
    if (sending) return;
    messageInputRef.current?.focus();
    const trimmedMessage = message.trim();

    if (trimmedMessage || track) {
      setSending(true);
      try {
        let contentType = "text";
        let content: any = { body: trimmedMessage };
        if (track) {
          contentType = "track";
          content = track;
        }
        await sendMessage(content, contentType);
        setMessage("");
        setReply(null);
        setTrack(null);
        setShowEmojiPicker(false);
      } finally {
        setSending(false);
      }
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

  const handleChangeMessageInput = (e) => {
    const value = e.target.value.trimStart();
    setMessage(value);
    handleVideoUrl(value);
  };

  const handleVideoUrl = useDebouncedCallback(async (msg) => {
    const value = msg.trim();
    const urlMatch = value.match(/https?:\/\/[^\s]+/i);
    if (!urlMatch) {
      setTrack(null);
      return;
    }
    const url = urlMatch[0];
    const supported =
      /(?:youtube(?:-nocookie)?\.com|youtu\.be|vimeo\.com|drive\.google\.com|\.(?:mp4|webm|ogg|ogv|mov|m4v)(?:\?|$))/i.test(
        url
      );
    if (!supported) {
      setTrack(null);
      return;
    }
    try {
      const parsed = await parseStreamLink(url);
      setTrack(parsed?.track_id ? parsed : null);
    } catch (error) {
      setTrack(null);
    }
  }, 300);

  return (
    <div>
      <ChannelMessageInputReply />
      {track && <ChannelMessageInputVideo track={track} />}
      <form
        ref={formRef}
        onSubmit={onSubmitForm}
        className="chat-input-bar relative flex items-end gap-2 p-3 bg-[#0b141a] border-t border-neutral-800"
      >
        {showEmojiPicker && (
          <EmojiPicker
            onSelect={insertEmoji}
            onClose={() => setShowEmojiPicker(false)}
          />
        )}
        <div className="flex items-end gap-1.5 flex-1 min-w-0 bg-[#202c33] rounded-2xl p-2 pr-1.5">
          <div className="grid flex-1 min-w-0">
            <textarea
              ref={messageInputRef}
              onKeyDown={onKeyPressEnter}
              onChange={handleChangeMessageInput}
              value={message}
              placeholder="Type a message"
              className="resize-none min-h-[26px] max-h-[100px] overflow-y-auto bg-transparent outline-none col-start-1 row-start-1 w-full min-w-0"
              rows={1}
            />
            <div
              className="invisible max-h-[100px] whitespace-pre-wrap break-words col-start-1 row-start-1 pointer-events-none min-w-0"
              aria-hidden="true"
            >
              {message + "\n"}
            </div>
          </div>
          <button
            type="button"
            className="shrink-0 self-end flex h-9 w-9 items-center justify-center rounded-full text-xl hover:bg-neutral-700/60"
            onClick={() => setShowEmojiPicker((v) => !v)}
            title="Emoji"
            aria-label="Open emoji picker"
          >
            <BiSmile />
          </button>
        </div>
        <Button
          type="cta"
          loading={sending}
          disabled={!(message.trim() || track) || sending}
          className="shrink-0 self-stretch text-xl px-3 flex items-center justify-center"
        >
          <BiSolidPaperPlane />
        </Button>
      </form>
    </div>
  );
};

export default ChannelMessageInput;
