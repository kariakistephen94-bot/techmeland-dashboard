"use client";
import { useEffect, useRef, useState } from "react";
import {
  X, Mic, MicOff, PhoneOff, SendHorizonal, AudioLines, BarChart3, Volume2, Square, RotateCcw, FlaskConical, ChevronDown,
} from "lucide-react";
import { useAssistant, type Msg } from "./assistant-provider";
import { Mascot, MASCOT_LABEL } from "./mascot";
import { ChartAnswer } from "./chart-answer";
import { SUGGESTIONS } from "@/modules/assistant/topics";
import { cn } from "@/lib/utils";

export function AssistantPanel() {
  const a = useAssistant();
  if (!a.open) return null;
  return (
    <div role="dialog" aria-label="Medi, AI assistant"
      className="fixed inset-0 z-[55] flex animate-pop-in flex-col bg-surface sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[640px] sm:max-h-[calc(100dvh-120px)] sm:w-[420px] sm:overflow-hidden sm:rounded-xl sm:border sm:border-border sm:shadow-lg">
      <Header />
      <DemoStrip />
      {a.view === "voice" ? <VoiceView /> : <ReadView />}
    </div>
  );
}

function Header() {
  const a = useAssistant();
  const live = a.callStatus === "connected";
  return (
    <header className="flex items-center gap-3 border-b border-border px-3 py-2.5 sm:px-4">
      <Mascot state={a.mascot} size={36} level={a.level} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-tight text-ink">Medi</p>
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <span className={cn("size-1.5 rounded-full", live ? "bg-success" : a.mascot === "idle" ? "bg-faint" : "bg-plum")} />
          {live ? `On a call · ${MASCOT_LABEL[a.mascot]}` : MASCOT_LABEL[a.mascot]}
        </p>
      </div>
      <ViewToggle />
      <button type="button" onClick={() => a.setOpen(false)} aria-label="Close assistant"
        className="flex size-9 items-center justify-center rounded-sm text-muted hover:bg-subtle hover:text-ink sm:size-8">
        <X className="size-4" />
      </button>
    </header>
  );
}

/** Voice ⇄ Read. Same conversation, two ways to take it in: hear it, or read it with the charts. */
function ViewToggle() {
  const { view, setView } = useAssistant();
  const opts = [
    { v: "voice" as const, label: "Voice", Icon: AudioLines },
    { v: "read" as const, label: "Read", Icon: BarChart3 },
  ];
  return (
    <div role="radiogroup" aria-label="Assistant view" className="flex rounded-full border border-border bg-subtle p-0.5">
      {opts.map(({ v, label, Icon }) => (
        <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => setView(v)}
          className={cn("flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors duration-fast sm:h-7 sm:px-2.5",
            view === v ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink")}>
          <Icon className="size-3.5" aria-hidden />{label}
        </button>
      ))}
    </div>
  );
}

function DemoStrip() {
  const { caps } = useAssistant();
  if (!caps.demo) return null;
  return (
    <div className="flex items-center gap-2 border-b border-warning/20 bg-warning-soft px-4 py-1.5 text-xs text-warning-ink">
      <FlaskConical className="size-3.5 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1 truncate">Demo workspace · fictional figures, answered from your demo data</span>
    </div>
  );
}

/* ------------------------------------------------------------------ Voice */

function VoiceView() {
  const a = useAssistant();
  const lastAi = [...a.messages].reverse().find((m) => m.role === "assistant");
  const lastUser = [...a.messages].reverse().find((m) => m.role === "user");
  const live = a.callStatus === "connected";
  const connecting = a.callStatus === "connecting";

  const onMic = () => {
    if (a.caps.voiceAgent) return live ? a.endCall() : void a.startCall();
    if (a.canDictate) return a.dictate();
  };
  const micDisabled = !a.caps.voiceAgent && !a.canDictate;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-5 pb-4 pt-6 text-center">
        <Mascot state={a.mascot} size={168} level={a.level} />
        <p className="mt-1 text-sm font-medium text-ink-2" aria-live="polite">
          {connecting ? "Connecting…" : a.dictating ? "Listening… ask your question" : MASCOT_LABEL[a.mascot]}
        </p>

        <div className="mt-5 w-full min-h-[96px]" aria-live="polite">
          {lastUser && <p className="mb-2 line-clamp-2 text-sm text-muted">“{lastUser.text}”</p>}
          {lastAi ? (
            <>
              <p className="text-lg font-medium leading-snug text-ink">{lastAi.text}</p>
              {lastAi.answer?.chart && (
                <button type="button" onClick={() => a.setView("read")} className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-ink-2 hover:bg-subtle">
                  <BarChart3 className="size-3.5" />See the chart
                </button>
              )}
            </>
          ) : (
            <p className="text-lg font-medium leading-snug text-ink">Hi, I'm Medi. Ask me about revenue, stock, leads or campaigns.</p>
          )}
        </div>

        {a.callError && <p role="alert" className="mt-3 rounded-sm bg-danger-soft px-3 py-2 text-xs text-danger-ink">{a.callError}</p>}
      </div>

      <div className="border-t border-border px-4 pb-2 pt-3">
        <Suggestions compact />
      </div>

      <div className="flex items-center justify-center gap-4 px-4 pb-2 pt-3">
        {live ? (
          <button type="button" onClick={() => a.setMuted(!a.muted)} aria-label={a.muted ? "Unmute microphone" : "Mute microphone"} aria-pressed={a.muted}
            className="flex size-12 items-center justify-center rounded-full border border-border text-ink-2 hover:bg-subtle">
            {a.muted ? <MicOff className="size-5" /> : <Mic className="size-5" />}
          </button>
        ) : <span className="size-12" aria-hidden />}

        <button type="button" onClick={onMic} disabled={micDisabled || connecting}
          aria-label={live ? "End voice conversation" : "Talk to Medi"}
          className={cn("relative flex size-16 items-center justify-center rounded-full text-white shadow-md transition-transform duration-base ease-out hover:scale-105 disabled:opacity-40 disabled:hover:scale-100",
            live ? "bg-danger" : "bg-primary")}>
          {(live || a.dictating) && <span className={cn("absolute inset-0 animate-ping rounded-full opacity-25 [animation-duration:1.8s]", live ? "bg-danger" : "bg-primary")} />}
          {live ? <PhoneOff className="relative size-6" /> : <Mic className="relative size-6" />}
        </button>

        <button type="button" onClick={() => (a.speakingId ? a.stopSpeaking() : lastAi && a.speak(lastAi))} disabled={!lastAi || live}
          aria-label={a.speakingId ? "Stop reading" : "Replay last answer"}
          className="flex size-12 items-center justify-center rounded-full border border-border text-ink-2 hover:bg-subtle disabled:opacity-40">
          {a.speakingId ? <Square className="size-4" /> : <RotateCcw className="size-4" />}
        </button>
      </div>
      <p className="px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] text-center text-2xs leading-4 text-muted">
        {a.caps.voiceAgent ? "Voice by ElevenLabs" : a.canDictate ? "Using your browser's voice · connect ElevenLabs for Medi's real voice" : "Tap a question to hear Medi · connect ElevenLabs to talk"}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ Read */

function ReadView() {
  const a = useAssistant();
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [a.messages.length, a.thinking]);
  const send = () => { a.ask(text); setText(""); };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <AiBubble>
          <p>Hi, I'm Medi. Ask in plain words and I'll answer with the numbers and a chart. Tap <span className="font-medium">Listen</span> on any answer to hear it.</p>
        </AiBubble>
        {a.messages.length === 0 && <div className="mt-4"><Suggestions /></div>}
        <div className="mt-3 flex flex-col gap-3">
          {a.messages.map((m) => m.role === "user" ? (
            <div key={m.id} className="flex justify-end">
              <p className="max-w-[85%] rounded-lg rounded-br-xs bg-primary px-3 py-2 text-sm text-primary-fg">{m.text}</p>
            </div>
          ) : <AnswerBubble key={m.id} m={m} />)}
          {a.thinking && (
            <AiBubble><span className="inline-flex gap-1 py-1" aria-label="Medi is thinking">
              {[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-pulse rounded-full bg-plum" style={{ animationDelay: `${i * 150}ms` }} />)}
            </span></AiBubble>
          )}
        </div>
        <div ref={end} />
      </div>

      {a.messages.length > 0 && (
        <div className="flex justify-between border-t border-border px-4 pt-2">
          <Suggestions compact />
        </div>
      )}
      <form className="flex items-center gap-2 p-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <button type="button" onClick={() => a.setView("voice")} aria-label="Switch to voice"
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border text-ink-2 hover:bg-subtle">
          <Mic className="size-4" />
        </button>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask Medi about your business…" aria-label="Message Medi"
          className="h-10 min-w-0 flex-1 rounded-full border border-border bg-subtle px-4 text-[16px] text-ink placeholder:text-faint focus:border-primary focus:bg-surface focus:shadow-focus focus:outline-none sm:text-sm" />
        <button type="submit" disabled={!text.trim()} aria-label="Send"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-fg transition-opacity disabled:opacity-30">
          <SendHorizonal className="size-4" />
        </button>
      </form>
    </div>
  );
}

function AiBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-soft"><Mascot state="idle" size={24} title="Medi" /></span>
      <div className="min-w-0 flex-1 rounded-lg rounded-tl-xs bg-subtle px-3 py-2 text-sm text-ink">{children}</div>
    </div>
  );
}

function AnswerBubble({ m }: { m: Msg }) {
  const a = useAssistant();
  const reading = a.speakingId === m.id;
  return (
    <AiBubble>
      <p>{m.text}</p>
      {m.answer?.chart && <ChartAnswer chart={m.answer.chart} title={m.answer.title} />}
      {m.answer?.reading && (
        <details className="group mt-2">
          <summary className="flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-muted hover:text-ink">
            <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />Chart reading
          </summary>
          <p className="mt-1 text-xs leading-relaxed text-ink-2">{m.answer.reading}</p>
        </details>
      )}
      <div className="mt-2 flex items-center gap-1">
        <button type="button" onClick={() => (reading ? a.stopSpeaking() : a.speak(m))} aria-pressed={reading}
          className={cn("inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors",
            reading ? "bg-plum-soft text-plum-ink" : "text-ink-2 hover:bg-surface")}>
          {reading ? <><Square className="size-3" />Stop</> : <><Volume2 className="size-3.5" />Listen</>}
        </button>
        {m.answer?.demo && <span className="ml-auto inline-flex items-center gap-1 text-2xs text-warning-ink"><FlaskConical className="size-3" />Demo data</span>}
      </div>
    </AiBubble>
  );
}

function Suggestions({ compact }: { compact?: boolean }) {
  const a = useAssistant();
  return (
    <div className={cn(compact ? "-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" : "flex flex-col gap-1.5")}>
      {!compact && <p className="eyebrow mb-1">Try asking</p>}
      {SUGGESTIONS.map((s) => (
        <button key={s.topic} type="button" onClick={() => a.ask(s.label)} disabled={a.thinking}
          className={cn("text-left text-sm text-ink-2 transition-colors hover:border-border-strong hover:text-ink disabled:opacity-50",
            compact ? "shrink-0 whitespace-nowrap rounded-full border border-border bg-surface px-3 py-1.5 text-xs" : "rounded-md border border-border bg-surface px-3 py-2.5")}>
          {s.label}
        </button>
      ))}
    </div>
  );
}
