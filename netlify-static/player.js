const idleWaveform = [34, 52, 28, 72, 46, 82, 38, 64, 92, 44, 68, 36, 76, 54, 88, 42];

const hero = document.querySelector(".poster-hero");
const audio = document.querySelector("#audio");
const discButton = document.querySelector("#discButton");
const playButton = document.querySelector("#playButton");
const pauseButton = document.querySelector("#pauseButton");
const statusText = document.querySelector("#statusText");
const progressLabel = document.querySelector("#progressLabel");
const durationLabel = document.querySelector("#durationLabel");
const progressInput = document.querySelector("#progressInput");
const volumeInput = document.querySelector("#volumeInput");
const waveform = document.querySelector("#waveform");

let audioContext;
let analyser;
let source;
let frequencyData;
let animationFrame;

function formatTime(value) {
  if (!Number.isFinite(value)) return "00:00";
  return `${Math.floor(value / 60).toString().padStart(2, "0")}:${Math.floor(value % 60).toString().padStart(2, "0")}`;
}

function renderBars(values, playing = false) {
  waveform.dataset.playing = String(playing);
  waveform.innerHTML = values
    .map((height) => `<i data-playing="${playing}" style="--bar-height: ${height}%"></i>`)
    .join("");
}

async function setupAnalyser() {
  if (analyser) {
    await audioContext?.resume();
    return;
  }

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return;

  audioContext = new AudioContextConstructor();
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 128;
  analyser.smoothingTimeConstant = 0.72;
  source = audioContext.createMediaElementSource(audio);
  source.connect(analyser);
  analyser.connect(audioContext.destination);
  frequencyData = new Uint8Array(analyser.frequencyBinCount);
  await audioContext.resume();
}

function startVisualizer() {
  if (!analyser || !frequencyData) return;

  const tick = () => {
    analyser.getByteFrequencyData(frequencyData);
    const bucketSize = Math.max(1, Math.floor(frequencyData.length / idleWaveform.length));
    const bars = idleWaveform.map((fallback, index) => {
      const start = index * bucketSize;
      const bucket = frequencyData.slice(start, start + bucketSize);
      const average = bucket.reduce((sum, value) => sum + value, 0) / bucket.length;
      return Math.max(16, Math.min(100, fallback * 0.24 + (average / 255) * 96));
    });

    renderBars(bars, true);
    animationFrame = requestAnimationFrame(tick);
  };

  cancelAnimationFrame(animationFrame);
  animationFrame = requestAnimationFrame(tick);
}

function stopVisualizer() {
  cancelAnimationFrame(animationFrame);
  renderBars(idleWaveform, false);
}

function setPlayingState(isPlaying) {
  hero.dataset.playing = String(isPlaying);
  discButton.dataset.playing = String(isPlaying);
  discButton.setAttribute("aria-pressed", String(isPlaying));
  discButton.setAttribute("aria-label", isPlaying ? "暂停当前音乐" : "播放当前音乐");
  discButton.querySelector("strong").textContent = isPlaying ? "暂停" : "播放";
  statusText.textContent = isPlaying ? "正在播放" : "等待播放";
  playButton.disabled = isPlaying;
  pauseButton.disabled = !isPlaying;
}

async function playAudio() {
  await setupAnalyser();
  await audio.play();
  setPlayingState(true);
  startVisualizer();
}

function pauseAudio() {
  audio.pause();
  setPlayingState(false);
  stopVisualizer();
}

hero.addEventListener("pointermove", (event) => {
  const rect = hero.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 100;
  const y = ((event.clientY - rect.top) / rect.height) * 100;
  hero.style.setProperty("--mouse-x", `${x}%`);
  hero.style.setProperty("--mouse-y", `${y}%`);
  hero.style.setProperty("--tilt-x", `${(50 - y) / 34}deg`);
  hero.style.setProperty("--tilt-y", `${(x - 50) / 28}deg`);
});

playButton.addEventListener("click", playAudio);
pauseButton.addEventListener("click", pauseAudio);
discButton.addEventListener("click", () => (audio.paused ? playAudio() : pauseAudio()));

audio.addEventListener("loadedmetadata", () => {
  progressInput.max = String(audio.duration || 0);
  durationLabel.textContent = formatTime(audio.duration);
});

audio.addEventListener("timeupdate", () => {
  progressInput.value = String(audio.currentTime);
  progressInput.style.setProperty("--progress", `${audio.duration ? (audio.currentTime / audio.duration) * 100 : 0}%`);
  progressLabel.textContent = formatTime(audio.currentTime);
});

audio.addEventListener("ended", pauseAudio);
progressInput.addEventListener("input", () => {
  audio.currentTime = Number(progressInput.value);
});
volumeInput.addEventListener("input", () => {
  audio.volume = Number(volumeInput.value);
});

audio.volume = Number(volumeInput.value);
hero.style.setProperty("--mouse-x", "62%");
hero.style.setProperty("--mouse-y", "28%");
hero.style.setProperty("--tilt-x", "0deg");
hero.style.setProperty("--tilt-y", "0deg");
renderBars(idleWaveform, false);
