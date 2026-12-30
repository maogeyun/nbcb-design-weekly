'use client';

import Link from 'next/link';
import type { Skill } from '@/types';
import { pickHomeSkillChips } from '@/lib/v2-content';

interface HomeArchiveCTAProps {
  skills: Skill[];
}

export function HomeArchiveCTA({ skills }: HomeArchiveCTAProps) {
  if (skills.length === 0) return null;
  const chips = pickHomeSkillChips(skills);

  return (
    <section className="v2-skill-banner v2-glass-3">
      <div>
        <h2>宁波银行 UED 设计技能库 · 已收录 {skills.length} 项方法工具</h2>
        <p>覆盖需求分析、用户分析、方案设计、设计验收与效果验证五大阶段，支持按分类检索与下载。</p>
        <div className="v2-skill-chips">
          {chips.map((skill) => (
            <Link
              className="v2-chip v2-chip--neutral"
              key={skill.id}
              href={`/skills/${skill.id}`}
            >
              {skill.name}
            </Link>
          ))}
        </div>
      </div>
      <Link href="/skills" className="v2-btn v2-btn--primary">
        探索全部技能 →
      </Link>
    </section>
  );
}
