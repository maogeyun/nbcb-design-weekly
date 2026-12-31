import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSkillWithContent, getSkills } from '@/lib/skills-store';
import { getStaticSkillParams } from '@/lib/static-params';
import { pageTitle } from '@/lib/page-title';
import { buildPageMetadata, shareDescription } from '@/lib/seo';
import { englishSkillDescription, englishSkillTitle } from '@/lib/seo-en-copy';
import { buildSkillCodes } from '@/lib/v3-editorial';
import { BreadcrumbPageData } from '@/components/layout/BreadcrumbProvider';
import { SkillDetailClient } from './SkillDetailClient';

export function generateStaticParams() {
  return getStaticSkillParams();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const detail = id && id !== 'packages' ? getSkillWithContent(id) : null;
  return buildPageMetadata({
    title: pageTitle(englishSkillTitle(detail?.skill)),
    description: shareDescription(englishSkillDescription(detail?.skill)),
    path: `/skills/${id}`,
    ogType: 'website',
  });
}

export default async function SkillDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!id || id === 'packages') {
    notFound();
  }

  const detail = getSkillWithContent(id);
  if (!detail) {
    notFound();
  }

  const skills = getSkills().filter((skill) => skill.id !== 'packages');
  const index = skills.findIndex((skill) => skill.id === id);
  const prev = index > 0 ? skills[index - 1] : null;
  const next = index >= 0 && index < skills.length - 1 ? skills[index + 1] : null;
  const related = skills
    .filter((skill) => skill.category === detail.skill.category && skill.id !== id)
    .slice(0, 3);
  const allCodes = buildSkillCodes(skills);
  const codes = Object.fromEntries([detail.skill, ...related].map((skill) => [skill.id, allCodes[skill.id]]));

  return (
    <>
      <BreadcrumbPageData
        data={{
          skillName: detail.skill.name,
          skillCategory: detail.skill.category,
        }}
      />
      <SkillDetailClient
        skill={detail.skill}
        content={detail.content}
        hasPackage={detail.has_package}
        related={related}
        codes={codes}
        prev={prev}
        next={next}
        skillNumber={index + 1}
        skillCount={skills.length}
      />
    </>
  );
}
