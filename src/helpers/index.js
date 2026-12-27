import { FILE_SIZE_LIMIT, FILE_TYPE_ALLOWED } from "./constants";

export const randomHash = (length) => {
  const characters =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const charactersLength = characters.length;
  let result = "";
  const randomValues = new Uint32Array(length);
  window.crypto.getRandomValues(randomValues);
  randomValues.forEach((value) => {
    result += characters.charAt(value % charactersLength);
  });
  return result;
};

export const filterImageFiles = (file) =>
  file.size <= FILE_SIZE_LIMIT && FILE_TYPE_ALLOWED.includes(file.type);

export const isMobileDevice = (userAgent) => {
  const mobileRegex =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;
  return mobileRegex.test(userAgent);
};

export const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });

export const parseYouTubeId = (input) => {
  if (!input) return null;
  const regex =
    /(?:youtube(?:-nocookie)?\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|shorts\/|live\/)|youtu\.be\/)([^"&?/\s]{11})/i;
  const match = String(input).match(regex);
  return match ? match[1] : null;
};

export const parseVimeoId = (input) => {
  if (!input) return null;
  const regex =
    /(?:vimeo\.com\/(?:channels\/[^/]+\/|groups\/[^/]+\/videos\/|video\/)?|player\.vimeo\.com\/video\/)(\d+)/i;
  const match = String(input).match(regex);
  return match ? match[1] : null;
};

export const getStreamProvider = (trackId, metadata) => {
  if (metadata?.provider) return metadata.provider;
  if (parseYouTubeId(trackId)) return "youtube";
  if (parseVimeoId(trackId)) return "vimeo";
  return "video";
};

export const getVideoThumbnail = (trackId) => {
  const id = parseYouTubeId(trackId) || trackId;
  return `https://img.youtube.com/vi/${id}/default.jpg`;
};

export const getStreamThumbnail = (trackId, metadata) => {
  if (metadata?.thumbnail) return metadata.thumbnail;
  const provider = getStreamProvider(trackId, metadata);
  if (provider === "youtube") {
    const id = parseYouTubeId(trackId) || trackId;
    return `https://img.youtube.com/vi/${id}/default.jpg`;
  }
  return null;
};

export const isVideoFileUrl = (url) =>
  /\.(mp4|webm|ogg|ogv|mov|m4v)(\?.*)?$/i.test(url.pathname);

/**
 * Turn a pasted link into a stream item.
 * Supports YouTube links, Vimeo links, and direct video links
 * (.mp4, .webm, .ogg, .ogv, .mov, .m4v). No API key is needed.
 */
export const parseStreamLink = async (input) => {
  const value = (input || "").trim();
  if (!value) throw new Error("Paste a link first");

  const youtubeId = parseYouTubeId(value);
  if (youtubeId) {
    let title = `YouTube video ${youtubeId}`;
    try {
      const res = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(
          `https://www.youtube.com/watch?v=${youtubeId}`
        )}&format=json`
      );
      if (res.ok) {
        const data = await res.json();
        if (data?.title) title = data.title;
      }
    } catch (error) {
      // Keep the fallback title when oEmbed is not reachable.
    }
    return {
      track_id: youtubeId,
      provider: "youtube",
      title,
      thumbnail: `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`,
      url: `https://www.youtube.com/watch?v=${youtubeId}`,
    };
  }

  const vimeoId = parseVimeoId(value);
  if (vimeoId) {
    let title = `Vimeo video ${vimeoId}`;
    let thumbnail = null;
    try {
      const res = await fetch(
        `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(
          `https://vimeo.com/${vimeoId}`
        )}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data?.title) title = data.title;
        if (data?.thumbnail_url) thumbnail = data.thumbnail_url;
      }
    } catch (error) {
      // Keep the fallback title when oEmbed is not reachable.
    }
    return {
      track_id: `https://vimeo.com/${vimeoId}`,
      provider: "vimeo",
      title,
      thumbnail,
      url: `https://vimeo.com/${vimeoId}`,
    };
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(value);
  } catch (error) {
    throw new Error("Paste a valid YouTube, Vimeo, or direct video link");
  }
  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new Error("Link must start with http:// or https://");
  }
  if (!isVideoFileUrl(parsedUrl)) {
    throw new Error(
      "Unsupported link. Use a YouTube link, a Vimeo link, or a direct video link (.mp4, .webm, .ogg)."
    );
  }
  const filename = decodeURIComponent(
    parsedUrl.pathname.split("/").filter(Boolean).pop() || "Video"
  );
  const title = filename.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
  return {
    track_id: parsedUrl.href,
    provider: "video",
    title,
    thumbnail: null,
    url: parsedUrl.href,
  };
};

export const decodeHtml = (html) => {
  if (!html) return html;
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  return doc.documentElement.textContent;
};
