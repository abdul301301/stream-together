import React, { useEffect, useRef, useState } from "react";
import useAuth from "context/AuthContext";
import useChannel from "context/ChannelContext";
import useMember from "context/MemberContext";
import useUser from "context/UserContext";
import YouTube from "react-youtube";
import useTrack from "context/TrackContext";
import { getStreamProvider, parseVimeoId } from "helpers";
import { sendRoomEvent, subscribeRoom } from "helpers/realtime";
import { BiCollapse, BiExpand } from "react-icons/bi";

const VIDEO_REACTIONS = ["❤️", "😂", "🔥", "👏", "😮", "😢"];

const Player = () => {
  const PLAY_DELAY = 1; // seconds
  const wrapperRef = useRef<any>(null);
  const videoRef = useRef<any>(null);
  const vimeoIframeRef = useRef<any>(null);
  const vimeoTime = useRef(0);
  const reactionIdRef = useRef(0);
  const playbackSampleRef = useRef<any>({ trackId: null, time: null, at: 0 });
  const lastSeekSyncRef = useRef(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [videoReactions, setVideoReactions] = useState<any[]>([]);
  const { userId } = useAuth();
  const { tracks, playNextTrack } = useTrack();
  const {
    channels,
    selectedChannel,
    playTrack,
    pauseTrack,
    seekTrack,
    player,
    setVideoTitle,
    setPlayerState,
    setChannelPresenceState,
    updateChannel,
  } = useChannel();
  const { members } = useMember();
  const { users } = useUser();
  const { position, is_playing, start_at, track_id } =
    channels[selectedChannel] || {};
  const currentUserName = users?.[userId]?.name || "Member";
  const track = tracks[selectedChannel]?.[track_id];
  const trackId = track?.track_id;
  const provider = getStreamProvider(trackId, track?.metadata);
  const isYouTube = provider === "youtube";
  const isVimeo = provider === "vimeo";
  const isDrive = provider === "gdrive";
  const vimeoId = isVimeo ? parseVimeoId(trackId) : null;

  const userMembership = Object.values<any>(members).find(
    (member) =>
      member.user_id === userId && member.channel_id === selectedChannel
  );
  const canControl = ["admin", "creator"].includes(userMembership?.role);

  useEffect(() => {
    const onChange = () =>
      setIsFullscreen(document.fullscreenElement === wrapperRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = async () => {
    const element = wrapperRef.current;
    if (!element) return;
    try {
      if (document.fullscreenElement === element) {
        await document.exitFullscreen();
      } else if (element.requestFullscreen) {
        await element.requestFullscreen();
      }
    } catch (error) {
      // Fullscreen can be blocked by the browser; keep the normal view.
    }
  };

  const getCurrentTime = () => {
    if (!start_at) return 0;
    const now = Date.now();
    const startAt = new Date(start_at);
    return Math.max(0, (now - startAt.getTime()) / 1000);
  };

  const playNextIfAny = async () => {
    if (!track || !canControl) return;
    const result = await playNextTrack(selectedChannel, track.id);
    if (result?.channel) {
      updateChannel(result.channel);
    }
  };

  const addVideoReaction = (payload: any) => {
    if (!payload) return;
    const id =
      payload.id ||
      `reaction-${Date.now()}-${reactionIdRef.current++}`;
    const item = {
      id,
      emoji: payload.emoji || "❤️",
      name: payload.name || "",
      left:
        typeof payload.left === "number"
          ? Math.max(6, Math.min(90, payload.left))
          : 50,
      drift: typeof payload.drift === "number" ? payload.drift : 0,
    };
    setVideoReactions((previous) => {
      if (previous.some((reaction) => reaction.id === id)) return previous;
      return [...previous.slice(-24), item];
    });
    window.setTimeout(() => {
      setVideoReactions((previous) =>
        previous.filter((reaction) => reaction.id !== id)
      );
    }, 2300);
  };

  const sendVideoReaction = (emoji: string) => {
    if (!selectedChannel || !trackId) return;
    const id = `reaction-${Date.now()}-${reactionIdRef.current++}`;
    const payload = {
      id,
      emoji,
      name: currentUserName,
      userId,
      left: Math.round(12 + Math.random() * 72),
      drift: Math.round((Math.random() - 0.5) * 70),
    };
    addVideoReaction(payload);
    sendRoomEvent(selectedChannel, userId, "video:reaction", payload);
  };

  useEffect(() => {
    if (!selectedChannel || !userId) return;
    const unsubscribe = subscribeRoom(selectedChannel, userId, (event, payload) => {
      if (event === "video:reaction") {
        addVideoReaction(payload);
      }
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedChannel, userId]);

  const postVimeo = (method: any, value?: any) => {
    const win = vimeoIframeRef.current?.contentWindow;
    if (!win) return;
    const message = value === undefined ? { method } : { method, value };
    win.postMessage(JSON.stringify(message), "*");
  };

  const latest = useRef<any>({});
  latest.current = {
    is_playing,
    position,
    track,
    tracks,
    trackId,
    selectedChannel,
    canControl,
    playTrack,
    pauseTrack,
    seekTrack,
    playNextTrack,
    setPlayerState,
    setVideoTitle,
    setChannelPresenceState,
    player,
    getCurrentTime,
    playNextIfAny,
  };

  // Reset seek detection whenever shared playback state changes so synced
  // seeks from another device/admin are not mistaken for a local seek.
  useEffect(() => {
    playbackSampleRef.current = {
      trackId: trackId ?? null,
      time: null,
      at: 0,
    };
  }, [trackId, position, is_playing, start_at]);

  // ------- YouTube handlers -------
  const onReady = (e) => {
    player.current = e.target;
    playbackSampleRef.current = {
      trackId: latest.current.trackId ?? null,
      time: null,
      at: 0,
    };
    setVideoTitle(e.target.videoTitle);
    const s = latest.current;
    if (!s.is_playing) {
      e.target.seekTo(s.position || 0);
      e.target.pauseVideo();
    } else {
      e.target.seekTo(
        (s.position || 0) + s.getCurrentTime() + PLAY_DELAY
      );
      e.target.playVideo();
    }
  };

  const onStateChange = (e) => {
    const ENDED = (window as any).YT.PlayerState.ENDED;
    const PLAYING = (window as any).YT.PlayerState.PLAYING;
    const PAUSED = (window as any).YT.PlayerState.PAUSED;
    const playerTime = e.target.getCurrentTime();
    const duration = e.target.getDuration();
    const pauseStates = [PAUSED, ENDED];

    if (e.data === ENDED) {
      playNextIfAny();
      return;
    }

    if (e.data === PLAYING) {
      setChannelPresenceState(true);
    } else {
      setChannelPresenceState(false);
    }

    if (document.hidden) {
      if (e.data === PLAYING && !is_playing) {
        e.target.pauseVideo();
      } else if (pauseStates.includes(e.data) && is_playing) {
        e.target.playVideo();
      }
      return;
    }

    setPlayerState(e.data);

    if (!canControl) return;
    if (e.data === PLAYING && !is_playing) {
      playTrack({ position: playerTime, duration });
    } else if (pauseStates.includes(e.data) && is_playing) {
      pauseTrack({ position: playerTime, duration });
    }
  };

  // ------- Direct video handlers -------
  const onVideoLoaded = () => {
    const video = videoRef.current;
    if (!video) return;
    const s = latest.current;
    playbackSampleRef.current = {
      trackId: s.trackId ?? null,
      time: null,
      at: 0,
    };
    player.current = {
      playVideo: () => video.play().catch(() => {}),
      pauseVideo: () => video.pause(),
      seekTo: (time) => {
        if (Number.isFinite(time)) video.currentTime = time;
      },
      getCurrentTime: () => video.currentTime || 0,
      getDuration: () => video.duration || 0,
      getVideoData: () => ({ title: track?.metadata?.title || "" }),
    };
    setVideoTitle(s.track?.metadata?.title || "Video");
    if (!s.is_playing) {
      video.currentTime = s.position || 0;
      video.pause();
      setPlayerState(2);
    } else {
      video.currentTime =
        (s.position || 0) + s.getCurrentTime() + PLAY_DELAY;
      video.play().catch(() => {});
      setPlayerState(1);
    }
  };

  const onVideoPlay = () => {
    setPlayerState(1);
    setChannelPresenceState(true);
    const video = videoRef.current;
    if (canControl && video && !is_playing) {
      playTrack({
        position: video.currentTime || 0,
        duration: video.duration || 0,
      });
    }
  };

  const onVideoPause = () => {
    setPlayerState(2);
    setChannelPresenceState(false);
    const video = videoRef.current;
    if (canControl && is_playing) {
      pauseTrack({
        position: video?.currentTime ?? position,
        duration: video?.duration ?? undefined,
      });
    }
  };

  const onVideoSeeked = () => {
    const video = videoRef.current;
    const s = latest.current;
    if (!video || !s.canControl) return;
    const actual = Number(video.currentTime);
    if (!Number.isFinite(actual)) return;
    const expected =
      (s.position || 0) + (s.is_playing ? s.getCurrentTime() : 0);
    if (Math.abs(actual - expected) < 0.75) return;
    const now = Date.now();
    if (now - lastSeekSyncRef.current < 250) return;
    lastSeekSyncRef.current = now;
    let duration: number | undefined;
    if (Number.isFinite(Number(video.duration)) && video.duration > 0) {
      duration = Number(video.duration);
    }
    s.seekTrack?.({
      position: actual,
      duration,
      isPlaying: Boolean(s.is_playing),
    });
    playbackSampleRef.current = {
      trackId: s.trackId ?? null,
      time: null,
      at: now,
    };
  };

  const onVideoEnded = () => {
    setPlayerState(0);
    playNextIfAny();
  };

  // ------- Vimeo messaging bridge -------
  useEffect(() => {
    if (!isVimeo || !vimeoId) return;
    const post = (method: any, value?: any) => {
      const win = vimeoIframeRef.current?.contentWindow;
      if (!win) return;
      const message = value === undefined ? { method } : { method, value };
      win.postMessage(JSON.stringify(message), "*");
    };

    const onMessage = (event) => {
      if (!event.origin.includes("player.vimeo.com")) return;
      let data = event.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch (error) {
          return;
        }
      }
      if (!data || typeof data !== "object") return;
      const s = latest.current;

      if (data.method === "getCurrentTime" && typeof data.value === "number") {
        vimeoTime.current = data.value;
        return;
      }

      if (data.event === "ready") {
        s.player.current = {
          playVideo: () => post("play"),
          pauseVideo: () => post("pause"),
          seekTo: (time) => {
            if (Number.isFinite(time)) {
              post("setCurrentTime", time);
              vimeoTime.current = time;
            }
          },
          getCurrentTime: () => vimeoTime.current || 0,
          getDuration: () => 0,
          getVideoData: () => ({ title: s.track?.metadata?.title || "" }),
        };
        post("addEventListener", "play");
        post("addEventListener", "pause");
        post("addEventListener", "ended");
        if (s.is_playing) {
          post("setCurrentTime", s.position + s.getCurrentTime() + PLAY_DELAY);
          post("play");
        } else {
          post("setCurrentTime", s.position);
          post("pause");
        }
        return;
      }

      if (data.event === "play") {
        s.setPlayerState(1);
        s.setChannelPresenceState(true);
        if (s.canControl && !s.is_playing) {
          s.playTrack({
            position: vimeoTime.current || 0,
            duration: latest.current.player.current?.getDuration?.() || 0,
          });
        }
        return;
      }

      if (data.event === "pause") {
        s.setPlayerState(2);
        s.setChannelPresenceState(false);
        if (s.canControl && s.is_playing) {
          s.pauseTrack({ position: vimeoTime.current || 0 });
        }
        return;
      }

      if (data.event === "ended") {
        s.setPlayerState(0);
        s.playNextIfAny?.();
      }
    };

    window.addEventListener("message", onMessage);
    const tickId = setInterval(() => {
      if (latest.current.is_playing) vimeoTime.current += 1;
      post("getCurrentTime");
    }, 1000);

    return () => {
      window.removeEventListener("message", onMessage);
      clearInterval(tickId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVimeo, vimeoId]);

  useEffect(() => {
    const syncedPosition =
      (position || 0) + (is_playing ? getCurrentTime() : 0);
    if (isVimeo) {
      postVimeo("setCurrentTime", syncedPosition);
      vimeoTime.current = syncedPosition;
      return;
    }
    if (!player.current || isDrive) return;
    try {
      if (isYouTube) {
        if (!player.current?.h || !player.current?.g) return;
        player.current?.seekTo?.(syncedPosition);
      } else if (videoRef.current) {
        videoRef.current.currentTime = syncedPosition;
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position, is_playing, start_at, isDrive, trackId]);

  useEffect(() => {
    if (isVimeo) {
      postVimeo(is_playing ? "play" : "pause");
      return;
    }
    if (isDrive) return;
    const currentPlayer = player.current;
    if (!currentPlayer) return;
    try {
      if (!is_playing) {
        currentPlayer.pauseVideo?.();
      } else {
        currentPlayer.playVideo?.();
      }
    } catch (error) {
      // Player can still be loading; onReady handles the next sync.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [is_playing, start_at, isVimeo, isDrive, trackId]);

  useEffect(() => {
    if (!is_playing || isDrive || !trackId || canControl) return;
    const intervalId = setInterval(() => {
      const s = latest.current;
      if (!s.is_playing) return;
      const currentPlayer = s.player?.current;
      if (
        !currentPlayer ||
        typeof currentPlayer.getCurrentTime !== "function" ||
        typeof currentPlayer.seekTo !== "function"
      ) {
        return;
      }
      const expected = (s.position || 0) + s.getCurrentTime();
      const actual = currentPlayer.getCurrentTime();
      if (!Number.isFinite(actual) || !Number.isFinite(expected)) return;
      if (Math.abs(expected - actual) > 1.5) {
        try {
          currentPlayer.seekTo(expected);
        } catch (error) {
          // Ignore transient seek errors while the player is loading.
        }
      }
    }, 2000);
    return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [is_playing, position, trackId, isDrive, canControl]);

  // When a phone returns from the background (or reconnects), jump straight
  // to the shared timestamp instead of waiting for the next drift check.
  useEffect(() => {
    const resyncNow = () => {
      if (document.hidden) return;
      const s = latest.current;
      if (!s.trackId || s.isDrive) return;
      const syncedPosition =
        (s.position || 0) + (s.is_playing ? s.getCurrentTime() : 0);
      playbackSampleRef.current = {
        trackId: s.trackId,
        time: null,
        at: 0,
      };
      if (isVimeo) {
        postVimeo(isVimeo ? "setCurrentTime" : "", syncedPosition);
        // Vimeo readiness is handled by its message bridge.
        return;
      }
      const currentPlayer = s.player?.current;
      if (!currentPlayer) return;
      try {
        currentPlayer.seekTo?.(syncedPosition);
        if (s.is_playing) currentPlayer.playVideo?.();
        else currentPlayer.pauseVideo?.();
      } catch (error) {
        // Ignore transient seek/play errors while the player is loading.
      }
    };
    document.addEventListener("visibilitychange", resyncNow);
    window.addEventListener("focus", resyncNow);
    window.addEventListener("online", resyncNow);
    return () => {
      document.removeEventListener("visibilitychange", resyncNow);
      window.removeEventListener("focus", resyncNow);
      window.removeEventListener("online", resyncNow);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVimeo, isDrive]);

  // Controllers can seek anywhere using the player controls. YouTube/Vimeo
  // do not expose a seek event, so detect a jump in playhead and broadcast it
  // to the channel so every member restarts from the same timestamp.
  useEffect(() => {
    if (!canControl || !trackId || isDrive) return;
    const intervalId = setInterval(() => {
      const s = latest.current;
      if (!s.trackId) return;
      const currentPlayer = s.player?.current;
      if (
        !currentPlayer ||
        typeof currentPlayer.getCurrentTime !== "function"
      ) {
        return;
      }
      let actual = NaN;
      try {
        actual = Number(currentPlayer.getCurrentTime());
      } catch (error) {
        return;
      }
      if (!Number.isFinite(actual)) return;
      const now = Date.now();
      const sample = playbackSampleRef.current;
      if (sample.trackId === s.trackId && sample.time !== null) {
        const elapsed = Math.max(0, (now - sample.at) / 1000);
        const delta = actual - sample.time;
        const seekedBackward = delta < -1.5;
        const seekedForward = delta > elapsed + 2;
        if (
          (seekedBackward || seekedForward) &&
          now - lastSeekSyncRef.current > 900
        ) {
          lastSeekSyncRef.current = now;
          let duration: number | undefined;
          try {
            const value =
              typeof currentPlayer.getDuration === "function"
                ? Number(currentPlayer.getDuration())
                : NaN;
            if (Number.isFinite(value) && value > 0) duration = value;
          } catch (error) {
            duration = undefined;
          }
          s.seekTrack?.({
            position: actual,
            duration,
            isPlaying: Boolean(s.is_playing),
          });
          playbackSampleRef.current = {
            trackId: s.trackId,
            time: null,
            at: now,
          };
          return;
        }
      }
      playbackSampleRef.current = {
        trackId: s.trackId,
        time: actual,
        at: now,
      };
    }, 500);
    return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canControl, trackId, isDrive]);

  return (
    <div
      ref={wrapperRef}
      className="stream-player relative w-full aspect-video overflow-hidden bg-black"
    >
      {trackId && isYouTube && (
        <YouTube
          videoId={trackId}
          className="w-full h-full"
          iframeClassName={`w-full h-full ${
            canControl ? "" : "pointer-events-none"
          }`}
          opts={{
            width: "100%",
            height: "100%",
            playerVars: {
              autoplay: 1,
              enablejsapi: 1,
              disablekb: 1,
              origin: process.env.NEXT_PUBLIC_BASE_URL,
            },
          }}
          onReady={onReady}
          onStateChange={onStateChange}
        />
      )}
      {trackId && isVimeo && vimeoId && (
        <iframe
          key={vimeoId}
          ref={vimeoIframeRef}
          src={`https://player.vimeo.com/video/${vimeoId}?api=1&autoplay=1&controls=${
            canControl ? 1 : 0
          }&title=0&byline=0&portrait=0`}
          className={`w-full h-full bg-black ${
            canControl ? "" : "pointer-events-none"
          }`}
          allow="autoplay; fullscreen; picture-in-picture"
          title={track?.metadata?.title || "Vimeo video"}
        />
      )}
      {trackId && isDrive && (
        <iframe
          key={trackId}
          src={`https://drive.google.com/file/d/${trackId}/preview`}
          className={`w-full h-full bg-black ${
            canControl ? "" : "pointer-events-none"
          }`}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          title={track?.metadata?.title || "Google Drive video"}
        />
      )}
      {trackId && !isYouTube && !isVimeo && !isDrive && (
        <video
          key={trackId}
          ref={videoRef}
          src={trackId}
          className={`w-full h-full object-contain bg-black ${
            canControl ? "" : "pointer-events-none"
          }`}
          controls={canControl}
          playsInline
          onLoadedMetadata={onVideoLoaded}
          onPlay={onVideoPlay}
          onPause={onVideoPause}
          onSeeked={onVideoSeeked}
          onEnded={onVideoEnded}
        />
      )}
      {trackId && (
        <>
          <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
            {videoReactions.map((reaction) => (
              <span
                key={reaction.id}
                className="video-reaction-float absolute bottom-[16%] flex select-none flex-col items-center gap-0.5 text-3xl sm:text-4xl drop-shadow-lg"
                style={
                  {
                    left: `${reaction.left}%`,
                    "--drift": `${reaction.drift}px`,
                  } as any
                }
                aria-hidden="true"
              >
                <span>{reaction.emoji}</span>
                {reaction.name && (
                  <span className="rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                    {reaction.name}
                  </span>
                )}
              </span>
            ))}
          </div>
          <div className="absolute top-3 left-3 z-30 flex items-center gap-0.5 rounded-full bg-black/55 px-1.5 py-1 backdrop-blur-sm">
            {VIDEO_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  sendVideoReaction(emoji);
                }}
                title={`React ${emoji}`}
                aria-label={`React with ${emoji}`}
                className="flex h-8 w-8 items-center justify-center rounded-full text-lg transition hover:scale-110 hover:bg-white/15"
              >
                {emoji}
              </button>
            ))}
          </div>
        </>
      )}
      {trackId && (
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen player"}
          title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          className="absolute top-2 right-2 z-20 flex h-9 w-9 items-center justify-center rounded-lg bg-black/65 text-white shadow-lg hover:bg-black/85 backdrop-blur-sm"
        >
          {isFullscreen ? (
            <BiCollapse className="text-xl" />
          ) : (
            <BiExpand className="text-xl" />
          )}
        </button>
      )}
    </div>
  );
};

export default Player;
