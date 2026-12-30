import type { ThemeConfig } from 'antd';
import { brandTokens } from './tokens';

export const appTheme: ThemeConfig = {
  token: {
    colorPrimary: brandTokens.colorPrimary,
    colorPrimaryHover: brandTokens.colorPrimaryHover,
    colorPrimaryActive: brandTokens.colorPrimaryActive,
    colorTextLightSolid: brandTokens.colorOnPrimary,
    controlOutline: brandTokens.colorFocusRing,
    controlOutlineWidth: 3,
    colorPrimaryBg: brandTokens.colorPrimaryBg,
    colorPrimaryBorder: brandTokens.colorPrimaryBorder,
    colorBgLayout: brandTokens.colorBgLayout,
    colorBgContainer: brandTokens.colorBgContainer,
    colorBorder: brandTokens.colorBorder,
    colorText: brandTokens.colorText,
    colorTextSecondary: brandTokens.colorTextSecondary,
    colorTextTertiary: brandTokens.colorTextTertiary,
    colorLink: brandTokens.colorLink,
    colorLinkHover: brandTokens.colorPrimaryHover,
    colorLinkActive: brandTokens.colorPrimaryActive,
    borderRadius: brandTokens.borderRadius,
    borderRadiusLG: brandTokens.borderRadiusLG,
    fontFamily:
      '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
    fontSize: 14,
    controlHeight: 36,
  },
  components: {
    Layout: {
      headerHeight: 64,
      headerBg: brandTokens.colorBgContainer,
      bodyBg: brandTokens.colorBgLayout,
      footerBg: brandTokens.colorBgContainer,
      footerPadding: '24px 24px',
    },
    Menu: {
      horizontalItemSelectedColor: brandTokens.colorLink,
      itemSelectedColor: brandTokens.colorLink,
      itemSelectedBg: brandTokens.colorPrimaryBg,
      itemHoverColor: brandTokens.colorLink,
      activeBarHeight: 0,
      activeBarBorderWidth: 0,
      iconMarginInlineEnd: 4,
    },
    Card: {
      paddingLG: 24,
      borderRadiusLG: brandTokens.borderRadiusLG,
    },
    Button: {
      primaryColor: brandTokens.colorOnPrimary,
      primaryShadow: brandTokens.shadowPrimary,
      defaultShadow: 'none',
      fontWeight: 500,
    },
    Tabs: {
      inkBarColor: brandTokens.colorPrimary,
      itemSelectedColor: brandTokens.colorLink,
      itemHoverColor: brandTokens.colorPrimaryHover,
    },
    Tag: {
      defaultBg: brandTokens.colorPrimaryBg,
    },
    Typography: {
      titleMarginBottom: '0.5em',
      titleMarginTop: 0,
    },
  },
};
