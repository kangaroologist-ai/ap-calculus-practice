// The sound of a correct answer: a Shepard scale. Five sounds go round, and each one seems higher than
// the one before, so the scale never reaches a top. A wrong answer is silent and does not lower it.
// The check-in has a sound of its own.
const FILES = [
  new URL("./sounds/rise-1.mp3", import.meta.url),
  new URL("./sounds/rise-2.mp3", import.meta.url),
  new URL("./sounds/rise-3.mp3", import.meta.url),
  new URL("./sounds/rise-4.mp3", import.meta.url),
  new URL("./sounds/rise-5.mp3", import.meta.url),
  // The check-in of the day.
  new URL("./sounds/day.mp3", import.meta.url),
];
const RISE = 5;
/** Seconds from one play of a step to the next play of the same step. */
const AGAIN = 0.31;
/** A sound that comes later than this after its answer does not play. */
const LATE_MS = 400;
export const SOUND_OFF_KEY = "apcalc.soundOff";

/** How often the step of this answer plays: twice at 10 in a row, three times at 20, five times from 40. */
export function repeats(row: number) {
  return row > 0 && row % 10 === 0 ? Math.min(row / 10 + 1, 5) : 1;
}
/** The file of a step; the first step is 1. */
export function fileOfStep(step: number) {
  return (step - 1) % RISE;
}
/** A short tap for each play, with the pauses between them, in milliseconds. */
export function vibration(times: number) {
  return Array.from({ length: times * 2 - 1 }, (_, i) =>
    i % 2 ? AGAIN * 1000 - 12 : 12,
  );
}

type Sound = { buffer: AudioBuffer; offset: number };
const sounds = new Map<number, Promise<Sound | undefined>>();
const sounding = new Set<AudioBufferSourceNode>();
let audio: AudioContext | undefined;
let step = 0;
let off = readOff();

function readOff() {
  try {
    return localStorage.getItem(SOUND_OFF_KEY) === "true";
  } catch {
    return false;
  }
}
export function soundIsOff() {
  return off;
}
/** Another window of this browser changed the choice. */
export function rereadSound() {
  off = readOff();
  if (off) silence();
}
export function setSoundOff(value: boolean) {
  off = value;
  try {
    if (value) localStorage.setItem(SOUND_OFF_KEY, "true");
    else localStorage.removeItem(SOUND_OFF_KEY);
  } catch {
    // The choice still holds until the page is closed.
  }
  if (value) silence();
  else wakeSound();
}

async function decode(url: URL): Promise<Sound> {
  const response = await fetch(url);
  if (!response.ok) throw Error("No sound file.");
  const buffer = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(
    await response.arrayBuffer(),
  );
  // MP3 decoders add silence at the start: begin at the first sample above -50 dBFS.
  const first = buffer.getChannelData(0).findIndex((v) => Math.abs(v) > 0.00316);
  return { buffer, offset: Math.max(0, first) / buffer.sampleRate };
}
function load(file: number) {
  let sound = sounds.get(file);
  if (!sound) {
    // A file that did not come is asked for again at the next answer.
    sound = decode(FILES[file]).catch(() => {
      sounds.delete(file);
      return undefined;
    });
    sounds.set(file, sound);
  }
  return sound;
}

/** Browsers start sound only in a tap or a key press, and an iPhone stops it in the background. */
export function wakeSound() {
  if (off || !("AudioContext" in window)) return;
  try {
    if (!audio) {
      // Mixes with the student's own music and obeys the mute switch of an iPhone.
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = "ambient";
      audio = new AudioContext();
      FILES.forEach((_, file) => void load(file));
    }
    if (audio.state !== "running") audio.resume().catch(() => {});
  } catch {
    // Sound never stops the page.
  }
}
export function silence() {
  for (const source of sounding) source.stop();
  sounding.clear();
}
/** The page went to the background: nothing sounds there, and the phone can rest its speaker. */
export function restSound() {
  silence();
  audio?.suspend().catch(() => {});
}

async function play(file: number, times: number) {
  const asked = performance.now();
  wakeSound();
  const context = audio;
  if (!context) return;
  const tooLate = () => off || document.hidden || performance.now() - asked > LATE_MS;
  FILES.forEach((_, other) => void load(other));
  const sound = await load(file);
  if (!sound || tooLate()) return;
  if (context.state !== "running") await context.resume();
  if (tooLate()) return;
  for (let i = 0; i < times; i++) {
    const source = context.createBufferSource();
    source.buffer = sound.buffer;
    source.connect(context.destination);
    source.onended = () => sounding.delete(source);
    sounding.add(source);
    source.start(context.currentTime + i * AGAIN, sound.offset);
  }
}
/** `row` is the new count in a row, or 0 when this answer did not add to it. */
export function playCorrect(row: number) {
  step += 1;
  if (off) return;
  const times = repeats(row);
  play(fileOfStep(step), times).catch(() => {});
  // Android only: an iPhone has no vibration for web pages.
  navigator.vibrate?.(vibration(times));
}
/** The check-in: the curve is drawn while it sounds. */
export function playDay() {
  if (off) return;
  play(RISE, 1).catch(() => {});
  navigator.vibrate?.([12, 60, 24]);
}
