import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronIcon } from "../icons";

/** A grouped list of rows, like a settings screen. */
export function MenuList({
  label,
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  return (
    <ul className="menu-list" aria-label={label}>
      {children}
    </ul>
  );
}

type MenuItemProps = {
  icon?: ReactNode;
  title: string;
  detail?: string;
  danger?: boolean;
  disabled?: boolean;
  /** Replaces the chevron, such as to mark the row that is live. */
  badge?: string;
  onClick?: () => void;
  href?: string;
};

export function MenuItem({
  icon,
  title,
  detail,
  danger,
  disabled,
  badge,
  onClick,
  href,
}: MenuItemProps) {
  const content = (
    <>
      {icon && <span className="menu-icon">{icon}</span>}
      <span className="menu-text">
        <strong>{title}</strong>
        {detail && <span>{detail}</span>}
      </span>
      {badge ? <b>{badge}</b> : !danger && <ChevronIcon />}
    </>
  );
  if (href?.startsWith("http"))
    return (
      <li>
        <a href={href} target="_blank" rel="noopener noreferrer">
          {content}
        </a>
      </li>
    );
  return (
    <li>
      {href ? (
        <Link href={href}>{content}</Link>
      ) : (
        <button
          type="button"
          data-danger={danger}
          disabled={disabled}
          onClick={onClick}
        >
          {content}
        </button>
      )}
    </li>
  );
}
