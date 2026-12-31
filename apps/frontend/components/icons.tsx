type LineIconProps = { size?: number; path: string; color?: string };

function LineIcon({ size = 22, path, color = "currentColor" }: LineIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d={path} />
    </svg>
  );
}

const GOLD = "var(--color-accent)";

export const BackIcon = () => <LineIcon size={20} path="M15 6l-6 6 6 6" />;
export const ChevronIcon = () => (
  <LineIcon size={20} path="M9 6l6 6-6 6" color="var(--color-text-secondary)" />
);
export const CloseIcon = () => (
  <LineIcon size={20} path="M6 6l12 12M18 6L6 18" />
);
export const MinusIcon = () => <LineIcon path="M5 12h14" />;
export const PlusIcon = () => <LineIcon path="M12 5v14M5 12h14" />;
export const InviteIcon = ({ size = 24 }: { size?: number }) => (
  <LineIcon
    size={size}
    color={GOLD}
    path="M16 21v-2a6 6 0 0 0-12 0v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M19 8v6M16 11h6"
  />
);
export const RulesIcon = () => (
  <LineIcon
    size={24}
    color={GOLD}
    path="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 9h6M9 13h6"
  />
);
export const ProblemIcon = () => (
  <LineIcon
    size={24}
    color={GOLD}
    path="M12 8v5M12 17v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18"
  />
);
export const AnnounceIcon = ({ size = 24 }: { size?: number }) => (
  <LineIcon
    size={size}
    color={GOLD}
    path="M4 10v4h3l8 5V5L7 10zM19 9a4 4 0 0 1 0 6"
  />
);
export const DrinkIcon = () => (
  <LineIcon size={24} color={GOLD} path="M6 3h12l-2 18H8zM7 9h10" />
);
export const FlagIcon = () => <LineIcon size={24} path="M6 22V3l12 5-12 5" />;
export const SearchIcon = () => (
  <LineIcon
    size={20}
    color={GOLD}
    path="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4"
  />
);
export const SparkIcon = ({ size = 44 }: { size?: number }) => (
  <LineIcon
    size={size}
    path="M12 2Q12.5 11 22 12Q12.5 13 12 22Q11.5 13 2 12Q11.5 11 12 2"
  />
);

export function MoreIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="26"
      height="24"
      fill={GOLD}
      aria-hidden="true"
    >
      <circle cx="4.5" cy="12" r="2.4" />
      <circle cx="12" cy="12" r="2.4" />
      <circle cx="19.5" cy="12" r="2.4" />
    </svg>
  );
}

export function MapIcon() {
  return (
    <svg viewBox="0 0 36 30" width="28" height="23" aria-hidden="true">
      <path fill="#8ebca2" d="M1 7l11-4v22L1 29z" />
      <path fill="#57886f" d="M12 3l12 4v22l-12-4z" />
      <path fill="#afd0ad" d="M24 7l11-4v22l-11 4z" />
      <path
        d="M5 22q3-8 10-4t12-3"
        fill="none"
        stroke="#14291f"
        strokeWidth="1.9"
        strokeDasharray="3 2"
      />
      <path
        fill="#ffcf71"
        stroke="#13231a"
        strokeWidth="1.4"
        d="M26 17s-7-6-7-10a7 7 0 1 1 14 0c0 4-7 10-7 10Z"
      />
      <circle cx="26" cy="7" r="2.4" fill="#17291b" />
    </svg>
  );
}

export function CardsIcon() {
  return (
    <svg width="25" height="25" viewBox="0 0 32 32" aria-hidden="true">
      <rect
        x="5"
        y="5"
        width="17"
        height="22"
        rx="3"
        transform="rotate(-16 14 16)"
        fill="#629572"
        stroke="#afdab3"
      />
      <g transform="rotate(12 20 16)">
        <rect
          x="11"
          y="4"
          width="17"
          height="24"
          rx="3"
          fill="#fae9bb"
          stroke="#1a2b21"
        />
        <path
          fill="#22543b"
          d="M19.5 8Q20 15 26 16Q20 17 19.5 24Q19 17 13 16Q19 15 19.5 8"
        />
      </g>
    </svg>
  );
}
