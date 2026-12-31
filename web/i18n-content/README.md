# 正文译文覆盖层

把译文放在 `en/` 或 `ja/` 下，文件名为 `issues.json`、`articles.json`、`skills.json`。
`npm run build:static` 会只导出已发布内容，写到 `/static-data/i18n/{en,ja}/`。没有文件时前台不发请求。

```json
{
  "data": {
    "art-c701": {
      "introduction": "Translated summary.",
      "key_points": [{ "title": "First point" }]
    }
  }
}
```

- 按字段合并，数组按下标合并；缺失或留空的字段显示中文原文。
- 技能只接受 `name` 与 `introduction`，正文和下载文件保留原文。
- 期次额外支持 `cover_copy.headline.{lead,turn}` 与 `cover_copy.themes.<articleId>`。
- `banner_config` 在 Banner 解析之后合并，不受中文字数校验限制。
- 合并规则见 `src/lib/i18n/overlay.ts`。
