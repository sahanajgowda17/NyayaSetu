interface BrandMarkProps {
  className?: string;
}

/**
 * Original geometric NyayaSetu civic seal (scales of justice + bridge base).
 * Intentionally does NOT use the State Emblem of India in compliance with
 * the State Emblem of India (Prohibition of Improper Use) Act, 2005.
 */
export function BrandMark({ className = 'h-12 w-12' }: BrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="30" fill="#0B2545" stroke="#B48A3E" strokeWidth="2.5" />
      <circle
        cx="32"
        cy="32"
        r="24.5"
        fill="none"
        stroke="#E8D8B3"
        strokeWidth="0.9"
        strokeDasharray="2 3"
      />
      <line
        x1="32"
        y1="14"
        x2="32"
        y2="46"
        stroke="#FAF8F4"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="32" cy="13.5" r="2.2" fill="#E8D8B3" />
      <line
        x1="19"
        y1="22"
        x2="45"
        y2="22"
        stroke="#E8D8B3"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M19 22 L14 33.5 H24 Z"
        fill="none"
        stroke="#FAF8F4"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M45 22 L40 33.5 H50 Z"
        fill="none"
        stroke="#FAF8F4"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Bridge base representing "Setu" (bridge to justice) */}
      <path
        d="M19 49 Q32 42 45 49"
        fill="none"
        stroke="#B48A3E"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <line x1="22" y1="50" x2="42" y2="50" stroke="#E8D8B3" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
