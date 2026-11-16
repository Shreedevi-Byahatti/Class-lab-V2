import { useEffect, useRef, useState } from "react";
import { useStore, ChatMessage } from "@/store";
import { apiAiChat, REMOVED_CHAT_MESSAGE } from "@/lib/api";
import { CREDIT_COST } from "@/lib/credits";
import { avatarStyle } from "@/lib/profile";
import { usesStandardSizes } from "@/lib/standardSizes";

/** Concy as the Teach the Machine L1-L5 lessons draw it (the orange helper), so their LabChat shows the same
 *  Concy the lesson introduces. Cut out of /tiny/doodle/concy-wave.webp. Every other lesson keeps the
 *  LabChat avatar it shipped with (lib/standardSizes). */
const CONCY_AVATAR = "/concy-avatar.png";

/**
 * Per-project AI buddy ("Concy") tab. Persistent message history lives on
 * the project state; system persona is kid-friendly + scoped to the current
 * lesson task. Free helpers (prompt assist, explain) are 0 credits, but this
 * full conversational reply costs 1 credit per turn.
 */
export function ChatPanel({
  projectId,
  projectTitle,
  currentTaskTitle,
  currentTaskCode,
  currentBlocksJson,
  completedTaskTitles,
  assetFilenames,
  openFileNames,
  ageBand,
}: {
  projectId: string;
  projectTitle?: string;
  currentTaskTitle?: string;
  currentTaskCode?: string;
  /** For App Lab projects: the kid's Blockly workspace JSON. Passed to Concy
   *  so it can answer questions like "what does my game do?" with awareness
   *  of the actual blocks, not just the lesson task title. */
  currentBlocksJson?: unknown;
  /** Titles of tasks the student has finished, so Concy knows what's done. */
  completedTaskTitles?: string[];
  /** Asset filenames in the project. */
  assetFilenames?: string[];
  /** Currently-open code file names. */
  openFileNames?: string[];
  /** The lesson's grade band, so Concy speaks to that age. */
  ageBand?: string;
}) {
  const concy = usesStandardSizes(projectId);
  const messages = useStore((s) => s.projects[projectId]?.chatMessages ?? []);
  const appendChat = useStore((s) => s.appendChat);
  const clearChat = useStore((s) => s.clearChat);
  const beginAiCharge = useStore((s) => s.beginAiCharge);
  const endAiCharge = useStore((s) => s.endAiCharge);
  const userAvatarId = useStore((s) => s.profile.avatarId);
  // Right-click → "Help me understand" / "Debug this" hands off here.
  const chatPrefill = useStore((s) => s.chatPrefill);
  const consumeChatPrefill = useStore((s) => s.consumeChatPrefill);

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // The child's message waits here, on screen but NOT in the saved history,
  // until the server has answered. In the server's enforce mode a blocked
  // message comes back as `safety: "input"` and is saved as REMOVED_CHAT_MESSAGE,
  // so its words never reach the saved progress, even for the half second
  // before the next save. In monitor mode (the default) nothing is blocked and
  // the message is saved as typed.
  const [pending, setPending] = useState<ChatMessage | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  // Hold the latest `send` so the prefill effect can fire it without
  // re-running every time `input` / `busy` flips.
  const sendRef = useRef<((t?: string) => Promise<void>) | null>(null);

  // Autoscroll only when the user is near the bottom (avoids ripping them
  // away from the middle of a long thread mid-reply).
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 200;
    if (nearBottom) el.scrollTop = el.scrollHeight;
  }, [messages, busy]);

  // Autogrow the textarea up to ~5 lines.
  function autogrow(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }

  async function send(textOverride?: string) {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || busy) return;
    const charge = beginAiCharge("ai-chat");
    if (!charge.ok) {
      setErr(`Not enough credits, chat costs ${CREDIT_COST["ai-chat"]}.`);
      return;
    }
    setErr(null);
    const userMsg: ChatMessage = { role: "user", content: trimmed, ts: Date.now() };
    setPending(userMsg);
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    setBusy(true);
    try {
      // Stuff project context into the chat call so Concy knows what the
      // student has touched (assets, completed steps, open files), without
      // this it'll happily explain step 5 to someone still on step 1.
      const contextLines: string[] = [];
      if (completedTaskTitles && completedTaskTitles.length > 0) {
        contextLines.push(`Steps already completed: ${completedTaskTitles.join(", ")}`);
      }
      if (assetFilenames && assetFilenames.length > 0) {
        contextLines.push(`Assets in project: ${assetFilenames.join(", ")}`);
      }
      if (openFileNames && openFileNames.length > 0) {
        contextLines.push(`Open code files: ${openFileNames.join(", ")}`);
      }
      if (currentBlocksJson) {
        // App Lab project, pass the raw Blockly workspace JSON. Concy is
        // smart enough to parse it; that's cheaper than us pre-summarizing
        // and risks losing the structure the AI needs to answer "what does
        // my code do?" precisely.
        try {
          const json = JSON.stringify(currentBlocksJson);
          // Hard cap so an absurdly-large workspace doesn't bust context.
          if (json.length < 12000) {
            contextLines.push(`This is an App Lab (Blockly) project. The student's current workspace JSON: ${json}`);
          } else {
            contextLines.push(`This is an App Lab (Blockly) project. Workspace is ${json.length} chars (too large to include); answer at a high level.`);
          }
        } catch {
          // ignore, workspace JSON malformed; just skip the context
        }
      }
      const extraContext = contextLines.length > 0 ? contextLines.join("\n") : undefined;

      const r = await apiAiChat({
        messages: [...messages, userMsg].slice(-12).map((m) => ({ role: m.role, content: m.content })),
        context: {
          projectTitle,
          currentTaskTitle,
          currentCode: currentTaskCode,
          extra: extraContext,
        },
        creditKey: charge.creditKey,
        ageBand,
      });
      endAiCharge("ai-chat", charge.creditKey, { ok: true, balance: r.credits?.balance });
      appendChat(projectId, r.safety === "input" ? { ...userMsg, content: REMOVED_CHAT_MESSAGE } : userMsg);
      appendChat(projectId, { role: "assistant", content: r.reply, ts: Date.now() });
    } catch (e: any) {
      endAiCharge("ai-chat", charge.creditKey, { ok: false, error: e }, "Chat failed");
      setErr(e?.message ?? "Chat failed");
      // not checked, so not saved: the words go back in the box to send again
      setInput((cur) => (cur.trim() ? cur : trimmed));
    } finally {
      setPending(null);
      setBusy(false);
    }
  }

  // Allow EmptyState's suggestion pills to pre-fill the input.
  function applySuggestion(text: string) {
    setInput(text);
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        autogrow(inputRef.current);
      }
    });
  }

  // Keep a ref to the latest `send` so the prefill effect can call the
  // current closure (with current `busy` / `messages`) without itself
  // depending on them.
  sendRef.current = send;

  // Pick up right-click → "Help me understand" / "Debug this" hand-offs.
  // The store carries the rendered prompt + autoSend flag; we consume once.
  useEffect(() => {
    if (!chatPrefill || chatPrefill.projectId !== projectId) return;
    const { text, autoSend } = chatPrefill;
    consumeChatPrefill();
    if (autoSend) {
      // Fire send directly, don't touch input state so the user sees the
      // message land as a chat bubble rather than a long pre-fill.
      void sendRef.current?.(text);
    } else {
      setInput(text);
      requestAnimationFrame(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          autogrow(inputRef.current);
        }
      });
    }
  }, [chatPrefill, projectId, consumeChatPrefill]);

  return (
    <div className="flex-1 min-h-0 relative" style={{ background: "var(--ctp-base)" }}>
      {/* Centered chat column, like ChatGPT/Claude, messages don't span
       *  edge-to-edge. Scroll area takes the full panel height; the floating
       *  composer overlays the bottom so the column appears uninterrupted. */}
      <div ref={scrollerRef} className="h-full overflow-y-auto thin-scroll">
        {/* Top-right floating "Start over", replaces the old header strip */}
        {messages.length > 0 && (
          <button
            onClick={() => clearChat(projectId)}
            className="absolute top-2 right-3 z-10 text-[11px] font-semibold px-2 py-1 rounded transition-colors"
            style={{
              color: "var(--ctp-subtext0)",
              background: "var(--ctp-mantle)",
              border: "1px solid var(--ctp-surface0)",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface0)"; e.currentTarget.style.color = "var(--ctp-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "var(--ctp-mantle)"; e.currentTarget.style.color = "var(--ctp-subtext0)"; }}
            title="Clear chat history"
          >
            ↺ Start over
          </button>
        )}

        <div className="mx-auto w-full max-w-[680px] px-4 pt-6 pb-[120px] space-y-4">
          {messages.length === 0 && !pending && (
            <EmptyState
              currentTaskTitle={currentTaskTitle}
              onPick={applySuggestion}
              concy={concy}
            />
          )}
          {messages.map((m, i) => (
            <Bubble key={i} message={m} userAvatarId={userAvatarId} concy={concy} />
          ))}
          {pending && <Bubble message={pending} userAvatarId={userAvatarId} concy={concy} />}
          {busy && (
            <div className="flex items-center gap-2 text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>
              {concy ? (
                <img
                  src={CONCY_AVATAR}
                  alt="Concy"
                  className="w-8 h-8 object-contain shrink-0 snap-pulse"
                />
              ) : (
                <img
                  src="/labchat-avatar.png"
                  alt="Concy"
                  className="w-7 h-7 rounded-full shrink-0 snap-pulse"
                  style={{ background: "linear-gradient(135deg, var(--ctp-mauve), var(--snap-pink))" }}
                />
              )}
              {concy ? "working on it…" : "thinking…"}
            </div>
          )}
        </div>
      </div>

      {/* Soft fade above the floating composer so scrolling messages
       *  disappear into the background instead of bleeding under the pill. */}
      <div
        className="absolute left-0 right-0 bottom-0 h-32 pointer-events-none"
        style={{ background: "linear-gradient(to top, var(--ctp-base) 30%, transparent)" }}
      />

      {/* Floating composer, rounded rectangle (NOT pill) so multi-line text
       *  doesn't break the shape. Send button anchored bottom-right of the
       *  textarea so it stays put no matter how tall the input gets. */}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-4 w-full max-w-[680px] px-4 pointer-events-none">
        {err && <div className="text-[11px] mb-1 px-3 pointer-events-auto" style={{ color: "var(--ctp-red)" }}>{err}</div>}
        <div
          className="chat-pill relative pointer-events-auto"
          style={{
            background: "var(--ctp-mantle)",
            border: "1px solid var(--ctp-surface0)",
            borderRadius: 4,
            boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
            transition: "border-color 150ms ease, box-shadow 150ms ease",
          }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => { setInput(e.target.value); autogrow(e.target); }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ask Concy anything…"
            rows={1}
            className="chat-input block w-full resize-none text-[14px]"
            style={{
              color: "var(--ctp-text)",
              maxHeight: 200,
              // reserve space on the right for the send button
              padding: "12px 56px 12px 18px",
              lineHeight: "20px",
            }}
            disabled={busy}
          />
          <button
            onClick={() => send()}
            disabled={!input.trim() || busy}
            className="absolute bottom-2 right-2 rounded-full flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              width: "1.8rem",
              height: "1.8rem",
              background: input.trim() && !busy
                ? "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))"
                : "var(--ctp-surface0)",
              color: input.trim() && !busy ? "#11111b" : "var(--ctp-subtext0)",
              boxShadow: input.trim() && !busy ? "0 4px 12px rgba(255,45,135,0.35)" : "none",
            }}
            title="Send (Enter)"
            aria-label="Send"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  currentTaskTitle,
  onPick,
  concy,
}: {
  currentTaskTitle?: string;
  onPick: (text: string) => void;
  concy: boolean;
}) {
  const suggestions = [
    "What's the next step?",
    "Explain this error to me",
    "How do I crop an image in Python?",
    "Give me a simpler example",
  ];
  return (
    <div className="py-10 text-center">
      {concy ? (
        <div className="w-20 h-20 mx-auto mb-2 flex items-center justify-center">
          <img src={CONCY_AVATAR} alt="Concy" className="w-20 h-20 object-contain"
               onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
        </div>
      ) : (
        <div
          className="w-14 h-14 mx-auto mb-3 rounded-full flex items-center justify-center"
          style={{
            background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
            boxShadow: "0 12px 28px rgba(255,45,135,0.35)",
          }}
        >
          <img src="/labchat-avatar.png" alt="Concy" className="w-14 h-14 rounded-full"
               onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
        </div>
      )}
      <div className="text-[20px] font-extrabold mb-1 hero-text">
        Hey, I'm Concy.
      </div>
      <div className="text-[13px] mb-5 max-w-md mx-auto" style={{ color: "var(--ctp-subtext0)" }}>
        {currentTaskTitle
          ? <>You're on <span style={{ color: "var(--ctp-text)", fontWeight: 600 }}>{currentTaskTitle}</span>, ask me anything.</>
          : "I see what task you're on and what's in your editor. Ask me anything, I won't grade you."}
      </div>
      <div className="flex flex-wrap gap-1.5 justify-center max-w-md mx-auto">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onPick(s)}
            className="text-[12px] px-3 py-1.5 rounded-full transition-colors press-bounce"
            style={{
              background: "var(--ctp-surface0)",
              color: "var(--ctp-subtext1)",
              border: "1px solid transparent",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--snap-pink)"; e.currentTarget.style.color = "var(--ctp-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "transparent"; e.currentTarget.style.color = "var(--ctp-subtext1)"; }}
          >
            "{s}"
          </button>
        ))}
      </div>
    </div>
  );
}

function Bubble({ message, userAvatarId, concy }: { message: ChatMessage; userAvatarId: number | null; concy: boolean }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} gap-2 items-start`}>
      {!isUser && (concy ? (
        <img
          src={CONCY_AVATAR}
          alt="Concy"
          className="w-8 h-8 object-contain shrink-0"
        />
      ) : (
        <img
          src="/labchat-avatar.png"
          alt="Concy"
          className="w-7 h-7 rounded-full shrink-0 mt-0.5"
          style={{ background: "linear-gradient(135deg, var(--ctp-mauve), var(--snap-pink))" }}
        />
      ))}
      <div
        className="max-w-[78%] rounded-2xl px-3 py-2 text-[13px] leading-relaxed"
        style={{
          backgroundColor: isUser ? "var(--ctp-mauve)" : "var(--ctp-surface0)",
          color: isUser ? "var(--ctp-crust)" : "var(--ctp-text)",
          borderTopRightRadius: isUser ? 4 : undefined,
          borderTopLeftRadius: !isUser ? 4 : undefined,
        }}
      >
        <ChatMarkdown body={message.content} />
      </div>
      {isUser && userAvatarId !== null && (
        <div
          className="w-7 h-7 rounded-full shrink-0 mt-0.5"
          style={avatarStyle(userAvatarId as any)}
          aria-hidden
        />
      )}
    </div>
  );
}

/* Reuses the same minimal markdown rules as TheoryPopup (no extra deps). */
function ChatMarkdown({ body }: { body: string }) {
  const blocks = body.split(/```/g);
  return (
    <>
      {blocks.map((block, i) =>
        i % 2 === 1 ? (
          <pre
            key={i}
            className="font-mono text-[12px] my-1.5 p-2 rounded overflow-x-auto whitespace-pre"
            style={{ backgroundColor: "var(--ctp-crust)", color: "var(--ctp-green)" }}
          >
            {block.replace(/^\w*\n/, "")}
          </pre>
        ) : (
          <span key={i} className="whitespace-pre-wrap">{renderInline(block)}</span>
        ),
      )}
    </>
  );
}

function renderInline(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) out.push(<strong key={++key}>{tok.slice(2, -2)}</strong>);
    else out.push(
      <code key={++key} className="font-mono text-[12px] px-1 py-0.5 rounded" style={{ background: "var(--ctp-crust)", color: "var(--snap-yellow)" }}>
        {tok.slice(1, -1)}
      </code>,
    );
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
