import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Skill } from '@/types';
import { pad2 } from '@/lib/v3-editorial';

export type IndexTabTone = 'blue' | 'gray' | 'ink' | 'wash';

/** 活页文件夹耳签。切角画在内层，外层保留完整的焦点框。 */
export function IndexTab({
  skill,
  index,
  tone,
  slot,
  children,
  onClick,
}: {
  skill: Skill;
  index: number;
  tone: IndexTabTone;
  slot: number;
  children?: ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link
      href={`/skills/${skill.id}`}
      className={`v3-tab v3-tab--${tone} v3-tab--slot-${slot}`}
      onClick={onClick}
    >
      <span className="v3-tab__shape">
        <span className="v3-tab__idx">
          <span>{pad2(index)}</span>
          <span aria-hidden="true">↗</span>
        </span>
        <strong className="v3-tab__name">{skill.name}</strong>
        {children}
      </span>
    </Link>
  );
}
