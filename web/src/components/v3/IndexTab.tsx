'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Skill } from '@/types';
import { pad2 } from '@/lib/v3-editorial';

export type IndexTabTone = 'blue' | 'gray' | 'ink' | 'wash';

/** 活页文件夹耳签：耳片写编号与阶段，主体写方法名与摘要。 */
export function IndexTab({
  skill,
  index,
  prefix,
  tone,
  children,
  onClick,
}: {
  skill: Skill;
  index: number;
  prefix?: string;
  tone: IndexTabTone;
  children?: ReactNode;
  onClick?: () => void;
}) {
  const i18n = useI18n();
  return (
    <Link href={`/skills/${skill.id}`} className={`v3-tab v3-tab--${tone}`} onClick={onClick}>
      <span className="v3-tab__idx">
        {prefix ? `${prefix} ` : ''}
        {pad2(index)} · {i18n.stage(skill.category)}
      </span>
      <span className="v3-tab__shape">
        <strong className="v3-tab__name">{skill.name}</strong>
        <span className="v3-tab__desc">{skill.introduction}</span>
        {children}
      </span>
    </Link>
  );
}
