/** 摸鱼周刊品牌令牌（与 theme.ts、pc-public-v2.css 对齐） */
export const brandTokens = {
  colorPrimary: '#3276F9',
  colorPrimaryHover: '#2463E6',
  colorPrimaryActive: '#1D52C4',
  colorOnPrimary: '#FFFFFF',
  colorLink: '#1E56D9',
  colorPrimaryBg: '#EAF1FF',
  colorPrimaryBorder: '#C5D9FF',
  shadowPrimary: '0 6px 18px rgba(50, 118, 249, 0.28)',
  colorFocusRing: 'rgba(50, 118, 249, 0.22)',
  colorBgLayout: '#F6F7FA',
  colorBgContainer: '#FFFFFF',
  colorBorder: '#E9E9E9',
  colorText: '#222222',
  colorTextSecondary: '#555555',
  colorTextTertiary: '#999999',
  colorSuccessBg: '#F0FDF4',
  colorSuccess: '#14532D',
  colorInfoBg: '#EFF6FF',
  colorInfo: '#1890FF',
  borderRadius: 8,
  borderRadiusLG: 12,
  borderRadiusXL: 16,
  /** 周刊/文章等阅读页内容区最大宽度 */
  contentMaxWidth: 900,
  /** 首页、顶栏等宽幅布局最大宽度 */
  layoutMaxWidth: 1280,
  colorBorderSecondary: '#F0F0F0',
  colorHeroBg: '#F5F5F5',
  colorTextMuted: '#888888',
} as const;

export const categoryTagStyles = {
  ui_design: {
    color: '#1E56D9',
    background: '#EAF1FF',
    border: '#C5D9FF',
    dot: '#3276F9',
  },
  design_experience: {
    color: '#166534',
    background: '#ECFDF5',
    border: '#BBF7D0',
    dot: '#16A34A',
  },
  ai_frontier: {
    color: '#5B21B6',
    background: '#F3EEFF',
    border: '#DDD6FE',
    dot: '#7C3AED',
  },
} as const;

export const introStatusTagStyles = {
  reviewed: {
    label: '已审核',
    color: '#14532D',
    background: '#F0FDF4',
  },
  pending: {
    label: '待审核',
    color: '#1E56D9',
    background: '#EAF1FF',
  },
  empty: {
    label: '未生成',
    color: '#999999',
    background: '#F6F7FA',
  },
} as const;

export const skillCategoryTagStyles = {
  requirements_analysis: {
    color: '#1E56D9',
    background: '#EAF1FF',
  },
  user_analysis: {
    color: '#7C3AED',
    background: '#F3E8FF',
  },
  solution_design: {
    color: '#0891B2',
    background: '#ECFEFF',
  },
  design_acceptance: {
    color: '#14532D',
    background: '#F0FDF4',
  },
  effect_validation: {
    color: '#BE185D',
    background: '#FDF2F8',
  },
} as const;
