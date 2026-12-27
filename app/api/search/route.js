const YOUTUBE_HEADERS = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "accept-language": "en-US,en;q=0.9",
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

function parseVideos(root) {
  const videos = [];
  const seen = new Set();
  walk(root, (node) => {
    const video = node.videoRenderer;
    if (!video || !video.videoId || seen.has(video.videoId)) return;
    seen.add(video.videoId);
    const id = video.videoId;
    videos.push({
      videoId: id,
      title: textOf(video.title) || `YouTube video ${id}`,
      channel:
        textOf(video.ownerText) || textOf(video.longBylineText) || "",
      thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
      duration: textOf(video.lengthText),
      views: textOf(video.viewCountText) || textOf(video.shortViewCountText),
      published: textOf(video.publishedTimeText),
      url: `https://www.youtube.com/watch?v=${id}`,
    });
  });
  return videos;
}

function firstContinuation(root) {
  let token = null;
  walk(root, (node) => {
    if (!token && node.continuationCommand?.token) {
      token = node.continuationCommand.token;
    }
  });
  return token;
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

function encodeNext(continuation, clientVersion) {
  return Buffer.from(JSON.stringify({ continuation, clientVersion })).toString(
    "base64url"
  );
}

function decodeNext(value) {
  try {
    const data = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    if (data?.continuation) return data;
  } catch {
    // Treat a bad token as missing.
  }
  return null;
}

async function searchMore(nextToken) {
  const decoded = decodeNext(nextToken);
  if (!decoded) return { error: "Invalid page token", status: 400 };

  const res = await fetch("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
    method: "POST",
    headers: { ...YOUTUBE_HEADERS, "content-type": "application/json" },
    body: JSON.stringify({
      context: {
        client: {
          clientName: "WEB",
          clientVersion: decoded.clientVersion || "",
          hl: "en",
          gl: "US",
        },
      },
      continuation: decoded.continuation,
    }),
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`YouTube returned ${res.status}`);
  const data = await res.json();
  const videos = parseVideos(data);
  const token = firstContinuation(data);
  return {
    videos,
    next: token ? encodeNext(token, decoded.clientVersion) : null,
  };
}

async function searchFirstPage(query) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    query
  )}&hl=en&gl=US`;
  const res = await fetch(url, {
    headers: YOUTUBE_HEADERS,
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`YouTube returned ${res.status}`);
  const html = await res.text();
  const data = parseInitialData(html);
  if (!data) throw new Error("Could not read search results");

  const videos = parseVideos(data);
  const clientVersion =
    html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1] || "";
  const token = firstContinuation(data);
  return {
    videos,
    next: token ? encodeNext(token, clientVersion) : null,
  };
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();
  const nextToken = searchParams.get("continuation");

  try {
    if (nextToken) {
      const result = await searchMore(nextToken);
      if (result.error) {
        return Response.json(
          { error: result.error },
          { status: result.status || 400 }
        );
      }
      return Response.json(result);
    }

    if (!query) {
      return Response.json({ error: "Type something to search" }, { status: 400 });
    }
    if (query.length > 120) {
      return Response.json({ error: "Search text is too long" }, { status: 400 });
    }

    return Response.json(await searchFirstPage(query));
  } catch {
    return Response.json(
      {
        error:
          "Video search is not available right now. Try again or paste a link.",
      },
      { status: 502 }
    );
  }
}
