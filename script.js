const audio = document.querySelector("#audio");
const playButton = document.querySelector("#playButton");
const playIcon = document.querySelector("#playIcon");
const buttonText = document.querySelector("#buttonText");
const progress = document.querySelector("#progress");
const currentTime = document.querySelector("#currentTime");
const duration = document.querySelector("#duration");
const record = document.querySelector("#record");

function formatTime(value) {
  if (!Number.isFinite(value)) {
    return "0:00";
  }

  const mins = Math.floor(value / 60);
  const secs = Math.floor(value % 60)
    .toString()
    .padStart(2, "0");

  return `${mins}:${secs}`;
}

function setPlayingState(isPlaying) {
  playButton.classList.toggle("is-playing", isPlaying);
  record.classList.toggle("playing", isPlaying);
  playButton.setAttribute(
    "aria-label",
    isPlaying ? "Pause recording" : "Play recording",
  );
  buttonText.textContent = isPlaying ? "Pause our message" : "Play our message";
  playIcon.setAttribute("data-state", isPlaying ? "pause" : "play");
}

function updateProgress() {
  if (!audio.duration) {
    progress.value = "0";
    progress.style.setProperty("--progress", "0%");
    currentTime.textContent = formatTime(audio.currentTime);
    return;
  }

  const percent = (audio.currentTime / audio.duration) * 100;
  progress.value = percent.toString();
  progress.style.setProperty("--progress", `${percent}%`);
  currentTime.textContent = formatTime(audio.currentTime);
}

playButton.addEventListener("click", async () => {
  if (audio.paused) {
    await audio.play();
  } else {
    audio.pause();
  }
});

audio.addEventListener("loadedmetadata", () => {
  duration.textContent = formatTime(audio.duration);
  updateProgress();
});

audio.addEventListener("timeupdate", updateProgress);
audio.addEventListener("play", () => setPlayingState(true));
audio.addEventListener("pause", () => setPlayingState(false));
audio.addEventListener("ended", () => {
  audio.currentTime = 0;
  updateProgress();
  setPlayingState(false);
});

progress.addEventListener("input", () => {
  if (!audio.duration) {
    return;
  }

  const nextTime = (Number(progress.value) / 100) * audio.duration;
  audio.currentTime = nextTime;
  updateProgress();
});

duration.textContent = "Loading...";
currentTime.textContent = "0:00";
progress.style.setProperty("--progress", "0%");
