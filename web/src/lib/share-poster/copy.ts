import type { Locale } from '@/lib/i18n/locale';

export interface SharePosterCopy {
  button: string;
  special: string;
  issue: (n: number) => string;
  editor: string;
  source: (name: string) => string;
  scan: string;
  brandSub: string;
  wechatHint: string;
  desktopHint: string;
  mobileHint: string;
  download: string;
  copy: string;
  copied: string;
  copyFail: string;
  creating: string;
  failed: string;
  retry: string;
  close: string;
  alt: (title: string) => string;
  wechatSave: string;
}

export const SHARE_POSTER_COPY: Record<Locale, SharePosterCopy> = {
  en: {
    button: 'Share poster',
    special: '2027 NEW YEAR SPECIAL',
    issue: (n) => `Issue ${String(n).padStart(2, '0')}`,
    editor: 'FROM THE EDITOR',
    source: (name) => `Source: ${name}`,
    scan: 'SCAN TO READ',
    brandSub: 'Curated design · Skills archive · Trilingual',
    wechatHint: 'Press and hold the image to save or send',
    desktopHint: 'Download the poster or copy the link to share',
    mobileHint: 'Download the poster or press and hold to save',
    download: 'Download PNG',
    copy: 'Copy link',
    copied: 'Link copied',
    copyFail: "Couldn't copy. Select the link below.",
    creating: 'Creating poster…',
    failed: "Couldn't create the poster. Try again or copy the link.",
    retry: 'Retry',
    close: 'Close',
    alt: (title) => `Moyu Weekly sharing poster: ${title}`,
    wechatSave: 'In WeChat, press and hold the image to save it',
  },
  zh: {
    button: '分享海报',
    special: '2027 跨年特刊',
    issue: (n) => `第 ${n} 期`,
    editor: '卷首语',
    source: (name) => `来源：${name}`,
    scan: '长按识别二维码阅读',
    brandSub: '设计精选 · 技能档案 · 中英日三语',
    wechatHint: '长按图片，发送给朋友或保存图片',
    desktopHint: '下载海报或复制链接进行分享',
    mobileHint: '下载海报，或长按图片保存',
    download: '下载 PNG',
    copy: '复制链接',
    copied: '链接已复制',
    copyFail: '复制失败，请手动复制下方链接',
    creating: '正在生成海报…',
    failed: '海报生成失败，请重试或复制链接',
    retry: '重试',
    close: '关闭',
    alt: (title) => `Moyu Weekly 分享海报：${title}`,
    wechatSave: '微信内请长按图片保存',
  },
  ja: {
    button: 'ポスター共有',
    special: '2027 新春特集',
    issue: (n) => `第${n}号`,
    editor: '巻頭言',
    source: (name) => `出典：${name}`,
    scan: 'QRで記事を読む',
    brandSub: 'デザイン記事 · スキルアーカイブ · 3言語',
    wechatHint: '画像を長押しして保存・送信',
    desktopHint: 'ポスターを保存するか、リンクをコピーして共有',
    mobileHint: 'ポスターを保存するか、長押しして保存',
    download: 'PNGをダウンロード',
    copy: 'リンクをコピー',
    copied: 'リンクをコピーしました',
    copyFail: 'コピーできません。下のリンクを選択してください',
    creating: 'ポスターを作成中…',
    failed: 'ポスターを作成できませんでした。再試行するか、リンクをコピーしてください',
    retry: '再試行',
    close: '閉じる',
    alt: (title) => `Moyu Weekly 共有ポスター：${title}`,
    wechatSave: 'WeChatでは画像を長押しして保存してください',
  },
};
