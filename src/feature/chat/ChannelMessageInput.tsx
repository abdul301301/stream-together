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
import { FILE_SIZE_LIMIT } from "helpers/constants";
import {
  BiFile,
  BiPaperclip,
  BiSmile,
  BiSolidPaperPlane,
} from "react-icons/bi";

const ChannelMessageInput = () => {
  const [message, setMessage] = useState<any>("");
  const [fileError, setFileError] = useState("");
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

  const addFiles = (rawFiles, acceptedFiles) => {
    const rejectedCount = rawFiles.length - acceptedFiles.length;
    setFileError(
      rejectedCount > 0
        ? `Skipped ${rejectedCount} file${
            rejectedCount > 1 ? "s" : ""
          } (max ${Math.round(FILE_SIZE_LIMIT / 1000000)} MB per file).`
        : ""
    );
    if (!acceptedFiles.length) return;
    setAttachments((prev) => {
      const keys = new Set(prev.map((file) => `${file.name}-${file.size}`));
      const next = acceptedFiles.filter(
        (file) => !keys.has(`${file.name}-${file.size}`)
      );
      return [...prev, ...next];
    });
  };

  const onSubmitForm = (e) => {
    e.preventDefault();
    messageInputRef.current?.focus();
    const trimmedMessage = message.trim();

    if (trimmedMessage || attachments.length || track) {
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
      (handleVideoUrl as any).cancel?.();
      sendMessage(content, contentType, track ? [] : attachments);
      setMessage("");
      setReply(null);
      setAttachments([]);
      setTrack(null);
      setShowEmojiPicker(false);
      setFileError("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (anyFileInputRef.current) anyFileInputRef.current.value = "";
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
    const rawFiles = Array.from(e.target.files || []);
    addFiles(rawFiles, rawFiles.filter(filterImageFiles));
    e.target.value = "";
  };

  const onChangeAnyFileInput = (e) => {
    const rawFiles = Array.from(e.target.files || []);
    addFiles(rawFiles, rawFiles.filter(filterAnyFiles));
    e.target.value = "";
  };

  const onPasteMessageInput = (e) => {
    const rawFiles = Array.from(e.clipboardData?.files || []);
    addFiles(rawFiles, rawFiles.filter(filterAnyFiles));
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
      {fileError && (
        <p className="px-3 pt-2 text-xs text-amber-400" role="status">
          {fileError}
        </p>
      )}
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
        <div className="flex-grow min-w-0">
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
          <div className="flex items-end gap-1.5 w-full bg-[#202c33] rounded-2xl p-2 pr-1.5">
            <div className="grid flex-1 min-w-0">
              <textarea
                ref={messageInputRef}
                onPaste={onPasteMessageInput}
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
            <button
              type="button"
              className="shrink-0 self-end flex h-9 w-9 items-center justify-center rounded-full text-lg hover:bg-neutral-700/60"
              onClick={() => fileInputRef.current?.click()}
              title="Share image"
              aria-label="Share image"
            >
              <BiPaperclip />
            </button>
            <button
              type="button"
              className="shrink-0 self-end flex h-9 w-9 items-center justify-center rounded-full text-lg hover:bg-neutral-700/60"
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
          disabled={!(message.trim() || attachments.length || track)}
          className="shrink-0 self-stretch text-xl px-3 flex items-center justify-center"
        >
          <BiSolidPaperPlane />
        </Button>
      </form>
    </div>
  );
};

export default ChannelMessageInput;
