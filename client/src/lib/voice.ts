/**
 * Text-to-speech wrapper around the browser's built-in `window.speechSynthesis`.
 *
 * Why this exists: Grade 1-3 students are pre/emerging readers. Lesson
 * instructions and quiz questions must be SPEAKABLE so they can play
 * without reading. Browser SpeechSynthesis is free, works offline once the
 * voice is downloaded, and ships with kid-friendly voices on every major OS
 * (macOS "Samantha", iOS Siri, Chrome OS Google US English, Windows Microsoft Aria).
 *
 * Usage:
 *   import { speak, cancel } from "@/lib/voice";
 *   await speak("What is two plus three?");   // blocks until done
 *   speak("Hey!", { rate: 1.2 });             // fire and forget
 *   cancel();                                  // stop any in-flight speech
 *
 * Caveats:
 * - First call may need a user gesture on some browsers (iOS Safari). Wrap
 *   the first speak() in a click handler.
 * - Voice availability varies by OS. We pick the best-available
 *   English voice; fall back to the platform default.
 */

type SpeakOpts = {
  /** Speech rate (0.5 = slow, 1.0 = normal, 1.5 = fast). Default 0.95. */
  rate?: number;
  /** Pitch (0.5 = deep, 1.0 = normal, 1.5 = high). Default 1.1 (friendly). */
  pitch?: number;
  /** Volume (0 to 1). Default 1. */
  volume?: number;
  /** Language tag, e.g. "en-US". Default "en-US". */
  lang?: string;
  /** Override the voice name (must exist in `availableVoices()`). */
  voiceName?: string;
};

let cachedVoice: SpeechSynthesisVoice | null = null;

/** Ordered preference list for friendly English voices, by OS. */
const VOICE_PREFERENCES = [
  // macOS / iOS Safari — the high-quality Siri lineup
  "Samantha",
  "Karen",
  "Tessa",
  "Moira",
  // Chrome OS / Android — Google's voices
  "Google US English",
  "Google UK English Female",
  // Edge / Windows — Microsoft's newer neural voices
  "Microsoft Aria Online (Natural) - English (United States)",
  "Microsoft Jenny Online (Natural) - English (United States)",
  // Older fallbacks
  "Microsoft Zira - English (United States)",
];

/**
 * Returns true if the browser supports speech synthesis at all.
 */
export function isSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/**
 * Returns the currently-installed voices. May be empty on first call if the
 * browser hasn't loaded them yet — Chrome/Safari load voices asynchronously.
 */
export function availableVoices(): SpeechSynthesisVoice[] {
  if (!isSupported()) return [];
  return window.speechSynthesis.getVoices();
}

/**
 * Picks the friendliest available English voice. Caches the result so we
 * don't re-scan on every speak() call.
 */
export function pickFriendlyVoice(): SpeechSynthesisVoice | null {
  if (!isSupported()) return null;
  if (cachedVoice) return cachedVoice;
  const voices = availableVoices();
  if (voices.length === 0) return null; // not loaded yet — caller can retry later
  // Try preference list first
  for (const name of VOICE_PREFERENCES) {
    const match = voices.find((v) => v.name === name);
    if (match) {
      cachedVoice = match;
      return match;
    }
  }
  // Fall back to any default English voice
  cachedVoice =
    voices.find((v) => v.default && v.lang.startsWith("en")) ??
    voices.find((v) => v.lang.startsWith("en-US")) ??
    voices.find((v) => v.lang.startsWith("en")) ??
    voices[0];
  return cachedVoice;
}

/**
 * Speak a piece of text. Returns a Promise that resolves when speaking
 * completes, or rejects on error. Resolves immediately (no-op) if TTS isn't
 * supported in this browser.
 *
 * Calling speak() while previous speech is still in-flight will queue the
 * new utterance after the current one. To interrupt, call cancel() first.
 */
export function speak(text: string, opts: SpeakOpts = {}): Promise<void> {
  if (!isSupported()) return Promise.resolve();
  if (!text.trim()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = opts.rate ?? 0.95;
    utt.pitch = opts.pitch ?? 1.1;
    utt.volume = opts.volume ?? 1;
    utt.lang = opts.lang ?? "en-US";
    const voice = opts.voiceName
      ? availableVoices().find((v) => v.name === opts.voiceName) ?? null
      : pickFriendlyVoice();
    if (voice) utt.voice = voice;
    utt.onend = () => resolve();
    utt.onerror = (e) => {
      // 'canceled' / 'interrupted' fire when cancel() is called — those are
      // expected and shouldn't reject the parent flow.
      const err = (e as SpeechSynthesisErrorEvent).error;
      if (err === "canceled" || err === "interrupted") {
        resolve();
      } else {
        reject(new Error(`speech error: ${err}`));
      }
    };
    window.speechSynthesis.speak(utt);
  });
}

/**
 * Stop any in-flight or queued speech immediately.
 */
export function cancel(): void {
  if (!isSupported()) return;
  window.speechSynthesis.cancel();
}

/**
 * Some browsers (Chrome, Edge) defer voice loading until the voiceschanged
 * event fires. Components that want to display a "🔊 Read aloud" button can
 * call this on mount and re-render once voices are ready, ensuring the right
 * voice is picked the first time the kid taps the button.
 */
export function onVoicesReady(cb: () => void): () => void {
  if (!isSupported()) {
    cb();
    return () => {};
  }
  if (availableVoices().length > 0) {
    cb();
    return () => {};
  }
  const handler = () => {
    cb();
    window.speechSynthesis.removeEventListener("voiceschanged", handler);
  };
  window.speechSynthesis.addEventListener("voiceschanged", handler);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", handler);
}
