'use client';

import Link from 'next/link';
import type { Skill } from '@/types';
import { pickIndexSkills } from '@/lib/v3-editorial';
import { SectionHead } from '@/components/v3/PrintMarks';
import { IndexTab, type IndexTabTone } from '@/components/v3/IndexTab';

const TONES: IndexTabTone[] = ['blue', 'gray', 'ink', 'gray', 'wash'];

export function HomeArchiveCTA({ skills }: { skills: Skill[] }) {
  if (skills.length === 0) return null;
  const picked = pickIndexSkills(skills);

  return (
    <section className="v2-skill-banner v3-methods">
      <SectionHead
        title={`${skills.length} 项设计技能 · 活页索引耳签`}
        en="Methods index"
        extra={
          <Link href="/skills" className="v3-text-link">
            打开完整技能库 ↗
          </Link>
        }
      />
      <div className="v3-tabs">
        {picked.map((skill, index) => (
          <IndexTab key={skill.id} skill={skill} index={index + 1} tone={TONES[index]} slot={index + 1} />
        ))}
      </div>
    </section>
  );
}
