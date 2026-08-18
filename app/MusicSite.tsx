"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const tracks = [
  {
    title: "Afterglow Prayer",
    artist: "Kamnh",
    length: "03:48",
    mood: "低频 / 人声切片",
  },
  {
    title: "Orange Smoke",
    artist: "Late Room",
    length: "04:12",
    mood: "暗场 / 合成器",
  },
  {
    title: "Neon Alone",
    artist: "North Exit",
    length: "02:56",
    mood: "节拍 / 夜行",
  },
];

const waveform = [34, 52, 28, 72, 46, 82, 38, 64, 92, 44, 68, 36, 76, 54, 88, 42];

function formatTime(value: number) {
  if (!Number.isFinite(value)) return "00:00";

  const minutes = Math.floor(value / 60)
    .toString()
    .padStart(2, "0");
  const seconds = Math.floor(value % 60)
    .toString()
    .padStart(2, "0");

  return `${minutes}:${seconds}`;
}

export function MusicSite() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.72);

  const currentTrack = tracks[0];
  const progressLabel = useMemo(() => formatTime(progress), [progress]);
  const durationLabel = useMemo(() => formatTime(duration), [duration]);
  const progressPercent = duration ? `${(progress / duration) * 100}%` : "0%";

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTime = () => setProgress(audio.currentTime);
    const handleMeta = () => setDuration(audio.duration);
    const handleEnded = () => setIsPlaying(false);

    audio.addEventListener("timeupdate", handleTime);
    audio.addEventListener("loadedmetadata", handleMeta);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", handleTime);
      audio.removeEventListener("loadedmetadata", handleMeta);
      audio.removeEventListener("ended", handleEnded);
    };
  }, []);

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      await audio.play();
      setIsPlaying(true);
      return;
    }

    audio.pause();
    setIsPlaying(false);
  };

  const seek = (value: string) => {
    const audio = audioRef.current;
    if (!audio) return;

    const nextTime = Number(value);
    audio.currentTime = nextTime;
    setProgress(nextTime);
  };

  return (
    <main className="site-shell">
      <audio ref={audioRef} src="/Kamnh.mp3" preload="metadata" />

      <section className="poster-hero" aria-label="暮声电台音乐海报">
        <div className="poster-image" />
        <div className="poster-vignette" />

        <header className="topbar">
          <a className="brand" href="#top" aria-label="暮声电台首页">
            <span className="brand-mark" aria-hidden="true" />
            <span>暮声电台</span>
          </a>
          <nav className="nav-links" aria-label="主导航">
            <a href="#listen">收听</a>
            <a href="#queue">曲目</a>
            <a href="#journal">现场</a>
          </nav>
        </header>

        <div className="hero-content" id="top">
          <p className="eyebrow">AFTERGLOW SESSIONS / 01</p>
          <h1>把夜色调成一首慢歌</h1>
          <p className="hero-copy">
            低光、橙雾、留白的人声采样。暮声电台为深夜独处准备一场不急着结束的播放。
          </p>

          <div className="hero-actions" id="listen">
            <button className="play-button" type="button" onClick={togglePlayback}>
              <span aria-hidden="true">{isPlaying ? "II" : ">"}</span>
              <span>{isPlaying ? "暂停播放" : "立即播放"}</span>
            </button>
            <a className="ghost-link" href="#queue">
              查看曲目
            </a>
          </div>
        </div>

        <aside className="now-playing" aria-label="当前播放">
          <div className="disc" data-playing={isPlaying}>
            <span />
          </div>

          <div className="track-meta">
            <p>正在播放</p>
            <h2>{currentTrack.title}</h2>
            <span>{currentTrack.artist}</span>
          </div>

          <div className="waveform" aria-hidden="true">
            {waveform.map((height, index) => (
              <i
                key={`${height}-${index}`}
                style={{ "--bar-height": `${height}%` } as React.CSSProperties}
                data-playing={isPlaying}
              />
            ))}
          </div>

          <div className="timeline">
            <span>{progressLabel}</span>
            <input
              aria-label="播放进度"
              type="range"
              min="0"
              max={duration || 0}
              step="1"
              value={progress}
              onChange={(event) => seek(event.target.value)}
              style={{ "--progress": progressPercent } as React.CSSProperties}
            />
            <span>{durationLabel}</span>
          </div>

          <label className="volume-control">
            <span>音量</span>
            <input
              aria-label="音量"
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={(event) => setVolume(Number(event.target.value))}
            />
          </label>
        </aside>
      </section>

      <section className="content-band" id="queue" aria-label="精选曲目">
        <div className="section-heading">
          <p className="eyebrow">CURATED QUEUE</p>
          <h2>给黑暗留出呼吸</h2>
        </div>

        <div className="track-list">
          {tracks.map((track, index) => (
            <article className="track-card" key={track.title}>
              <span className="track-index">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{track.title}</h3>
                <p>{track.artist}</p>
              </div>
              <span>{track.mood}</span>
              <time>{track.length}</time>
            </article>
          ))}
        </div>
      </section>

      <section className="journal-band" id="journal" aria-label="现场札记">
        <div>
          <p className="eyebrow">FIELD NOTES</p>
          <h2>像海报一样播放</h2>
        </div>
        <p>
          这个频道不追逐喧闹的高潮。它把封面里的逆光、烟雾和低头的剪影保留下来，让每一次点击播放都像重新走进一间温热的排练室。
        </p>
      </section>
    </main>
  );
}
