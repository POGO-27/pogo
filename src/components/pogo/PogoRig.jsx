import { useId } from "react";
import { cn } from "@/lib/utils";
import "./pogo.css";

export const POGO_STATES = [
  "idle",
  "walk",
  "run",
  "wave",
  "jump",
  "spin",
  "celebrate",
  "sleep",
  "sit",
  "look",
  "tilt",
  "point",
  "wag",
];

const LABELS = {
  walk: "Pogo walking",
  run: "Pogo running",
  wave: "Pogo waving",
  jump: "Pogo jumping",
  spin: "Pogo spinning",
  celebrate: "Pogo celebrating",
  sleep: "Pogo sleeping",
  sit: "Pogo sitting",
  look: "Pogo looking around",
  tilt: "Pogo tilting its head",
  point: "Pogo pointing",
  wag: "Pogo wagging its tail",
  idle: "Pogo, your planner companion",
};

/**
 * The character itself: one hand-built SVG rig whose parts (head, ears, eyes,
 * tail, legs) are animated independently, so Pogo genuinely walks, waves,
 * sits, sleeps and celebrates instead of a picture being nudged around.
 */
export default function PogoRig({ mood = "idle", className, label, prop }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const state = POGO_STATES.includes(mood) ? mood : "idle";

  return (
    <div className={cn("pogo-frame", `pogo-${state}`, className)} role="img" aria-label={label || LABELS[state]}>
      <svg viewBox="0 0 220 220" className="pogo-svg" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={`${uid}-cream`} x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0" stopColor="#FFFDF8" />
            <stop offset="1" stopColor="#F3E5CF" />
          </linearGradient>
          <linearGradient id={`${uid}-blue`} x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stopColor="#DDEEFC" />
            <stop offset="1" stopColor="#B6D4F0" />
          </linearGradient>
          <clipPath id={`${uid}-head`}>
            <ellipse cx="110" cy="84" rx="52" ry="47" />
          </clipPath>
        </defs>

        <ellipse className="pogo-shadow" cx="110" cy="203" rx="46" ry="8" fill="#2B3339" opacity="0.1" />

        <g className="pogo-float">
          <g className="pogo-tail">
            <path
              d="M154 168 C179 162 192 142 182 121"
              stroke={`url(#${uid}-cream)`}
              strokeWidth="15"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="182" cy="121" r="8.6" fill="#B6D4F0" />
            <circle cx="179.6" cy="118.4" r="3" fill="#E4F1FC" opacity="0.85" />
          </g>

          <path
            d="M110 118 C148 118 162 144 160 170 C158 190 140 200 110 200 C80 200 62 190 60 170 C58 144 72 118 110 118 Z"
            fill={`url(#${uid}-cream)`}
          />
          <ellipse cx="110" cy="160" rx="23" ry="27" fill="#D9EAF9" opacity="0.5" />

          <g className="pogo-leg pogo-leg-l">
            <path d="M84 150 C77 161 75 179 79 190" stroke="#F0E0C8" strokeWidth="16" strokeLinecap="round" fill="none" />
            <ellipse cx="80" cy="192" rx="15" ry="10" fill="#FFFBF3" />
            <ellipse cx="80" cy="195.5" rx="7" ry="3.6" fill="#CFE4F7" />
          </g>
          <g className="pogo-leg pogo-leg-r">
            <path d="M136 150 C143 161 145 179 141 190" stroke="#F0E0C8" strokeWidth="16" strokeLinecap="round" fill="none" />
            <ellipse cx="140" cy="192" rx="15" ry="10" fill="#FFFBF3" />
            <ellipse cx="140" cy="195.5" rx="7" ry="3.6" fill="#CFE4F7" />
          </g>

          {prop === "basket" ? (
            <g>
              <path
                d="M86 166 c0 -12 10 -19 24 -19 s24 7 24 19"
                stroke="#B6D4F0"
                strokeWidth="4.5"
                fill="none"
                strokeLinecap="round"
              />
              <path d="M72 166 h76 l-9 27 a7 7 0 0 1 -7 6 h-44 a7 7 0 0 1 -7 -6 z" fill="#EAD7B9" stroke="#D9C09B" strokeWidth="2" />
              <path d="M81 177 h58" stroke="#D9C09B" strokeWidth="2" />
              <ellipse cx="100" cy="160" rx="7" ry="9" fill="#CFE4F7" />
              <ellipse cx="122" cy="159" rx="6" ry="8" fill="#DDEEFC" />
            </g>
          ) : null}

          {prop === "book" ? (
            <g>
              <rect x="79" y="149" width="62" height="43" rx="7" fill="#FFFBF3" stroke="#DCC5A2" strokeWidth="2" />
              <path d="M110 149 v43" stroke="#DCC5A2" strokeWidth="2" />
              <path d="M91 164 h12 M91 173 h12 M118 164 h12" stroke="#CFE4F7" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          ) : null}

          <g className="pogo-head">
            <g className="pogo-ear-l">
              <path
                d="M74 48 C50 40 30 56 32 86 C34 106 48 114 60 104 C52 88 60 64 74 48 Z"
                fill={`url(#${uid}-blue)`}
              />
              <path
                d="M69 59 C56 60 47 71 47 86"
                stroke="#EAF5FE"
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
                opacity="0.7"
              />
            </g>
            <g className="pogo-ear-r">
              <path
                d="M146 48 C170 40 190 56 188 86 C186 106 172 114 160 104 C168 88 160 64 146 48 Z"
                fill={`url(#${uid}-blue)`}
              />
              <path
                d="M151 59 C164 60 173 71 173 86"
                stroke="#EAF5FE"
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
                opacity="0.7"
              />
            </g>

            <ellipse cx="110" cy="84" rx="52" ry="47" fill={`url(#${uid}-cream)`} />

            <g clipPath={`url(#${uid}-head)`}>
              <ellipse cx="76" cy="65" rx="19" ry="16" fill="#CFE4F7" opacity="0.72" />
              <ellipse cx="150" cy="104" rx="13" ry="9" fill="#CFE4F7" opacity="0.4" />
            </g>

            <ellipse cx="110" cy="103" rx="27" ry="19" fill="#FFFBF3" />

            <g className="pogo-eye">
              <ellipse cx="88" cy="79" rx="6.6" ry="7.6" fill="#2B3339" />
              <circle cx="85.6" cy="76.2" r="2.2" fill="#FFFFFF" />
            </g>
            <g className="pogo-eye">
              <ellipse cx="132" cy="79" rx="6.6" ry="7.6" fill="#2B3339" />
              <circle cx="129.6" cy="76.2" r="2.2" fill="#FFFFFF" />
            </g>

            <path
              d="M110 92 C116 92 120 96 120 99.5 C120 103.5 115 106.5 110 106.5 C105 106.5 100 103.5 100 99.5 C100 96 104 92 110 92 Z"
              fill="#2B3339"
            />
            <path
              d="M110 106.5 L110 111.5 M110 111.5 C106 116.5 100 116.5 97 112.5 M110 111.5 C114 116.5 120 116.5 123 112.5"
              stroke="#2B3339"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />

            <ellipse cx="75" cy="102" rx="8" ry="4.6" fill="#F2C9BE" opacity="0.55" />
            <ellipse cx="145" cy="102" rx="8" ry="4.6" fill="#F2C9BE" opacity="0.55" />

            <g className="pogo-zzz" opacity="0" stroke="#9CBEDD" strokeWidth="2.6" strokeLinecap="round" fill="none">
              <path d="M160 62 h8 l-8 8 h8" />
              <path d="M172 48 h7 l-7 7 h7" opacity="0.8" />
              <path d="M184 34 h6 l-6 6 h6" opacity="0.6" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}