import { useId } from "react";
import { cn } from "@/lib/utils";

export type MascotState = "offline" | "idle" | "listening" | "thinking" | "speaking";

export const MASCOT_LABEL: Record<MascotState, string> = {
  offline: "Asleep", idle: "Ready", listening: "Listening", thinking: "Thinking", speaking: "Speaking",
};

/**
 * Medi — Techmeland's assistant. A green capsule robot with stethoscope earpieces and a clinical-cross antenna.
 * The cross glows green while Medi listens and plum while it speaks (same rule as the rest of the product).
 * `level` (0–1) is the live audio level; it drives the mouth and the halo while speaking or listening.
 */
export function Mascot({ state, size = 120, level = 0, className, title }: {
  state: MascotState; size?: number; level?: number; className?: string; title?: string;
}) {
  // Unique gradient ids per instance: a hidden copy (display:none) must not own the gradients others reference.
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const body = `medi-body-${id}`, visor = `medi-visor-${id}`;
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} data-state={state}
      style={{ ["--lvl" as string]: Math.min(1, Math.max(0, level)).toFixed(2) }}
      className={cn("medi overflow-visible", className)} role="img" aria-label={title ?? `Medi, ${MASCOT_LABEL[state]}`}>
      <defs>
        <linearGradient id={body} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2E9A14" />
          <stop offset="100%" stopColor="#015A04" />
        </linearGradient>
        <radialGradient id={visor} cx="0.35" cy="0.25" r="0.9">
          <stop offset="0%" stopColor="#143217" />
          <stop offset="100%" stopColor="#061407" />
        </radialGradient>
      </defs>

      {/* ground shadow */}
      <ellipse className="medi-shadow" cx="60" cy="112" rx="26" ry="4" fill="#122012" opacity=".14" />

      <g className="medi-float">
        {/* halo: audio-reactive while live */}
        <circle className="medi-halo" cx="60" cy="62" r="50" fill="none" strokeWidth="2" />

        {/* antenna with clinical cross */}
        <line x1="60" y1="28" x2="60" y2="15" stroke="#015A04" strokeWidth="3" strokeLinecap="round" />
        <g className="medi-cross">
          <rect x="55.5" y="3" width="9" height="15" rx="2.2" />
          <rect x="52.5" y="6" width="15" height="9" rx="2.2" />
        </g>

        {/* stethoscope earpieces */}
        <rect className="medi-ear" x="9" y="52" width="10" height="22" rx="5" fill="#015A04" />
        <rect className="medi-ear medi-ear-r" x="101" y="52" width="10" height="22" rx="5" fill="#015A04" />

        {/* head */}
        <rect x="16" y="26" width="88" height="74" rx="32" fill={`url(#${body})`} />
        <path d="M34 33 Q60 25 86 33" stroke="white" strokeOpacity=".22" strokeWidth="4" strokeLinecap="round" fill="none" />

        {/* visor */}
        <rect x="26" y="44" width="68" height="42" rx="21" fill={`url(#${visor})`} />

        {/* eyes (awake) */}
        <g className="medi-eyes">
          <rect className="medi-eye" x="42" y="55" width="9" height="13" rx="4.5" />
          <rect className="medi-eye" x="69" y="55" width="9" height="13" rx="4.5" />
        </g>
        {/* eyes (asleep) */}
        <g className="medi-sleep" stroke="#5F6B66" strokeWidth="2.6" strokeLinecap="round" fill="none">
          <path d="M42 62 q4.5 4 9 0" /><path d="M69 62 q4.5 4 9 0" />
        </g>

        {/* mouth: bars while speaking, a small smile otherwise */}
        <path className="medi-smile" d="M54 75 q6 4 12 0" stroke="#B2F488" strokeOpacity=".7" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <g className="medi-mouth">
          <rect x="50" y="73" width="3" height="7" rx="1.5" />
          <rect x="55.5" y="71" width="3" height="11" rx="1.5" />
          <rect x="61" y="72" width="3" height="9" rx="1.5" />
          <rect x="66.5" y="73.5" width="3" height="6" rx="1.5" />
        </g>

        {/* cheeks */}
        <circle cx="35" cy="76" r="3.2" fill="#C9A3D8" opacity=".35" />
        <circle cx="85" cy="76" r="3.2" fill="#C9A3D8" opacity=".35" />
      </g>

      {/* thinking dots */}
      <g className="medi-dots" fill="#8A5A9A">
        <circle cx="96" cy="22" r="3" /><circle cx="105" cy="16" r="2.3" /><circle cx="112" cy="9" r="1.7" />
      </g>
      {/* sleeping z */}
      <text className="medi-z" x="94" y="24" fontSize="13" fontWeight="700" fill="#98A19B" fontFamily="var(--font-sans)">z</text>
    </svg>
  );
}
