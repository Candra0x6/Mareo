"use client";

import { useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/ui/Icons";

export function AudioPitch({ src }: { src: string | null }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  if (!src) return null;

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      void audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
  };

  return (
    <>
      <button type="button" className="sb-button sb-button--ghost" onClick={toggle} aria-pressed={playing}>
        {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
        {playing ? "Pause the pitch" : "Hear the pitch"}
      </button>
      <audio
        ref={audioRef}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
    </>
  );
}
