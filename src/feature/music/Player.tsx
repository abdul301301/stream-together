import React, { useEffect, useRef } from "react";
import useAuth from "context/AuthContext";
import useChannel from "context/ChannelContext";
import useMember from "context/MemberContext";
import YouTube from "react-youtube";
import useTrack from "context/TrackContext";
import { getStreamProvider, parseVimeoId } from "helpers";

const Player = () => {
  const PLAY_DELAY = 1; // seconds
  const videoRef = useRef<any>(null);
  const vimeoIframeRef = useRef<any>(null);
  const vimeoTime = useRef(0);
  const { userId } = useAuth();
  const { tracks, playNextTrack } = useTrack();
  const {
    channels,
    selectedChannel,
    playTrack,
    pauseTrack,
    player,
    setVideoTitle,
    setPlayerState,
    setChannelPresenceState,
  } = useChannel();
  const { members } = useMember();
  const { position, is_playing, start_at, track_id } = channels[selectedChannel];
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

  const getCurrentTime = () => {
    if (!start_at) return 0;
    const now = Date.now();
    const startAt = new Date(start_at);
    return Math.max(0, (now - startAt.getTime()) / 1000);
  };

  const playNextIfAny = () => {
    if (!track) return;
    const nextTrack = Object.values<any>(tracks[selectedChannel] || {}).find(
      (tr) => tr.position === track.position + 1
    );
    if (nextTrack) {
      playNextTrack(selectedChannel);
    }
  };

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
    selectedChannel,
    playTrack,
    pauseTrack,
    playNextTrack,
    setPlayerState,
    setVideoTitle,
    setChannelPresenceState,
    player,
    getCurrentTime,
  };

  // ------- YouTube handlers -------
  const onReady = (e) => {
    player.current = e.target;
    setVideoTitle(e.target.videoTitle);
    if (!is_playing) {
      e.target.seekTo(position);
      e.target.pauseVideo();
    } else {
      e.target.seekTo(position + getCurrentTime() + PLAY_DELAY);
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

    if (e.data === PLAYING && !is_playing) {
      playTrack({ position: playerTime, duration });
    } else if (pauseStates.includes(e.data) && is_playing) {
      pauseTrack();
    }
  };

  // ------- Direct video handlers -------
  const onVideoLoaded = () => {
    const video = videoRef.current;
    if (!video) return;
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
    setVideoTitle(track?.metadata?.title || "Video");
    if (!is_playing) {
      video.currentTime = position || 0;
      video.pause();
      setPlayerState(2);
    } else {
      video.currentTime = (position || 0) + getCurrentTime() + PLAY_DELAY;
      video.play().catch(() => {});
      setPlayerState(1);
    }
  };

  const onVideoPlay = () => {
    setPlayerState(1);
    setChannelPresenceState(true);
    const video = videoRef.current;
    if (video && !is_playing) {
      playTrack({
        position: video.currentTime || 0,
        duration: video.duration || 0,
      });
    }
  };

  const onVideoPause = () => {
    setPlayerState(2);
    setChannelPresenceState(false);
    if (is_playing) {
      pauseTrack();
    }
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
          getCurrentTime: () => vimeoTime.current,
          getDuration: () => 0,
          getVideoData: () => ({ title: s.track?.metadata?.title || "" }),
        };
        s.setVideoTitle(s.track?.metadata?.title || "Video");
        if (!s.is_playing) {
          const target = s.position || 0;
          vimeoTime.current = target;
          post("setCurrentTime", target);
          post("pause");
          s.setPlayerState(2);
        } else {
          const target = (s.position || 0) + s.getCurrentTime() + PLAY_DELAY;
          vimeoTime.current = target;
          post("setCurrentTime", target);
          post("play");
          s.setPlayerState(1);
        }
        post("getCurrentTime");
      } else if (data.event === "play") {
        s.setPlayerState(1);
        s.setChannelPresenceState(true);
        if (!s.is_playing) {
          s.playTrack({
            position: vimeoTime.current || s.position || 0,
            duration: 0,
          });
        }
      } else if (data.event === "pause") {
        s.setPlayerState(2);
        s.setChannelPresenceState(false);
        if (s.is_playing) s.pauseTrack();
      } else if (data.event === "ended") {
        s.setPlayerState(0);
        const next = Object.values<any>(s.tracks[s.selectedChannel] || {}).find(
          (tr) => tr.position === (s.track?.position ?? -99) + 1
        );
        if (next) s.playNextTrack(s.selectedChannel);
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
    if (isVimeo) {
      postVimeo(is_playing ? "play" : "pause");
      return;
    }
    if (isYouTube || isDrive) return;
    const video = videoRef.current;
    if (!video) return;
    if (!is_playing) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [is_playing, isYouTube, isVimeo, isDrive, trackId]);

  useEffect(() => {
    if (isVimeo) {
      postVimeo("setCurrentTime", position);
      vimeoTime.current = position || 0;
      return;
    }
    if (!player.current || isDrive) return;
    try {
      if (isYouTube) {
        if (!player.current?.h || !player.current?.g) return;
        player.current?.seekTo?.(position);
      } else if (videoRef.current) {
        videoRef.current.currentTime = position || 0;
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position, isDrive]);

  return (
    <div className="min-h-[220px] bg-neutral-900">
      {trackId && isYouTube && (
        <YouTube
          videoId={trackId}
          iframeClassName={canControl ? "" : "pointer-events-none"}
          opts={{
            width: "100%",
            height: "220px",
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
          className={`w-full h-[220px] bg-black ${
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
          className="w-full h-[220px] bg-black"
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
          className={`w-full h-[220px] bg-black ${canControl ? "" : "pointer-events-none"}`}
          controls={canControl}
          playsInline
          onLoadedMetadata={onVideoLoaded}
          onPlay={onVideoPlay}
          onPause={onVideoPause}
          onEnded={onVideoEnded}
        />
      )}
    </div>
  );
};

export default Player;
