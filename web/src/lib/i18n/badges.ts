import { SPINE_BADGE_META, type SpineBadgeMeta, type SpineBadgeVariant } from '@/lib/spine-badge';
import type { Locale } from './locale';

type BadgeTable = Record<SpineBadgeVariant, SpineBadgeMeta>;

const b = (label: string, copy: string): SpineBadgeMeta => ({ label, copy });

export const BADGE_I18N: Record<Locale, BadgeTable> = {
  zh: SPINE_BADGE_META,
  en: {
    '00-Default-Classic': b('Classic', "This week's good reads are in. Pick one and take your time."),
    '01-UI-Design': b('UI Design', 'Even one pixel off gets a second look from the editors.'),
    '02-Experience': b('Practice', 'Pour a coffee and hear about the pitfalls others hit.'),
    '03-AI-Frontier': b('AI Frontier', 'Tools change every week. Judgment is yours to build.'),
    '04-NewYear-Special': b('New Year', "Happy New Year. Let's keep making good design together."),
    '05-Annual-Review': b('Year in Review', 'Glasses on, looking back. Everything you read this year counts.'),
    '06-Anniversary': b('Anniversary', 'Another day worth stamping. Thanks for reading along.'),
    '07-Archive-Folder': b('Archive', 'Bookmark in place. Every past issue is waiting for you.'),
    '08-Design-System': b('Design System', 'Anchors aligned. Leave the rest to the components.'),
    '09-Motion-Interaction': b('Motion', 'Good motion shows up once, then hands attention back to the content.'),
    '10-User-Research': b('User Research', "Don't rush to sketch. Go ask the people who actually use it."),
    '11-Design-Engineering': b('Design Eng.', "That gap between design and code? Let's close it together."),
    '12-Skills-Lab': b('Skills Lab', "Come here when you're stuck. There's always a method that helps."),
    '13-Global-Search': b('Search', 'Radar on. Articles and methods are all within reach.'),
    '14-About-Colophon': b('About', 'This is the colophon of Moyu Weekly. Thanks for reading this far.'),
    '15-Friday-Moyu': b('Friday Break', 'Shades on. This reading time is fully justified.'),
  },
  ja: {
    '00-Default-Classic': b('定番', '今週の良記事を釣り上げました。一本選んで、ゆっくりどうぞ。'),
    '01-UI-Design': b('UIデザイン', '1ピクセルのずれも、編集部は見逃しません。'),
    '02-Experience': b('デザイン実践', 'コーヒーでも淹れて、先人の失敗談を聞きましょう。'),
    '03-AI-Frontier': b('AI最前線', 'ツールは毎週変わる。判断力は自分で蓄えるもの。'),
    '04-NewYear-Special': b('年越し特集', 'あけましておめでとうございます。今年も一緒にいいデザインを。'),
    '05-Annual-Review': b('年間回顧', '眼鏡をかけて振り返る。この一年に読んだものは全部力になる。'),
    '06-Anniversary': b('周年記念', 'また記念スタンプを押す日が来ました。いつも読んでくれてありがとう。'),
    '07-Archive-Folder': b('アーカイブ', 'しおりを挟んでおきました。バックナンバーはこちらです。'),
    '08-Design-System': b('デザインシステム', 'アンカーは揃いました。あとはコンポーネントにお任せ。'),
    '09-Motion-Interaction': b('モーション', 'いいモーションは一瞬だけ現れて、視線を中身に返します。'),
    '10-User-Research': b('ユーザー調査', '描く前にひと呼吸。実際に使う人に聞いてみましょう。'),
    '11-Design-Engineering': b('デザインエンジニア', 'デザインとコードのすき間、一緒に埋めましょう。'),
    '12-Skills-Lab': b('スキル集', '行き詰まったらここへ。きっと使える手法が見つかります。'),
    '13-Global-Search': b('サイト内検索', 'レーダー起動。記事も手法も探せます。'),
    '14-About-Colophon': b('奥付', 'ここはMoyu週刊の奥付です。最後までめくってくれてありがとう。'),
    '15-Friday-Moyu': b('金曜のひと休み', 'サングラス装着。今の読書タイムは正々堂々と。'),
  },
};
