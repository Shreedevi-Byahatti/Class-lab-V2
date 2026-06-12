/**
 * Text-to-speech is currently DISABLED across the app — every export is a
 * no-op stub. Teachers requested no auto-narration so they could lead the
 * read-aloud themselves.
 *
 * Call sites (ConceptBeats, RoboOnboardingOverlay, LessonSidebar,
 * SproutSidebar, ProjectWorkspacePage, LevelCompleteSplash, blockly/worker
 * say-block) are untouched on purpose: speak()/cancel() resolve quietly so
 * the integration code is one revert away from working again.
 *
 * To restore: replace the body of this file with the previous implementation
 * (see git history at commit 6e01a4b for the full Web Speech API version),
 * and un-comment the speaker icons marked `[voice-ui]` in:
 *   - client/src/components/concepts/ConceptBeats.tsx
 *   - client/src/components/workspace/SproutSidebar.tsx
 *   - client/src/components/workspace/LessonSidebar.tsx
 */

type SpeakOpts = {
  rate?: number;
  pitch?: number;
  volume?: number;
  lang?: string;
  voiceName?: string;
};

export function isSupported(): boolean {
  return false;
}

export function availableVoices(): SpeechSynthesisVoice[] {
  return [];
}

export function pickFriendlyVoice(): SpeechSynthesisVoice | null {
  return null;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function speak(_text: string, _opts: SpeakOpts = {}): Promise<void> {
  return Promise.resolve();
}

export function cancel(): void {
  // no-op
}

export function onVoicesReady(cb: () => void): () => void {
  cb();
  return () => {};
}
