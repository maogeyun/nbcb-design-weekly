'use client';

import { useI18n } from '@/components/providers/I18nProvider';
import Link from 'next/link';
import {
  BookOutlined,
  FileSearchOutlined,
  FolderOutlined,
  InfoCircleOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import type { NavKey } from '@/lib/nav-active';

const TABS = [
  { key: '/weekly/current', label: '周刊', icon: BookOutlined },
  { key: '/search', label: '搜索', icon: FileSearchOutlined },
  { key: '/archive', label: '归档', icon: FolderOutlined },
  { key: '/skills', label: '技能', icon: ThunderboltOutlined },
  { key: '/about', label: '关于', icon: InfoCircleOutlined },
] as const;

export function MobileTabBar({ selectedKey }: { selectedKey: NavKey | null }) {
  const { t } = useI18n();
  return (
    <nav className="mobile-tab-bar v3-tabbar" aria-label={t('底部导航')}>
      {TABS.map((tab) => {
        const active = tab.key === selectedKey;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.key}
            href={tab.key === '/weekly/current' ? '/' : tab.key}
            className={`v3-tabbar__item${active ? ' is-active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <Icon aria-hidden="true" />
            <span>{t(tab.label)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
