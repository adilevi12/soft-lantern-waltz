import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithRedirect,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getStorage,
  getBlob,
  ref,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-storage.js";

const ALLOWED_EMAILS = new Set([
  "adilevi121197@gmail.com",
  "netanelshlomi@gmail.com",
]);

const DEFAULT_COPY = {
  booting: {
    intro:
      "This page is holding a private message. Sign in with the right Google account to unlock the real photo and recording.",
    authMessage: "Loading Firebase configuration…",
    detail:
      "Allowed accounts: adilevi121197@gmail.com and netanelshlomi@gmail.com",
    pill: "Checking access",
    button: "Unlock to play",
    footer:
      "The public page is only the shell. The actual recording and personal photo load only after an allowed Google account signs in.",
  },
  locked: {
    intro:
      "This page is ready, but the real memory is protected. Sign in with Google to unlock the private photo and voice note.",
    authMessage:
      "Sign in with one of the allowed Google accounts to unlock the greeting.",
    detail:
      "If the wrong Google account opens first, sign out and choose another one.",
    pill: "Private",
    button: "Unlock to play",
    footer:
      "Nothing personal is public here beyond the outer page design.",
  },
  authorized: {
    intro:
      "The private recording is unlocked. Press play whenever you want that little piece of the moment again.",
    authMessage: "Signed in and unlocked.",
    detail: "Private media is now loading from Firebase Storage.",
    pill: "Unlocked",
    button: "Play our message",
    footer:
      "This session can access the protected photo and audio until you sign out.",
  },
  denied: {
    intro:
      "The page opened, but this Google account is not on the private guest list.",
    authMessage:
      "This page is reserved for adilevi121197@gmail.com and netanelshlomi@gmail.com.",
    detail: "Sign out, then try again with the correct Google account.",
    pill: "Wrong account",
    button: "Access denied",
    footer:
      "The protected media will not load for any other Google account.",
  },
  error: {
    intro:
      "The design is here, but Firebase is not fully connected yet on this environment.",
    authMessage:
      "The page could not initialize Firebase. This usually means it is being opened outside Firebase Hosting or the project is not configured yet.",
    detail:
      "Deploy this folder through Firebase Hosting, then refresh the page.",
    pill: "Setup needed",
    button: "Unavailable",
    footer:
      "The public shell still works, but the private media and sign-in flow need Firebase Hosting.",
  },
};

const els = {
  audio: document.querySelector("#audio"),
  authDetail: document.querySelector("#authDetail"),
  authMessage: document.querySelector("#authMessage"),
  buttonText: document.querySelector("#buttonText"),
  coverImage: document.querySelector("#coverImage"),
  currentTime: document.querySelector("#currentTime"),
  duration: document.querySelector("#duration"),
  footerNote: document.querySelector("#footerNote"),
  introText: document.querySelector("#introText"),
  playButton: document.querySelector("#playButton"),
  progress: document.querySelector("#progress"),
  record: document.querySelector("#record"),
  signInButton: document.querySelector("#signInButton"),
  signOutButton: document.querySelector("#signOutButton"),
  statePill: document.querySelector("#statePill"),
};

let audioBlobUrl = null;
let coverBlobUrl = null;
let auth;
let storage;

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

function revokeObjectUrls() {
  if (audioBlobUrl) {
    URL.revokeObjectURL(audioBlobUrl);
    audioBlobUrl = null;
  }

  if (coverBlobUrl) {
    URL.revokeObjectURL(coverBlobUrl);
    coverBlobUrl = null;
  }
}

function resetPlaybackUi() {
  els.audio.pause();
  els.audio.removeAttribute("src");
  els.audio.load();
  els.playButton.classList.remove("is-playing");
  els.record.classList.remove("playing");
  els.progress.value = "0";
  els.progress.style.setProperty("--progress", "0%");
  els.currentTime.textContent = "0:00";
}

function setPlaybackEnabled(enabled) {
  els.playButton.disabled = !enabled;
  els.progress.disabled = !enabled;
}

function setAuthButtons({
  signInDisabled = false,
  signInHidden = false,
  signOutHidden = true,
} = {}) {
  els.signInButton.disabled = signInDisabled;
  els.signInButton.hidden = signInHidden;
  els.signOutButton.hidden = signOutHidden;
}

function setAuthCopy(state, overrides = {}) {
  const copy = { ...DEFAULT_COPY[state], ...overrides };
  document.body.dataset.authState = state;
  els.introText.textContent = copy.intro;
  els.authMessage.textContent = copy.authMessage;
  els.authDetail.textContent = copy.detail;
  els.statePill.textContent = copy.pill;
  els.buttonText.textContent = copy.button;
  els.footerNote.textContent = copy.footer;
}

function setPlayingState(isPlaying) {
  els.playButton.classList.toggle("is-playing", isPlaying);
  els.record.classList.toggle("playing", isPlaying);
  els.playButton.setAttribute(
    "aria-label",
    isPlaying ? "Pause recording" : "Play recording",
  );
  els.buttonText.textContent = isPlaying ? "Pause our message" : "Play our message";
}

function updateProgress() {
  if (!els.audio.duration) {
    els.progress.value = "0";
    els.progress.style.setProperty("--progress", "0%");
    els.currentTime.textContent = formatTime(els.audio.currentTime);
    return;
  }

  const percent = (els.audio.currentTime / els.audio.duration) * 100;
  els.progress.value = percent.toString();
  els.progress.style.setProperty("--progress", `${percent}%`);
  els.currentTime.textContent = formatTime(els.audio.currentTime);
}

async function loadFirebaseConfig() {
  if (location.protocol === "file:") {
    throw new Error("firebase-hosting-required");
  }

  const response = await fetch("/__/firebase/init.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("firebase-init-json-unavailable");
  }

  return response.json();
}

async function tryLoadBlob(path) {
  return getBlob(ref(storage, path));
}

async function loadProtectedMedia(user) {
  const email = user.email || "allowed account";
  setAuthButtons({ signInHidden: true, signOutHidden: false });
  setAuthCopy("authorized", {
    authMessage: `Signed in as ${email}.`,
    detail: "Loading the private photo and recording from secure storage…",
  });

  const coverCandidates = [
    "private/images/cover.jpg",
    "private/images/cover.jpeg",
    "private/images/cover.png",
    "private/images/cover.webp",
    "private/images/cover.svg",
  ];

  for (const coverPath of coverCandidates) {
    try {
      const blob = await tryLoadBlob(coverPath);
      coverBlobUrl = URL.createObjectURL(blob);
      els.coverImage.src = coverBlobUrl;
      break;
    } catch (error) {
      if (error?.code !== "storage/object-not-found") {
        throw error;
      }
    }
  }

  const audioCandidates = [
    "private/audio/greeting.mp3",
    "private/audio/greeting.m4a",
  ];

  let audioLoaded = false;
  for (const audioPath of audioCandidates) {
    try {
      const blob = await tryLoadBlob(audioPath);
      audioBlobUrl = URL.createObjectURL(blob);
      els.audio.src = audioBlobUrl;
      els.audio.load();
      audioLoaded = true;
      break;
    } catch (error) {
      if (error?.code !== "storage/object-not-found") {
        throw error;
      }
    }
  }

  if (!audioLoaded) {
    setPlaybackEnabled(false);
    setAuthCopy("authorized", {
      authMessage: `Signed in as ${email}.`,
      detail:
        "Access works, but the private audio has not been uploaded to Firebase Storage yet.",
      button: "Audio missing",
      footer:
        "Upload the greeting files to private/audio/ in Firebase Storage to finish the private playback flow.",
    });
    els.duration.textContent = "Missing";
    return;
  }

  setPlaybackEnabled(true);
  setAuthCopy("authorized", {
    authMessage: `Signed in as ${email}.`,
    detail: "Private photo and audio are unlocked.",
  });
}

function isAllowedUser(user) {
  return Boolean(
    user?.email &&
      user.emailVerified &&
      ALLOWED_EMAILS.has(user.email.toLowerCase()),
  );
}

function handleDeniedUser(user) {
  revokeObjectUrls();
  resetPlaybackUi();
  setPlaybackEnabled(false);
  els.coverImage.src = "assets/us-placeholder.svg";
  els.duration.textContent = "Locked";
  setAuthButtons({ signInHidden: true, signOutHidden: false });
  setAuthCopy("denied", {
    authMessage: `Signed in as ${user.email}, but this account is not allowed.`,
  });
}

function handleLockedUser() {
  revokeObjectUrls();
  resetPlaybackUi();
  setPlaybackEnabled(false);
  els.coverImage.src = "assets/us-placeholder.svg";
  els.duration.textContent = "Locked";
  setAuthButtons({ signInHidden: false, signOutHidden: true });
  setAuthCopy("locked");
}

async function bootFirebase() {
  try {
    const firebaseConfig = await loadFirebaseConfig();
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    storage = getStorage(app);

    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    els.signInButton.addEventListener("click", async () => {
      setAuthButtons({ signInDisabled: true, signInHidden: false, signOutHidden: true });
      try {
        await signInWithRedirect(auth, provider);
      } catch (error) {
        setAuthButtons({ signInDisabled: false, signInHidden: false, signOutHidden: true });
        setAuthCopy("error", {
          authMessage: `Google sign-in failed: ${error.message}`,
          detail: "Check that Google sign-in is enabled in Firebase Authentication.",
          button: "Sign-in failed",
        });
      }
    });

    els.signOutButton.addEventListener("click", async () => {
      await signOut(auth);
    });

    try {
      await getRedirectResult(auth);
    } catch (error) {
      setAuthButtons({ signInDisabled: false, signInHidden: false, signOutHidden: true });
      setAuthCopy("error", {
        authMessage: `Google sign-in could not finish: ${error.message}`,
        detail:
          "Check your Firebase Hosting auth domain and authorized sign-in settings.",
        button: "Sign-in error",
      });
    }

    onAuthStateChanged(auth, async (user) => {
      setAuthButtons({ signInDisabled: false, signInHidden: false, signOutHidden: true });

      if (!user) {
        handleLockedUser();
        return;
      }

      if (!isAllowedUser(user)) {
        handleDeniedUser(user);
        return;
      }

      revokeObjectUrls();
      resetPlaybackUi();
      els.duration.textContent = "Loading…";

      try {
        await loadProtectedMedia(user);
      } catch (error) {
        setPlaybackEnabled(false);
        setAuthButtons({ signInHidden: true, signOutHidden: false });
        setAuthCopy("error", {
          authMessage: `Private media could not load for ${user.email}.`,
          detail: error.message,
          button: "Media unavailable",
          footer:
            "Verify Firebase Storage exists, the assets were uploaded, CORS is configured, and the security rules allow the signed-in account.",
        });
        els.duration.textContent = "Error";
      }
    });
  } catch (error) {
    handleLockedUser();
    setAuthButtons({ signInDisabled: true, signInHidden: true, signOutHidden: true });
    setAuthCopy("error", {
      authMessage:
        "This preview is outside Firebase Hosting, so the private sign-in flow cannot initialize here yet.",
      detail:
        "Open the deployed Firebase Hosting site or run the Firebase local emulator to test the full private flow.",
      button: "Preview only",
      footer:
        "The locked design is visible, but Firebase Auth and Storage need the Hosting environment.",
    });
  }
}

els.playButton.addEventListener("click", async () => {
  if (els.playButton.disabled) {
    return;
  }

  if (els.audio.paused) {
    await els.audio.play();
  } else {
    els.audio.pause();
  }
});

els.audio.addEventListener("loadedmetadata", () => {
  els.duration.textContent = formatTime(els.audio.duration);
  updateProgress();
});

els.audio.addEventListener("timeupdate", updateProgress);
els.audio.addEventListener("play", () => setPlayingState(true));
els.audio.addEventListener("pause", () => setPlayingState(false));
els.audio.addEventListener("ended", () => {
  els.audio.currentTime = 0;
  updateProgress();
  setPlayingState(false);
});

els.progress.addEventListener("input", () => {
  if (!els.audio.duration || els.progress.disabled) {
    return;
  }

  const nextTime = (Number(els.progress.value) / 100) * els.audio.duration;
  els.audio.currentTime = nextTime;
  updateProgress();
});

els.duration.textContent = "Locked";
els.currentTime.textContent = "0:00";
els.progress.style.setProperty("--progress", "0%");
setPlaybackEnabled(false);
setAuthCopy("booting");

bootFirebase();
