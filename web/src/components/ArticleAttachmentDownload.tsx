'use client';

import { Button } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import type { ArticleAttachment } from '@/types';
import { downloadToastLabel, usePublicToast } from '@/components/v2/PublicToast';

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
  const { showToast } = usePublicToast();
  return (
    <Button
      size={size}
      block={block}
      icon={<DownloadOutlined />}
      href={attachment.url}
      download={attachment.original_name}
      target="_blank"
      onClick={() => showToast(downloadToastLabel(attachment.original_name))}
    >
      下载附件
    </Button>
  );
}
