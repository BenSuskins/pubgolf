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
    path="M16 21v-2a6 6 0 0 0-12 0v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M19 8v6M16 11h6"
  />
);
export const AnnounceIcon = ({ size = 24 }: { size?: number }) => (
  <LineIcon
    size={size}
    color={GOLD}
    path="M4 10v4h3l8 5V5L7 10zM19 9a4 4 0 0 1 0 6"
  />
);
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
export const MoreIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
  >
    <circle cx="5" cy="12" r="1.9" />
    <circle cx="12" cy="12" r="1.9" />
    <circle cx="19" cy="12" r="1.9" />
  </svg>
);
export const MapIcon = () => (
  <LineIcon size={24} path="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14" />
);
export const CardsIcon = () => (
  <LineIcon
    size={24}
    path="M9 3h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M4 7v12a3 3 0 0 0 3 3h8"
  />
);
