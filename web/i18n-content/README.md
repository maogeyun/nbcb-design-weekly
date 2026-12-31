# 正文译文覆盖层

把译文放在 `en/` 或 `ja/` 下，文件名为 `issues.json`、`articles.json`、`skills.json`。
`npm run build:static` 会只导出已发布内容，写到 `/static-data/i18n/{en,ja}/`。没有文件时前台不发请求。

```json
{
  "data": {
    "art-c701": {
      "title": "Translated title",
      "introduction": "Translated summary.",
      "focus_tags": ["Tag A", "Tag B"],
      "key_points": [{ "title": "First point", "summary": "…" }],
      "ued_takeaway": "…",
      "infographic": {
        "title": "…",
        "caption": "…",
        "steps": [{ "title": "…", "desc": "…" }]
      }
    }
  }
}
```

## 规则

- 按字段合并，数组按下标合并；缺失或留空的字段显示中文原文。
- 标识、链接、枚举、日期、`infographic.type` / `verbatim` 等结构字段不可覆盖。
- **技能**只接受 `name` 与 `introduction`，正文和下载文件保留原文。
- **期次**额外支持：
  - `cover_copy.headline.{lead,turn}` 与 `cover_copy.themes.<articleId>`（首页/封面短句，不在 store.json）
  - `banner_config` 展示文案（在 Banner 解析之后合并，不受中文字数校验限制）
  - `title`、`cover_summary`、`special_badge`、`special_sections[].title`
  - `editorial_retrospective` / `editorial_notes` 内全部展示字符串
- **文章**可覆盖：`title`、`introduction`、`focus_tags`、`key_points`、`ued_takeaway`，以及信息图全部展示文案：
  - 共用：`title`、`caption`
  - `flow`：`steps[].{title,desc}`
  - `compare`：`left/right.{title,items[]}`
  - `checklist`：`items[].{title,desc}`
  - `architecture`：`layers[].name`、`layers[].blocks[].{name,note}`

合并规则见 `src/lib/i18n/overlay.ts`。覆盖率门禁：`node web/scripts/verify-i18n-content.mjs`。
