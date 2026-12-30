import type { ReactNode } from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

function LineIcon({
  size = 16,
  className,
  children,
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function IconSearch(props: IconProps) {
  return (
    <LineIcon {...props}>
      <circle cx="11" cy="11" r="6.25" />
      <path d="M16.2 16.2 20 20" />
    </LineIcon>
  );
}

export function IconCopy(props: IconProps) {
  return (
    <LineIcon {...props}>
      <rect x="8.5" y="8.5" width="10" height="10" rx="2" />
      <path d="M6.5 15.5H6A2 2 0 0 1 4 13.5V6A2 2 0 0 1 6 4h7.5A2 2 0 0 1 15.5 6v.5" />
    </LineIcon>
  );
}

export function IconDownload(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M12 4.5v10" />
      <path d="M8 11.5 12 15.5 16 11.5" />
      <path d="M5 19.5h14" />
    </LineIcon>
  );
}

export function IconExternal(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M14 5h5v5" />
      <path d="M19 5 11 13" />
      <path d="M17 13.5V18a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 4 18V8A1.5 1.5 0 0 1 5.5 6.5H10" />
    </LineIcon>
  );
}

export function IconView(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M2.8 12s3.4-6.2 9.2-6.2S21.2 12 21.2 12s-3.4 6.2-9.2 6.2S2.8 12 2.8 12Z" />
      <circle cx="12" cy="12" r="2.4" />
    </LineIcon>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M5 12.5 9.6 17 19 7.5" />
    </LineIcon>
  );
}

export function IconCross(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M7 7 17 17" />
      <path d="M17 7 7 17" />
    </LineIcon>
  );
}

export function IconWarn(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M12 4.8 20.2 19H3.8L12 4.8Z" />
      <path d="M12 10v4.2" />
      <path d="M12 16.8h.01" />
    </LineIcon>
  );
}

export function IconArrowRight(props: IconProps) {
  return (
    <LineIcon {...props}>
      <path d="M5 12h14" />
      <path d="M13 6.5 18.5 12 13 17.5" />
    </LineIcon>
  );
}
