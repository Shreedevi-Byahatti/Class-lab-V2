import { useEffect, useRef, useState } from "react";
import { useStore, ChatMessage } from "@/store";
import { apiAiChat } from "@/lib/api";
import { CREDIT_COST } from "@/lib/credits";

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
}: {
  projectId: string;
  projectTitle?: string;
  currentTaskTitle?: string;
  currentTaskCode?: string;
}) {
  const messages = useStore((s) => s.projects[projectId]?.chatMessages ?? []);
  const appendChat = useStore((s) => s.appendChat);
  const clearChat = useStore((s) => s.clearChat);
  const spendCredits = useStore((s) => s.spendCredits);
  const refundCredits = useStore((s) => s.refundCredits);

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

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

  async function send() {
    const trimmed = input.trim();
    if (!trimmed || busy) return;
    if (!spendCredits("ai-chat")) {
      setErr(`Not enough credits — chat costs ${CREDIT_COST["ai-chat"]}.`);
      return;
    }
    setErr(null);
    const userMsg: ChatMessage = { role: "user", content: trimmed, ts: Date.now() };
    appendChat(projectId, userMsg);
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    setBusy(true);
    try {
      const r = await apiAiChat({
        messages: [...messages, userMsg].slice(-12).map((m) => ({ role: m.role, content: m.content })),
        context: {
          projectTitle,
          currentTaskTitle,
          currentCode: currentTaskCode,
        },
      });
      appendChat(projectId, { role: "assistant", content: r.reply, ts: Date.now() });
    } catch (e: any) {
      refundCredits("ai-chat", "Chat failed");
      setErr(e?.message ?? "Chat failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col" style={{ background: "var(--ctp-base)" }}>
      {/* Header — mascot intro + clear button */}
      <div
        className="px-4 py-2.5 flex items-center justify-between gap-3 shrink-0"
        style={{ borderBottom: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-mantle)" }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-7 h-7 rounded-full flex items-center justify-center text-base shrink-0"
            style={{ background: "linear-gradient(135deg, var(--ctp-mauve), var(--snap-pink))" }}
          >
            🧠
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-extrabold leading-tight" style={{ color: "var(--ctp-text)" }}>
              Concy <span style={{ color: "var(--snap-pink)" }}>· your coding buddy</span>
            </div>
            <div className="text-[10px] truncate" style={{ color: "var(--ctp-subtext0)" }}>
              {currentTaskTitle ? `On task: ${currentTaskTitle}` : "Ask me anything about your project"}
            </div>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => clearChat(projectId)}
            className="text-[11px] font-semibold px-2 py-1 rounded transition-colors"
            style={{ color: "var(--ctp-subtext0)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface0)"; e.currentTarget.style.color = "var(--ctp-text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--ctp-subtext0)"; }}
            title="Clear chat history"
          >
            ↺ Start over
          </button>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollerRef} className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && <EmptyState />}
        {messages.map((m, i) => (
          <Bubble key={i} message={m} />
        ))}
        {busy && (
          <div className="flex items-center gap-2 text-[12px]" style={{ color: "var(--ctp-subtext0)" }}>
            <span className="snap-pulse">💭</span> thinking…
          </div>
        )}
      </div>

      {/* Composer */}
      <div
        className="px-3 py-2 shrink-0"
        style={{ borderTop: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-mantle)" }}
      >
        {err && <div className="text-[11px] mb-1 px-1" style={{ color: "var(--ctp-red)" }}>{err}</div>}
        <div
          className="flex items-end gap-2 px-2 py-1.5 rounded-xl"
          style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}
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
            placeholder="Ask Concy anything — try 'why isn't my loop working?'"
            rows={1}
            className="flex-1 bg-transparent outline-none resize-none text-[13px] py-1.5 px-1"
            style={{ color: "var(--ctp-text)", maxHeight: 140 }}
            disabled={busy}
          />
          <button
            onClick={send}
            disabled={!input.trim() || busy}
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
              color: "#11111b",
              boxShadow: input.trim() && !busy ? "0 4px 12px rgba(255,45,135,0.35)" : "none",
            }}
            title="Send (Enter)"
            aria-label="Send"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
        <div className="text-[10px] mt-1 px-1 flex items-center justify-between" style={{ color: "var(--ctp-overlay1)" }}>
          <span>Enter to send · Shift+Enter for new line</span>
          <span>💎 1 credit per reply</span>
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  const suggestions = [
    "What's the next step?",
    "Explain this error to me",
    "How do I crop an image in Python?",
    "Give me a simpler example",
  ];
  return (
    <div className="py-6 text-center">
      <div className="text-5xl mb-3">👋</div>
      <div className="text-[14px] font-bold mb-1" style={{ color: "var(--ctp-text)" }}>
        Hey, I'm Concy.
      </div>
      <div className="text-[12px] mb-4 max-w-sm mx-auto" style={{ color: "var(--ctp-subtext0)" }}>
        I see what task you're on and what's in your editor. Ask me anything — I won't grade you.
      </div>
      <div className="flex flex-wrap gap-1.5 justify-center max-w-md mx-auto">
        {suggestions.map((s) => (
          <span
            key={s}
            className="text-[11px] px-2.5 py-1 rounded-full"
            style={{
              background: "var(--ctp-surface0)",
              color: "var(--ctp-subtext1)",
            }}
          >
            "{s}"
          </span>
        ))}
      </div>
    </div>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} gap-2`}>
      {!isUser && (
        <span
          className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] shrink-0 mt-1"
          style={{ background: "linear-gradient(135deg, var(--ctp-mauve), var(--snap-pink))" }}
        >
          🧠
        </span>
      )}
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
