import { NextResponse } from 'next/server';
import { listPublishedSearchHits, searchPublishedArticles } from '@/lib/store';
import { getSkills } from '@/lib/skills-store';
import { filterSkillsByKeyword } from '@/lib/skill-utils';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') ?? '';
  const skills = getSkills();
  const trimmed = q.trim();

  return NextResponse.json({
    query: q,
    data: {
      articles: trimmed ? searchPublishedArticles(trimmed) : listPublishedSearchHits(),
      skills: trimmed ? filterSkillsByKeyword(skills, trimmed) : skills,
    },
  });
}
