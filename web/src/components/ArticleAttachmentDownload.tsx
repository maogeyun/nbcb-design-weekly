'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import type { ArticleAttachment } from '@/types';
import { downloadToastLabel, usePublicToast } from '@/components/v2/PublicToast';
import { IconDownload } from '@/components/v2/PublicIcons';

interface ArticleAttachmentDownloadProps {
  attachment: ArticleAttachment;
  size?: 'small' | 'middle' | 'large';
  block?: boolean;
}

export function ArticleAttachmentDownload({
  attachment,
  size = 'small',
  block = false,
}: ArticleAttachmentDownloadProps) {
  const i18n = useI18n();
  const { t } = i18n;
  const { showToast } = usePublicToast();
  return (
    <a
      className={`v2-btn v2-btn--ghost${size === 'large' ? '' : ' v2-btn--small'}${block ? ' v3-btn--block' : ''}`}
      href={attachment.url}
      download={attachment.original_name}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => showToast(downloadToastLabel(attachment.original_name, i18n.locale))}
    >
      <IconDownload size={14} />
      {t('下载附件')}
    </a>
  );
}
