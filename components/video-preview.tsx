"use client";

import { useEffect, useRef, useState } from "react";

const YOUTUBE_ORIGIN = "https://www.youtube-nocookie.com";

export function VideoPreview({ videoId, title, thumbnail, start }: {
  videoId: string;
  title: string;
  thumbnail: string;
  start?: number;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLIFrameElement>(null);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [src, setSrc] = useState<string | null>(null);

  // Load the player underneath the thumbnail once the video nears the viewport,
  // so a click only has to tell an already-loaded player to play.
  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setMounted(true);
        observer.disconnect();
      }
    }, { rootMargin: "400px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const params = new URLSearchParams({ enablejsapi: "1", rel: "0", playsinline: "1", origin: window.location.origin });
    if (start) params.set("start", String(start));
    setSrc(YOUTUBE_ORIGIN + "/embed/" + videoId + "?" + params);

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== YOUTUBE_ORIGIN || event.source !== player.current?.contentWindow) return;
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (data?.event === "onReady" || data?.event === "initialDelivery") setReady(true);
      } catch {
        // Not a player message.
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [mounted, videoId, start]);

  useEffect(() => {
    if (!ready || !playing) return;
    player.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "playVideo", args: [] }), YOUTUBE_ORIGIN);
    player.current?.focus();
  }, [ready, playing]);

  const listen = () => {
    player.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: videoId, channel: "widget" }), YOUTUBE_ORIGIN);
  };

  return (
    <div className="video-preview">
      <div className="video-frame" ref={frame}>
        {src && (
          <iframe
            ref={player}
            src={src}
            title={title}
            onLoad={listen}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            inert={!playing}
          />
        )}
        {!playing && (
          <button
            className="video-play"
            type="button"
            onClick={() => {
              setMounted(true);
              setPlaying(true);
            }}
            aria-label={"Play " + title}
          >
            <img src={thumbnail} alt="" width="1280" height="720" loading="lazy" />
            <span className="video-play-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="m9 5 11 7-11 7Z" /></svg>
            </span>
          </button>
        )}
      </div>
      <a className="video-fallback" href={"https://www.youtube.com/watch?v=" + videoId + (start ? "&t=" + start + "s" : "")} target="_blank" rel="noopener noreferrer">Watch on YouTube</a>
    </div>
  );
}
