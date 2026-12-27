const YOUTUBE_HEADERS = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "accept-language": "en-US,en;q=0.9",
  cookie: "SOCS=CAI",
};

export const dynamic = "force-dynamic";

const textOf = (value) =>
  value?.simpleText ||
  value?.runs?.map((run) => run.text).join("") ||
  value?.content ||
  "";

function walk(node, visit) {
  if (!node || typeof node !== "object") return;
  visit(node);
  for (const value of Object.values(node)) walk(value, visit);
}

function parseInitialData(html) {
  const match =
    html.match(/var ytInitialData = (\{.+?\});<\/script>/s) ||
    html.match(/ytInitialData"?\]\s*=\s*(\{.+?\});/s);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

const toVideo = (id, title, duration = "", channel = "") => ({
  videoId: id,
  title: title || `YouTube video ${id}`,
  channel,
  thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
  duration,
  views: "",
  published: "",
  url: `https://www.youtube.com/watch?v=${id}`,
});

function collectPlaylistVideos(root) {
  const videos = [];
  const seen = new Set();
  const push = (video) => {
    if (!video.videoId || seen.has(video.videoId)) return;
    seen.add(video.videoId);
    videos.push(video);
  };

  walk(root, (node) => {
    const panelVideo = node.playlistPanelVideoRenderer;
    if (panelVideo?.videoId) {
      push(
        toVideo(
          panelVideo.videoId,
          textOf(panelVideo.title),
          textOf(panelVideo.lengthText),
          textOf(panelVideo.shortBylineText) || textOf(panelVideo.longBylineText)
        )
      );
    }

    const playlistVideo = node.playlistVideoRenderer;
    if (playlistVideo?.videoId) {
      push(
        toVideo(
          playlistVideo.videoId,
          textOf(playlistVideo.title),
          textOf(playlistVideo.lengthText),
          textOf(playlistVideo.shortBylineText)
        )
      );
    }

    const lockup = node.lockupViewModel;
    if (lockup?.contentId && String(lockup.contentId).length === 11) {
      let duration = "";
      let channel = "";
      walk(lockup, (inner) => {
        if (!duration && inner.thumbnailBadgeViewModel?.text) {
          duration = inner.thumbnailBadgeViewModel.text;
        }
      });
      const metadata = lockup.metadata?.lockupMetadataViewModel;
      const title = metadata?.title?.content || "";
      const rows = metadata?.metadata?.contentMetadataViewModel?.metadataRows;
      if (rows?.[0]?.metadataParts?.[0]?.text?.content) {
        channel = rows[0].metadataParts[0].text.content;
      }
      push(toVideo(lockup.contentId, title, duration, channel));
    }
  });

  return videos;
}

function findPlaylistTitle(root) {
  let title = "";
  walk(root, (node) => {
    if (title) return;
    const header = node.pageHeaderViewModel;
    const value =
      header?.title?.dynamicTextViewModel?.text?.content ||
      header?.title?.runs?.[0]?.text;
    if (value) title = value;
  });
  return title;
}

async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: YOUTUBE_HEADERS,
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`YouTube returned ${res.status}`);
  return res.text();
}

async function loadPlaylist(playlistId) {
  if (/^RD/.test(playlistId) && playlistId.length >= 13) {
    const seed = playlistId.slice(2, 13);
    if (/^[A-Za-z0-9_-]{11}$/.test(seed)) {
      try {
        const html = await fetchHtml(
          `https://www.youtube.com/watch?v=${seed}&list=${encodeURIComponent(
            playlistId
          )}&hl=en&gl=US`
        );
        const data = parseInitialData(html);
        if (data) {
          const videos = collectPlaylistVideos(data);
          if (videos.length) {
            return {
              playlistId,
              title: "YouTube Mix",
              videos: videos.slice(0, 50),
            };
          }
        }
      } catch {
        // Fall back to the playlist page below.
      }
    }
  }

  const html = await fetchHtml(
    `https://www.youtube.com/playlist?list=${encodeURIComponent(
      playlistId
    )}&hl=en&gl=US`
  );
  const data = parseInitialData(html);
  if (!data) throw new Error("Could not read playlist");
  const videos = collectPlaylistVideos(data);
  return {
    playlistId,
    title: findPlaylistTitle(data) || "YouTube playlist",
    videos: videos.slice(0, 50),
  };
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const playlistId = (searchParams.get("id") || "").trim();
  if (!playlistId) {
    return Response.json({ error: "Missing playlist id" }, { status: 400 });
  }
  if (!/^[A-Za-z0-9_-]{2,80}$/.test(playlistId)) {
    return Response.json({ error: "Invalid playlist id" }, { status: 400 });
  }
  try {
    const data = await loadPlaylist(playlistId);
    if (!data.videos.length) {
      return Response.json(
        { error: "No videos found in that playlist" },
        { status: 404 }
      );
    }
    return Response.json(data);
  } catch {
    return Response.json(
      {
        error:
          "Could not load this playlist right now. Try again or paste a single video link.",
      },
      { status: 502 }
    );
  }
}
