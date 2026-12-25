"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ConversationProvider, useConversation } from "@elevenlabs/react";
import { isTopic, type Answer } from "@/modules/assistant/topics";
import type { MascotState } from "./mascot";

export type View = "voice" | "read";
export type Msg = { id: string; role: "user" | "assistant"; text: string; answer?: Answer };
type Caps = { voiceAgent: boolean; speech: boolean; demo: boolean; loaded: boolean };

type Ctx = {
  open: boolean; setOpen: (v: boolean) => void;
  view: View; setView: (v: View) => void;
  messages: Msg[]; clear: () => void;
  caps: Caps;
  mascot: MascotState; level: number;
  /** ElevenLabs live call */
  callStatus: "disconnected" | "connecting" | "connected" | "error";
  callError: string | null;
  startCall: () => Promise<void>; endCall: () => void;
  muted: boolean; setMuted: (m: boolean) => void;
  /** Browser speech recognition, used for demo voice when the agent isn't configured */
  canDictate: boolean; dictating: boolean; dictate: () => void;
  ask: (text: string) => void;
  /** Read a message aloud (ElevenLabs TTS when configured, browser voice otherwise) */
  speak: (m: Msg) => void; stopSpeaking: () => void; speakingId: string | null;
  thinking: boolean;
};

const AssistantCtx = createContext<Ctx | null>(null);
export const useAssistant = () => {
  const c = useContext(AssistantCtx);
  if (!c) throw new Error("useAssistant must be used inside <AssistantProvider>");
  return c;
};

const uid = () => Math.random().toString(36).slice(2, 10);
const spoken = (m: Msg) => (m.answer?.reading ? `${m.text} ${m.answer.reading}` : m.text);

type Recognition = { lang: string; interimResults: boolean; start: () => void; stop: () => void; onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
const getRecognition = (): (new () => Recognition) | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/** Asks the server's read-only tools; says so plainly if the request fails, and never makes up figures. */
async function fetchAnswer(body: { question: string } | { topic: string }): Promise<Answer> {
  try {
    const res = await fetch("/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error();
    return (await res.json()) as Answer;
  } catch {
    return { topic: "help", demo: false, text: "I couldn't reach your data just now. Check that the app is running and you're signed in, then ask again." };
  }
}

export function AssistantProvider({ children }: { children: React.ReactNode }) {
  return <ConversationProvider><Inner>{children}</Inner></ConversationProvider>;
}

function Inner({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [view, setViewState] = useState<View>("voice");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [caps, setCaps] = useState<Caps>({ voiceAgent: false, speech: false, demo: false, loaded: false });
  const [callError, setCallError] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [dictating, setDictating] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;

  const push = useCallback((m: Omit<Msg, "id">) => {
    const msg = { ...m, id: uid() };
    setMessages((l) => [...l, msg]);
    return msg;
  }, []);

  const conversation = useConversation({
    onMessage: ({ message, role }) => push({ role: role === "user" ? "user" : "assistant", text: message }),
    onError: (message) => setCallError(typeof message === "string" ? message : "The voice connection failed."),
    onDisconnect: () => setLevel(0),
    // The agent calls this (configured as a client tool on the ElevenLabs agent) to put a chart on screen
    // while it talks. It gets the chart's reading back so what it says matches what is shown.
    clientTools: {
      show_chart: async (params: Record<string, unknown>) => {
        const topic = params.topic;
        if (!isTopic(topic)) return "Unknown topic.";
        const a = await fetchAnswer({ topic });
        push({ role: "assistant", text: a.text, answer: a });
        return a.demo ? `${a.reading ?? a.text} (This is the demo workspace.)` : a.reading ?? a.text;
      },
    },
  });

  useEffect(() => {
    const saved = localStorage.getItem("tm.assistant.view");
    if (saved === "voice" || saved === "read") setViewState(saved);
    fetch("/api/assistant/status").then((r) => r.json())
      .then((c: { voiceAgent: boolean; speech: boolean; demo: boolean }) => setCaps({ ...c, loaded: true }))
      .catch(() => setCaps({ voiceAgent: false, speech: false, demo: false, loaded: true }));
  }, []);
  const setView = useCallback((v: View) => { setViewState(v); localStorage.setItem("tm.assistant.view", v); }, []);

  /* ---------- reading aloud ---------- */
  const stopSpeaking = useCallback(() => {
    audio.current?.pause(); audio.current = null;
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setSpeakingId(null); setLevel(0);
  }, []);

  const speak = useCallback(async (m: Msg) => {
    stopSpeaking();
    setSpeakingId(m.id);
    const text = spoken(m);
    if (caps.speech) {
      try {
        const res = await fetch("/api/assistant/speech", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
        if (!res.ok) throw new Error();
        const el = new Audio(URL.createObjectURL(await res.blob()));
        audio.current = el;
        el.onended = () => { setSpeakingId(null); setLevel(0); };
        await el.play();
        return;
      } catch { /* fall through to the browser voice */ }
    }
    const synth = window.speechSynthesis;
    if (!synth) { setSpeakingId(null); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.03;
    u.onend = u.onerror = () => { setSpeakingId(null); setLevel(0); };
    synth.speak(u);
  }, [caps.speech, stopSpeaking]);

  /* ---------- asking ---------- */
  const ask = useCallback((raw: string) => {
    const text = raw.trim();
    if (!text) return;
    if (conversation.status === "connected") {
      push({ role: "user", text });
      conversation.sendUserMessage(text);
      return;
    }
    push({ role: "user", text });
    setThinking(true);
    void fetchAnswer({ question: text }).then((a) => {
      setThinking(false);
      const msg = push({ role: "assistant", text: a.text, answer: a });
      if (viewRef.current === "voice") void speak(msg);
    });
  }, [conversation, push, speak]);

  /* ---------- live call ---------- */
  const startCall = useCallback(async () => {
    setCallError(null);
    stopSpeaking();
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setCallError("Microphone access was blocked. Allow it in your browser to talk to Medi.");
      return;
    }
    const res = await fetch("/api/assistant/session", { method: "POST" });
    const body = (await res.json().catch(() => ({}))) as { signedUrl?: string; error?: string };
    if (!res.ok || !body.signedUrl) { setCallError(body.error ?? "Could not start a voice session."); return; }
    conversation.startSession({ signedUrl: body.signedUrl, connectionType: "websocket" });
  }, [conversation, stopSpeaking]);
  const endCall = useCallback(() => conversation.endSession(), [conversation]);

  /* ---------- demo dictation ---------- */
  const Rec = useMemo(getRecognition, []);
  const dictate = useCallback(() => {
    if (!Rec || dictating) return;
    stopSpeaking();
    const r = new Rec();
    r.lang = "en-NG"; r.interimResults = false;
    r.onresult = (e) => ask(e.results[0][0].transcript);
    r.onend = r.onerror = () => setDictating(false);
    setDictating(true);
    r.start();
  }, [Rec, ask, dictating, stopSpeaking]);

  /* ---------- audio level for the mascot ---------- */
  const live = conversation.status === "connected";
  useEffect(() => {
    if (!live && !speakingId) return;
    let raf = 0, t = 0;
    const tick = () => {
      t += 1;
      if (live) setLevel(conversation.isSpeaking ? conversation.getOutputVolume() : conversation.getInputVolume());
      else setLevel(0.45 + Math.sin(t / 5) * 0.3); // browser voice exposes no level: gentle synthetic motion
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, speakingId, conversation]);

  const mascot: MascotState =
    conversation.status === "connecting" || thinking ? "thinking"
    : live ? (conversation.isSpeaking ? "speaking" : "listening")
    : speakingId ? "speaking"
    : dictating ? "listening"
    : "idle";

  const value: Ctx = {
    open, setOpen, view, setView, messages, clear: () => { stopSpeaking(); setMessages([]); },
    caps, mascot, level,
    callStatus: conversation.status, callError, startCall, endCall,
    muted: conversation.isMuted, setMuted: conversation.setMuted,
    canDictate: Boolean(Rec), dictating, dictate,
    ask, speak, stopSpeaking, speakingId, thinking,
  };
  return <AssistantCtx.Provider value={value}>{children}</AssistantCtx.Provider>;
}
