export function createAmbientAudio(src = '/media/ambient.mp3') {
  const audio = new Audio(src);
  audio.loop = true;
  audio.preload = 'auto';
  audio.playsInline = true;
  audio.volume = 0;

  const NORMAL_VOL = 0.34;
  const DUCKED_VOL = 0.09;

  let playing = false;
  let userMuted = false;
  let waitingForGesture = false;
  let ducked = false;
  let suspended = false;
  let wasPlayingBeforeSuspend = false;
  let fadeTimer = null;
  let gestureBound = false;
  const listeners = new Set();

  function getState() {
    return { playing, muted: userMuted, waitingForGesture, ducked, suspended };
  }

  function emit() {
    const snap = getState();
    listeners.forEach((fn) => {
      try {
        fn(snap);
      } catch {
        // Ignore subscriber error
      }
    });
  }

  function clearFade() {
    if (fadeTimer !== null) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }

  function fadeTo(targetVol, durationMs = 450, onDone = null) {
    clearFade();
    const startVol = Number.isFinite(audio.volume) ? audio.volume : 0;
    const clamped = Math.max(0, Math.min(1, targetVol));
    if (durationMs <= 16 || Math.abs(clamped - startVol) < 0.005) {
      audio.volume = clamped;
      onDone?.();
      return;
    }
    const steps = Math.max(1, Math.round(durationMs / 30));
    let step = 0;
    fadeTimer = setInterval(() => {
      step += 1;
      const p = Math.min(1, step / steps);
      const ease = 1 - Math.pow(1 - p, 2);
      audio.volume = Math.max(0, Math.min(1, startVol + (clamped - startVol) * ease));
      if (p >= 1) {
        clearFade();
        onDone?.();
      }
    }, 30);
  }

  function removeGestureListeners() {
    if (!gestureBound) return;
    gestureBound = false;
    ['pointerdown', 'click', 'touchstart', 'keydown'].forEach((ev) => {
      window.removeEventListener(ev, onFirstGesture, true);
    });
  }

  function onFirstGesture(e) {
    // Let explicit music button click handle toggling cleanly without racing
    if (e?.target?.closest?.('#music-btn')) return;
    if (suspended) return;
    if (!userMuted && !playing) {
      unlock();
    }
  }

  function bindGestureListeners() {
    if (gestureBound) return;
    gestureBound = true;
    ['pointerdown', 'click', 'touchstart', 'keydown'].forEach((ev) => {
      window.addEventListener(ev, onFirstGesture, { capture: true, passive: true });
    });
  }

  async function tryPlay() {
    if (userMuted || suspended) return false;
    try {
      await audio.play();
      playing = true;
      waitingForGesture = false;
      removeGestureListeners();
      fadeTo(ducked ? DUCKED_VOL : NORMAL_VOL, 900);
      emit();
      return true;
    } catch {
      playing = false;
      waitingForGesture = true;
      bindGestureListeners();
      emit();
      return false;
    }
  }

  function startAuto() {
    if (userMuted || playing || suspended) return;
    void tryPlay();
  }

  function unlock() {
    if (userMuted || playing || suspended) return;
    void tryPlay();
  }

  function toggle() {
    if (playing && !userMuted) {
      userMuted = true;
      wasPlayingBeforeSuspend = false;
      waitingForGesture = false;
      removeGestureListeners();
      fadeTo(0, 320, () => {
        if (userMuted) {
          audio.pause();
          playing = false;
          emit();
        }
      });
      playing = false;
      emit();
      return;
    }
    userMuted = false;
    suspended = false;
    void tryPlay();
  }

  function setDucked(active) {
    ducked = Boolean(active);
    if (playing && !userMuted && !suspended) {
      fadeTo(ducked ? DUCKED_VOL : NORMAL_VOL, 260);
    }
  }

  function setSuspended(active) {
    const next = Boolean(active);
    if (next === suspended) return;
    suspended = next;
    if (suspended) {
      wasPlayingBeforeSuspend = playing && !userMuted;
      clearFade();
      audio.pause();
      playing = false;
      emit();
    } else if (wasPlayingBeforeSuspend && !userMuted) {
      wasPlayingBeforeSuspend = false;
      void tryPlay();
    }
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function dispose() {
    clearFade();
    removeGestureListeners();
    audio.pause();
    listeners.clear();
  }

  return {
    startAuto,
    unlock,
    toggle,
    setDucked,
    setSuspended,
    getState,
    subscribe,
    dispose
  };
}
