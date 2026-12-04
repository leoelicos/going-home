import type { ItemKind } from "./game/constants";

export function ItemIcon({ kind }: { kind: ItemKind }) {
  switch (kind) {
    case "eyes":
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="#fff" stroke="#a6c8e6" strokeWidth="3" />
          <circle cx="22" cy="26" r="5.5" fill="#2b2230" />
          <circle cx="42" cy="26" r="5.5" fill="#2b2230" />
          <circle cx="23.6" cy="24.2" r="1.8" fill="#fff" />
          <circle cx="43.6" cy="24.2" r="1.8" fill="#fff" />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={19 + i * 6.5} cy={41 + Math.sin((i / 4) * Math.PI) * 6} r="2.6" fill="#2b2230" />
          ))}
        </svg>
      );
    case "nose":
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="#fff" stroke="#a6c8e6" strokeWidth="3" />
          <path d="M16 22 L50 32 L16 42 Z" fill="#ff8a1f" stroke="#d96a00" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M28 27l1 10M38 30l1 5" stroke="#d96a00" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M14 24c-4-6-2-10 2-12M16 20c1-5 5-6 8-5" stroke="#2f9e57" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "hat":
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="#fff" stroke="#a6c8e6" strokeWidth="3" />
          <rect x="21" y="12" width="22" height="26" rx="3" fill="#2b2230" />
          <ellipse cx="32" cy="40" rx="20" ry="5.5" fill="#2b2230" />
          <rect x="21" y="30" width="22" height="7" fill="#9b5de5" />
          <rect x="29" y="30" width="6" height="7" fill="#ffd23f" />
        </svg>
      );
    case "scarf":
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="#fff" stroke="#a6c8e6" strokeWidth="3" />
          <path d="M12 26 Q32 40 52 26" stroke="#ff4d5e" strokeWidth="11" fill="none" strokeLinecap="round" />
          <rect x="38" y="30" width="11" height="24" rx="3" fill="#ff4d5e" />
          <path d="M38 38h11M38 46h11" stroke="#fff" strokeWidth="3" />
          <path d="M20 26l3 9M30 31l1 9" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
}

export function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M8 19h7l10-8v26l-10-8H8z" fill="#fff" stroke="#2a6fb0" strokeWidth="3" strokeLinejoin="round" />
      {muted ? (
        <path d="M31 18l11 12M42 18L31 30" stroke="#ff4d5e" strokeWidth="4" strokeLinecap="round" />
      ) : (
        <>
          <path d="M31 17q6 7 0 14" stroke="#2a6fb0" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M36 12q11 12 0 24" stroke="#2a6fb0" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function PlayIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M16 9l24 15-24 15z" fill="#fff" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

export function AgainIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M38 24a14 14 0 1 1-5-10.7" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      <path d="M36 5v11H25z" fill="#fff" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function TitleArt() {
  return (
    <svg className="title-art" viewBox="0 0 220 120" aria-hidden="true">
      <circle cx="40" cy="38" r="22" fill="#ffd23f" />
      <g stroke="#ffd23f" strokeWidth="5" strokeLinecap="round">
        <path d="M40 4v8M40 64v8M6 38h8M66 38h8M16 14l6 6M58 56l6 6M64 14l-6 6M22 56l-6 6" />
      </g>
      <circle cx="33" cy="35" r="2.6" fill="#7a3b00" />
      <circle cx="47" cy="35" r="2.6" fill="#7a3b00" />
      <path d="M32 44q8 7 16 0" stroke="#7a3b00" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="120" cy="92" r="26" fill="#fff" stroke="#a6c8e6" strokeWidth="3" />
      <circle cx="120" cy="56" r="19" fill="#fff" stroke="#a6c8e6" strokeWidth="3" />
      <circle cx="114" cy="53" r="2.8" fill="#2b2230" />
      <circle cx="126" cy="53" r="2.8" fill="#2b2230" />
      <path d="M120 58l14 3-14 4z" fill="#ff8a1f" />
      <rect x="107" y="26" width="26" height="20" rx="3" fill="#2b2230" />
      <rect x="100" y="43" width="40" height="6" rx="3" fill="#2b2230" />
      <rect x="107" y="38" width="26" height="5" fill="#9b5de5" />
      <path d="M103 70q17 12 34 0" stroke="#ff4d5e" strokeWidth="8" fill="none" strokeLinecap="round" />
      <circle cx="184" cy="84" r="24" fill="#e63946" />
      <circle cx="184" cy="64" r="17" fill="#ffd9b3" />
      <path d="M166 66q18 38 36 0q-18 10-36 0z" fill="#fff" stroke="#e3eef8" strokeWidth="2" />
      <ellipse cx="177" cy="68" rx="7" ry="4" fill="#fff" />
      <ellipse cx="191" cy="68" rx="7" ry="4" fill="#fff" />
      <circle cx="184" cy="63" r="3.2" fill="#ff8f8f" />
      <path d="M176 57q3-3 6 0M186 57q3-3 6 0" stroke="#2b2230" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M166 56q2-26 28-22q10 2 14 10l-10 3q-4 0-4 6z" fill="#e63946" />
      <rect x="164" y="49" width="40" height="9" rx="4.5" fill="#fff" />
      <circle cx="208" cy="45" r="6" fill="#fff" />
    </svg>
  );
}
