// Notification sound using Web Audio API — no external files needed
let audioCtx = null;

const getCtx = () => {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
};

// Play a notification beep
export const playNotification = (type = 'default') => {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const configs = {
      default:  { freq: 880, duration: 0.15, repeats: 2, gap: 0.1 },
      newOrder: { freq: 660, duration: 0.2,  repeats: 3, gap: 0.12 },
      success:  { freq: 523, duration: 0.12, repeats: 2, gap: 0.08 },
      alert:    { freq: 440, duration: 0.3,  repeats: 1, gap: 0 },
    };
    const cfg = configs[type] || configs.default;

    osc.type = 'sine';
    const now = ctx.currentTime;

    for (let i = 0; i < cfg.repeats; i++) {
      const start = now + i * (cfg.duration + cfg.gap);
      osc.frequency.setValueAtTime(cfg.freq, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.4, start + 0.01);
      gain.gain.linearRampToValueAtTime(0, start + cfg.duration);
    }

    osc.start(now);
    osc.stop(now + cfg.repeats * (cfg.duration + cfg.gap) + 0.1);
  } catch (e) {
    // AudioContext may be blocked — silent fail
  }
};

// Request permission and play on first interaction
export const unlockAudio = () => {
  try { getCtx(); } catch {}
};
