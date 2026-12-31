'use client';

import { useI18n } from '@/components/providers/I18nProvider';

/** 第 6 期主推文章「预制卡片 / 智能拼装」的孔版插图。 */
export function PresetCardsArt() {
  const { t } = useI18n();
  return (
    <svg viewBox="0 0 354 222" fill="none" className="v3-micro-art" aria-hidden="true">
    <defs>
    <pattern id="dots-old" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.3" cy="1.3" r="1" fill="#3276F9"/></pattern>
    </defs>
    <g>
    <path d="M0 24H354M0 207H354" stroke="#B9BDC0" strokeDasharray="3 4"/>
    <text x="0" y="13" fill="#454A53" fontSize="10">{t('预定义模板')}</text>
    <g>
    <rect x="7" y="43" width="157" height="158" fill="#3276F9"/>
    <rect x="1" y="37" width="157" height="158" fill="#F4F3EF" stroke="#14171F"/>
    <rect x="12" y="48" width="135" height="65" fill="url(#dots-old)"/>
    <circle cx="79" cy="80" r="24" fill="#3276F9"/>
    <path d="M55 80H103M79 56V104" stroke="#F4F3EF"/>
    <rect x="12" y="125" width="88" height="7" fill="#14171F"/>
    <rect x="12" y="141" width="127" height="4" fill="#AAAFB4"/>
    <rect x="12" y="151" width="108" height="4" fill="#AAAFB4"/>
    <rect x="12" y="169" width="43" height="13" fill="#3276F9"/>
    <text x="126" y="180" fill="#454A53" fontSize="10">01</text>
    </g>
    <g>
    <rect x="193" y="43" width="157" height="158" fill="#9EA3A7"/>
    <rect x="187" y="37" width="157" height="158" fill="#F4F3EF" stroke="#14171F"/>
    <rect x="198" y="48" width="135" height="65" fill="#D3D5D5"/>
    <rect x="239" y="56" width="48" height="48" fill="#8E949A"/>
    <path d="M239 80H287M263 56V104" stroke="#F4F3EF"/>
    <rect x="198" y="125" width="88" height="7" fill="#14171F"/>
    <rect x="198" y="141" width="127" height="4" fill="#AAAFB4"/>
    <rect x="198" y="151" width="108" height="4" fill="#AAAFB4"/>
    <rect x="198" y="169" width="43" height="13" fill="#737980"/>
    <text x="312" y="180" fill="#454A53" fontSize="10">02</text>
    </g>
    <text x="0" y="221" fill="#454A53" fontSize="10">{t('固定版式')}</text>
    <text x="354" y="221" textAnchor="end" fill="#454A53" fontSize="10">{t('重复组合')}</text>
    </g>
    </svg>
  );
}

export function GenerativeUiArt() {
  const { t } = useI18n();
  return (
    <svg viewBox="0 0 354 222" fill="none" className="v3-micro-art" aria-hidden="true">
    <defs><pattern id="dots-new" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.3" cy="1.3" r=".9" fill="#3276F9"/></pattern></defs>
    <g>
    <text x="0" y="13" fill="#fff" fontSize="10">{t('组件原语')}</text>
    <rect x="76" y="1" width="42" height="17" stroke="#fff"/>
    <text x="97" y="13" textAnchor="middle" fill="#fff" fontSize="10">{t('文本')}</text>
    <rect x="124" y="1" width="42" height="17" stroke="#fff"/>
    <text x="145" y="13" textAnchor="middle" fill="#fff" fontSize="10">{t('图表')}</text>
    <rect x="172" y="1" width="42" height="17" stroke="#fff"/>
    <text x="193" y="13" textAnchor="middle" fill="#fff" fontSize="10">{t('列表')}</text>
    <path d="M224 10H354" stroke="#fff" strokeOpacity=".7" strokeDasharray="2 3"/>
    <path d="M177 27V36M177 31H177" stroke="#fff"/>
    <rect x="7" y="43" width="347" height="158" fill="#1A47B8"/>
    <rect x="1" y="37" width="347" height="158" fill="#F4F3EF" stroke="#14171F"/>
    <text x="13" y="57" fill="#14171F" fontSize="12" className="v3-micro-art__sans" fontWeight="700">{t('你想比较哪两项？')}</text>
    <path d="M1 69H348" stroke="#14171F"/>
    <rect x="12" y="80" width="157" height="73" fill="#3276F9"/>
    <rect x="178" y="80" width="157" height="73" fill="#E2E4E4"/>
    <text x="22" y="97" fill="white" fontSize="10">{t('选项 A')}</text>
    <text x="188" y="97" fill="#14171F" fontSize="10">{t('选项 B')}</text>
    <rect x="103" y="126" width="12" height="19" fill="#fff"/>
    <rect x="121" y="113" width="12" height="32" fill="#fff"/>
    <rect x="139" y="98" width="12" height="47" fill="#fff"/>
    <rect x="22" y="113" width="61" height="5" fill="#fff"/>
    <rect x="22" y="124" width="45" height="4" fill="#C9DAFF"/>
    <rect x="269" y="119" width="12" height="26" fill="#14171F"/>
    <rect x="287" y="130" width="12" height="15" fill="#14171F"/>
    <rect x="305" y="105" width="12" height="40" fill="#14171F"/>
    <rect x="188" y="113" width="61" height="5" fill="#14171F"/>
    <rect x="188" y="124" width="45" height="4" fill="#9DA2A8"/>
    <text x="13" y="179" fill="#1A47B8" fontSize="11" className="v3-micro-art__sans">{t('并排查看差异')}</text>
    <rect x="264" y="163" width="71" height="22" fill="#14171F"/>
    <text x="299" y="178" textAnchor="middle" fill="#fff" fontSize="10" className="v3-micro-art__sans">{t('选择此项')}</text>
    <text x="0" y="221" fill="#fff" fontSize="10">{t('文本 + 图表 + 操作')}</text>
    <text x="354" y="221" textAnchor="end" fill="#fff" fontSize="10">{t('按需生成')}</text>
    </g>
    </svg>
  );
}
