import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
let apiPromise = null;
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve();
  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        resolve();
      };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(s);
    });
  }
  return apiPromise;
}
/** Plays a lesson from YouTube (via the IFrame API, so timestamps work) or a direct video file. */
const LessonPlayer = forwardRef(function LessonPlayer({ url, youtubeId, onTime, onDuration }, ref) {
  const videoRef = useRef(null);
  const hostRef = useRef(null);
  const ytRef = useRef(null);
  useImperativeHandle(ref, () => ({
    getCurrentTime: () => (youtubeId ? (ytRef.current?.getCurrentTime() ?? 0) : (videoRef.current?.currentTime ?? 0)),
    seek: (t) => {
      if (youtubeId) ytRef.current?.seekTo(t, true);
      else if (videoRef.current) videoRef.current.currentTime = t;
    },
    pause: () => {
      if (youtubeId) ytRef.current?.pauseVideo();
      else videoRef.current?.pause();
    },
  }));
  useEffect(() => {
    if (!youtubeId || !hostRef.current) return undefined;
    let cancelled = false;
    let timer;
    const mount = document.createElement("div");
    hostRef.current.appendChild(mount);
    void loadYouTubeApi().then(() => {
      if (cancelled || !window.YT) return;
      ytRef.current = new window.YT.Player(mount, {
        videoId: youtubeId,
        width: "100%",
        height: "100%",
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: () => {
            const d = ytRef.current?.getDuration() ?? 0;
            if (d > 0) onDuration?.(d);
            timer = setInterval(() => onTime(ytRef.current?.getCurrentTime() ?? 0), 500);
          },
        },
      });
    });
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      ytRef.current?.destroy();
      ytRef.current = null;
      mount.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [youtubeId]);
  if (youtubeId) {
    return <div ref={hostRef} className="player-frame" />;
  }
  return (
    <video
      ref={videoRef}
      src={url}
      controls
      preload="metadata"
      playsInline
      className="player-frame"
      onTimeUpdate={(e) => onTime(e.currentTarget.currentTime)}
      onLoadedMetadata={(e) => onDuration?.(e.currentTarget.duration)}
    />
  );
});

export default LessonPlayer;
