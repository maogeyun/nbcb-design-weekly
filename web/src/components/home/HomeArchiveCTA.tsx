'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import Link from 'next/link';
import type { Skill } from '@/types';
import { pickIndexSkills } from '@/lib/v3-editorial';
import { SectionHead } from '@/components/v3/PrintMarks';
import { IndexTab, type IndexTabTone } from '@/components/v3/IndexTab';
import { ArrowUpRight } from '@/components/v3/V3Arrows';

const TONES: IndexTabTone[] = ['blue', 'gray', 'ink', 'gray', 'wash'];
const MOBILE_TONES: IndexTabTone[] = ['blue', 'gray', 'ink', 'wash'];

export function HomeArchiveCTA({ skills }: { skills: Skill[] }) {
  const { t } = useI18n();
  if (skills.length === 0) return null;
  const picked = pickIndexSkills(skills);
  // 移动端排成 2×2：保留前三枚与最后一枚。
  const mobile = picked.length > 4 ? [...picked.slice(0, 3), picked[picked.length - 1]] : picked;

  return (
    <section className="v2-skill-banner v3-methods">
      <SectionHead
        title={
          <span>
            {t('{n} 项设计技能', { n: skills.length })}<span className="v3-only-desk"> · {t('活页索引耳签')}</span>
          </span>
        }
        en="Methods index"
        extra={
          <Link href="/skills" className="v3-text-link">
            <span className="v3-only-desk">{t('打开完整技能库 ({n})', { n: skills.length })} <ArrowUpRight /></span>
            <span className="v3-only-mob">{t('查看全部')} <ArrowUpRight /></span>
          </Link>
        }
      />
      <div className="v3-tabs v3-tabs--home">
        {picked.map((skill, index) => (
          <IndexTab key={skill.id} skill={skill} index={index + 1} tone={TONES[index]}>
            <span className="v3-tab__cta">{t('查看模板与步骤')} <ArrowUpRight /></span>
          </IndexTab>
        ))}
      </div>
      <div className="v3-tabs v3-tabs--quad">
        {mobile.map((skill, index) => (
          <IndexTab key={skill.id} skill={skill} index={index + 1} tone={MOBILE_TONES[index]}>
            <span className="v3-tab__cta">{t('打开模板')} <ArrowUpRight /></span>
          </IndexTab>
        ))}
      </div>
    </section>
  );
}
