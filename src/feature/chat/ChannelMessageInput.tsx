import React, { useState, useRef } from "react";
import Button from "components/Button";
import useMessage from "context/MessageContext";
import {
  filterAnyFiles,
  filterImageFiles,
  isMobileDevice,
  parseStreamLink,
} from "helpers";
import ChannelMessageInputReply from "./ChannelMessageInputReply";
import ChannelMessageInputAttachments from "./ChannelMessageInputAttachments";
import ChannelMessageInputVideo from "./ChannelMessageInputVideo";
import EmojiPicker from "./EmojiPicker";
import { useDebouncedCallback } from "use-debounce";
import {
  BiFile,
  BiPaperclip,
  BiSmile,
  BiSolidPaperPlane,
} from "react-icons/bi";

const ChannelMessageInput = () => {
  const [message, setMessage] = useState<any>("");
  const [sending, setSending] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const formRef = useRef<any>(null);
  const fileInputRef = useRef<any>(null);
  const anyFileInputRef = useRef<any>(null);
  const {
    sendMessage,
    setReply,
    setAttachments,
    attachments,
    track,
    setTrack,
    messageInputRef,
  } = useMessage();

  const addFiles = (files) => {
    if (!files.length) return;
    setAttachments((prev) => {
      const keys = new Set(prev.map((file) => `${file.name}-${file.size}`));
      const next = files.filter(
        (file) => !keys.has(`${file.name}-${file.size}`)
      );
      return [...prev, ...next];
    });
  };

  const onSubmitForm = async (e) => {
    e.preventDefault();
    if (sending) return;
    messageInputRef.current?.focus();
    const trimmedMessage = message.trim();

    if (trimmedMessage || attachments.length || track) {
      setSending(true);
      try {
        let contentType = "text";
        let content: any = { body: trimmedMessage };
        if (track) {
          contentType = "track";
          content = track;
        } else if (attachments.length) {
          const allImages = attachments.every((file) =>
            file.type?.startsWith("image/")
          );
          contentType = allImages ? "image" : "file";
          if (!allImages) {
            content = {
              body: trimmedMessage,
              files: attachments.map((file) => ({
                name: file.name,
                type: file.type,
                size: file.size,
              })),
            };
          }
        }
        await sendMessage(content, contentType, attachments);
        setMessage("");
        setReply(null);
        setAttachments([]);
        setTrack(null);
        setShowEmojiPicker(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
        if (anyFileInputRef.current) anyFileInputRef.current.value = "";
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

  const onChangeFileInput = (e) => {
    const files = Array.from(e.target.files || []).filter(filterImageFiles);
    addFiles(files);
    e.target.value = "";
  };

  const onChangeAnyFileInput = (e) => {
    const files = Array.from(e.target.files || []).filter(filterAnyFiles);
    addFiles(files);
    e.target.value = "";
  };

  const onPasteMessageInput = (e) => {
    const files = Array.from(e.clipboardData.files || []).filter(filterAnyFiles);
    addFiles(files);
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
      {track ? (
        <ChannelMessageInputVideo track={track} />
      ) : (
        <ChannelMessageInputAttachments />
      )}
      <form
        ref={formRef}
        onSubmit={onSubmitForm}
        className="chat-input-bar relative flex items-end p-3 bg-[#0b141a] border-t border-neutral-800"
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
            accept="image/*"
            multiple
            type="file"
            className="hidden"
            ref={fileInputRef}
          />
          <input
            onChange={onChangeAnyFileInput}
            multiple
            type="file"
            className="hidden"
            ref={anyFileInputRef}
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
                rows={1}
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
              onClick={() => fileInputRef.current?.click()}
              title="Share image"
              aria-label="Share image"
            >
              <BiPaperclip />
            </button>
            <button
              type="button"
              className="text-xl self-stretch px-0.5"
              onClick={() => anyFileInputRef.current?.click()}
              title="Share file"
              aria-label="Share file"
            >
              <BiFile />
            </button>
          </div>
        </div>
        <Button
          type="cta"
          loading={sending}
          disabled={!(message.trim() || attachments.length || track) || sending}
          className="ml-2 text-xl self-stretch"
        >
          <BiSolidPaperPlane />
        </Button>
      </form>
    </div>
  );
};

export default ChannelMessageInput;
