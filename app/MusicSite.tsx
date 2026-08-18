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

const idleWaveform = [34, 52, 28, 72, 46, 82, 38, 64, 92, 44, 68, 36, 76, 54, 88, 42];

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
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const frequencyDataRef = useRef<Uint8Array | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.72);
  const [bars, setBars] = useState(idleWaveform);
  const [heroVars, setHeroVars] = useState({
    x: "62%",
    y: "28%",
    tiltX: "0deg",
    tiltY: "0deg",
  });

  const currentTrack = tracks[0];
  const progressLabel = useMemo(() => formatTime(progress), [progress]);
  const durationLabel = useMemo(() => formatTime(duration), [duration]);
  const progressPercent = duration ? `${(progress / duration) * 100}%` : "0%";

  const stopVisualizer = () => {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    setBars(idleWaveform);
  };

  const startVisualizer = () => {
    const analyser = analyserRef.current;
    const frequencyData = frequencyDataRef.current;
    if (!analyser || !frequencyData) return;

    const tick = () => {
      analyser.getByteFrequencyData(frequencyData);

      const bucketSize = Math.max(1, Math.floor(frequencyData.length / idleWaveform.length));
      const nextBars = idleWaveform.map((fallback, index) => {
        const start = index * bucketSize;
        const bucket = frequencyData.slice(start, start + bucketSize);
        const average = bucket.reduce((sum, value) => sum + value, 0) / bucket.length;
        const energy = average / 255;

        return Math.max(16, Math.min(100, fallback * 0.24 + energy * 96));
      });

      setBars(nextBars);
      animationFrameRef.current = requestAnimationFrame(tick);
    };

    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    animationFrameRef.current = requestAnimationFrame(tick);
  };

  const setupAnalyser = async () => {
    const audio = audioRef.current;
    if (!audio || analyserRef.current) {
      await audioContextRef.current?.resume();
      return;
    }

    const browserWindow = window as typeof window & {
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioContextConstructor = window.AudioContext ?? browserWindow.webkitAudioContext;
    if (!AudioContextConstructor) return;

    const context = new AudioContextConstructor();
    const analyser = context.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.72;

    const source = context.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(context.destination);

    audioContextRef.current = context;
    analyserRef.current = analyser;
    sourceRef.current = source;
    frequencyDataRef.current = new Uint8Array(analyser.frequencyBinCount);

    await context.resume();
  };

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
    const handleEnded = () => {
      setIsPlaying(false);
      stopVisualizer();
    };
    const handlePause = () => {
      setIsPlaying(false);
      stopVisualizer();
    };
    const handlePlay = () => {
      setIsPlaying(true);
      startVisualizer();
    };

    audio.addEventListener("timeupdate", handleTime);
    audio.addEventListener("loadedmetadata", handleMeta);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("play", handlePlay);

    return () => {
      audio.removeEventListener("timeupdate", handleTime);
      audio.removeEventListener("loadedmetadata", handleMeta);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("play", handlePlay);
      stopVisualizer();
    };
  }, []);

  const playAudio = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    await setupAnalyser();
    await audio.play();
    startVisualizer();
  };

  const pauseAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.pause();
    stopVisualizer();
  };

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      await playAudio();
      return;
    }

    pauseAudio();
  };

  const seek = (value: string) => {
    const audio = audioRef.current;
    if (!audio) return;

    const nextTime = Number(value);
    audio.currentTime = nextTime;
    setProgress(nextTime);
  };

  const handleHeroMove = (event: React.PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;

    setHeroVars({
      x: `${x}%`,
      y: `${y}%`,
      tiltX: `${(50 - y) / 34}deg`,
      tiltY: `${(x - 50) / 28}deg`,
    });
  };

  return (
    <main className="site-shell">
      <audio ref={audioRef} src="/Kamnh.mp3" preload="metadata" />

      <section
        className="poster-hero"
        aria-label="暮声电台音乐海报"
        data-playing={isPlaying}
        onPointerMove={handleHeroMove}
        style={
          {
            "--mouse-x": heroVars.x,
            "--mouse-y": heroVars.y,
            "--tilt-x": heroVars.tiltX,
            "--tilt-y": heroVars.tiltY,
          } as React.CSSProperties
        }
      >
        <video
          className="poster-video"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster="/poster.webp"
          aria-hidden="true"
        >
          <source src="/stage-loop.mp4" type="video/mp4" />
        </video>
        <div className="poster-vignette" />
        <div className="mouse-aura" aria-hidden="true" />

        <header className="topbar">
          <a className="brand magnetic-link" href="#top" aria-label="暮声电台首页">
            <span className="brand-mark" aria-hidden="true" />
            <span>暮声电台</span>
          </a>
          <nav className="nav-links" aria-label="主导航">
            <a className="magnetic-link" href="#listen">收听</a>
            <a className="magnetic-link" href="#queue">曲目</a>
            <a className="magnetic-link" href="#journal">现场</a>
          </nav>
        </header>

        <div className="hero-content" id="top">
          <p className="eyebrow">AFTERGLOW SESSIONS / 01</p>
          <h1>把夜色调成一首慢歌</h1>
          <p className="hero-copy">
            低光、橙雾、留白的人声采样。暮声电台为深夜独处准备一场不急着结束的播放。
          </p>

          <div className="hero-actions" id="listen">
            <a className="ghost-link magnetic-link" href="#queue">
              查看曲目
            </a>
          </div>
        </div>

        <aside className="now-playing" aria-label="当前播放" data-playing={isPlaying}>
          <button
            className="disc"
            type="button"
            onClick={togglePlayback}
            aria-label={isPlaying ? "暂停当前音乐" : "播放当前音乐"}
            aria-pressed={isPlaying}
            data-playing={isPlaying}
          >
            <span />
            <strong>{isPlaying ? "暂停" : "播放"}</strong>
          </button>

          <div className="track-meta">
            <p>{isPlaying ? "正在播放" : "等待播放"}</p>
            <h2>{currentTrack.title}</h2>
            <span>{currentTrack.artist}</span>
          </div>

          <div className="transport-controls" aria-label="播放控制">
            <button
              className="transport-button"
              type="button"
              onClick={playAudio}
              disabled={isPlaying}
              aria-label="播放音乐"
            >
              <span aria-hidden="true">▶</span>
              播放
            </button>
            <button
              className="transport-button"
              type="button"
              onClick={pauseAudio}
              disabled={!isPlaying}
              aria-label="暂停音乐"
            >
              <span aria-hidden="true">II</span>
              暂停
            </button>
          </div>

          <div className="waveform" data-playing={isPlaying} aria-label="音频律动波形">
            {bars.map((height, index) => (
              <i
                key={index}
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
