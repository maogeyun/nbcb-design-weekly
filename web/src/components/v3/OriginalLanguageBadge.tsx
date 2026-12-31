'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import type { ContentLanguage } from '@/lib/i18n/enums';

/** 标明技能正文与下载文件保留的原文语种。 */
export function OriginalLanguageBadge({ language }: { language: ContentLanguage }) {
  const i18n = useI18n();
  const label = i18n.originalLanguage(language);
  if (!label) return null;
  return (
    <span
      className="v3-orig-lang"
      data-original-language={language}
      title={i18n.t('正文与下载文件保留原文')}
    >
      <span className="v3-orig-lang__code" aria-hidden="true">
        {language.toUpperCase()}
      </span>
      <span className="v3-orig-lang__label">{label}</span>
    </span>
  );
}
