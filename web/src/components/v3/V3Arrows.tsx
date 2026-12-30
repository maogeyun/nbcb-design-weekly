/**
 * 公开站行动点箭头。统一用单色线性内联 SVG，
 * 避免 iOS Safari 把 Unicode 箭头渲染成彩色 Emoji。
 * 尺寸与对齐见 pc-public-v3.css 的 .v3-arrow。
 */
function Arrow({ d }: { d: string }) {
  return (
    <svg
      className="v3-arrow"
      width="1em"
      height="1em"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}

export function ArrowUpRight() {
  return <Arrow d="M4 12 12 4M5.5 4H12v6.5" />;
}

export function ArrowRight() {
  return <Arrow d="M2.5 8h11M9 3.5 13.5 8 9 12.5" />;
}

export function ArrowLeft() {
  return <Arrow d="M13.5 8h-11M7 3.5 2.5 8 7 12.5" />;
}

export function ArrowDown() {
  return <Arrow d="M8 2.5v11M3.5 9 8 13.5 12.5 9" />;
}

export function ArrowUp() {
  return <Arrow d="M8 13.5v-11M3.5 7 8 2.5 12.5 7" />;
}
