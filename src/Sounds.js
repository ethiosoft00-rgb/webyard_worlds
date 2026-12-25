
let audioContext = null;
let masterGain = null;
let ambientNodes = [];
let volume = 0.35;
let enabled = true;

function getAudio() {
  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) return null;

  if (!audioContext) {
    audioContext = new AudioContextClass();

    masterGain = audioContext.createGain();
    masterGain.gain.value = volume;
    masterGain.connect(audioContext.destination);
  }

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  return audioContext;
}

function tone(frequency, duration = 0.12, type = "sine", strength = 0.15) {
  const ctx = getAudio();
  if (!ctx || !enabled) return;

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(strength, ctx.currentTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    ctx.currentTime + duration
  );

  oscillator.connect(gain);
  gain.connect(masterGain);

  oscillator.start();
  oscillator.stop(ctx.currentTime + duration + 0.03);
}

function noise(duration = 0.2, strength = 0.12, filterFrequency = 1000) {
  const ctx = getAudio();
  if (!ctx || !enabled) return;

  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  source.buffer = buffer;
  filter.type = "lowpass";
  filter.frequency.value = filterFrequency;

  gain.gain.setValueAtTime(strength, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    ctx.currentTime + duration
  );

  source.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);

  source.start();
}

export const Sounds = {
  unlock() {
    getAudio();
  },

  setEnabled(value) {
    enabled = value;

    if (masterGain && audioContext) {
      masterGain.gain.setTargetAtTime(
        enabled ? volume : 0,
        audioContext.currentTime,
        0.04
      );
    }
  },

  setVolume(value) {
    volume = Math.max(0, Math.min(1, value));

    if (masterGain && audioContext) {
      masterGain.gain.setTargetAtTime(
        enabled ? volume : 0,
        audioContext.currentTime,
        0.04
      );
    }
  },

  footsteps(running = false) {
    noise(
      running ? 0.11 : 0.08,
      running ? 0.22 : 0.14,
      running ? 500 : 350
    );

    tone(running ? 75 : 55, 0.08, "sine", 0.08);
  },

  jump() {
    tone(180, 0.12, "sine", 0.12);
    tone(330, 0.18, "sine", 0.08);
  },

  land() {
    noise(0.15, 0.2, 250);
    tone(65, 0.12, "sine", 0.12);
  },

  splash() {
    noise(0.45, 0.24, 1600);
    tone(420, 0.2, "sine", 0.07);
  },

  swim() {
    noise(0.28, 0.13, 1200);
  },

  clap() {
    noise(0.09, 0.25, 2200);
  },

  celebrate() {
    tone(523, 0.16, "sine", 0.12);
    tone(659, 0.16, "sine", 0.12);
    tone(784, 0.25, "sine", 0.12);
  },

  door() {
    tone(180, 0.2, "triangle", 0.12);
    tone(120, 0.25, "triangle", 0.08);
  },

  typing() {
    noise(0.035, 0.12, 2800);
  },

  wave() {
    tone(440, 0.1, "sine", 0.08);
    tone(554, 0.12, "sine", 0.08);
  },

  startAmbient(place) {
    this.stopAmbient();

    const ctx = getAudio();
    if (!ctx || !enabled) return;

    if (place === "forest" || place === "park") {
      const timer = window.setInterval(() => {
        if (!enabled) return;

        tone(
          1500 + Math.random() * 1200,
          0.12,
          "sine",
          0.018
        );
      }, 1800);

      ambientNodes.push({ timer });
    }

    if (place === "beach" || place === "pool") {
      const timer = window.setInterval(() => {
        if (!enabled) return;
        noise(0.8, 0.025, 500);
      }, 1100);

      ambientNodes.push({ timer });
    }

    if (place === "city") {
      const timer = window.setInterval(() => {
        if (!enabled) return;
        tone(90, 0.5, "sine", 0.018);
      }, 1800);

      ambientNodes.push({ timer });
    }
  },

  stopAmbient() {
    ambientNodes.forEach(item => {
      if (item.timer) window.clearInterval(item.timer);
    });

    ambientNodes = [];
  }
};
