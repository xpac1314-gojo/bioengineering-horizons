# 文献添加指南

每篇首发文献均为本站原创导读。文献详情顶部的原文英文标题、作者和 DOI 用于生成引用。三语页面标题描述本站导读，编辑时请保持这两组标题的区别。

1. 复制 src/content/literature 下的一篇文献，或在本地 Studio 导入该文件夹。
2. 使用小写字母、数字和短横线命名目录，meta.json 的 id 必须与目录名相同。选择 src/data/areas.json 中的领域和 src/data/terms.json 中的术语 ID。
3. 根据出版社或书目数据库核对作者顺序、论文类型、日期、卷期、页码和 DOI。免费阅读与开放许可分别记录。无法确认的开放状态填 unknown，未确认的转载许可填 unconfirmed。
4. kk.md、zh.md 和 en.md 使用相同的段落标记，例如 `<!-- segment: context -->`，下一行写标题或正文。每个 ID 唯一，三种语言顺序一致。缺译段的正文可写 `[translation-missing]`。Markdown 支持表格、图片、行内及块级公式。
5. 新图片放入 public/assets/literature，元数据 cover 填 assets/literature 下的实际文件路径。在 credit 中写作者或机构、来源和许可。只在得到授权后发布外部图片。
6. 设置 status 为 published。运行 npm run validate、npm test 和 npm run build，然后预览三种语言。状态 draft 会排除公开页面及搜索与站点地图。仓库公开时，已提交的草稿源文件仍可见。

## 首发核查记录

| 主题 | 书目信息来源 | 本站材料 |
| --- | --- | --- |
| DNA 结构 | [Nature](https://doi.org/10.1038/171737a0) | 三语原创导读 |
| 细胞身份 | [PubMed](https://pubmed.ncbi.nlm.nih.gov/16904174/) | 三语原创导读 |
| 工程生物学 | [PubMed](https://pubmed.ncbi.nlm.nih.gov/16306983/) | 三语原创导读 |
| 蛋白质结构档案 | [RCSB PDB](https://www.rcsb.org/news/5764422199cccf72e74ca39b) | 三语原创导读 |
| 局部比对 | [PubMed](https://pubmed.ncbi.nlm.nih.gov/2231712/) | 三语原创导读 |
| 组织工程 | [PubMed](https://pubmed.ncbi.nlm.nih.gov/8493529/) | 三语原创导读 |

六篇论文的全文翻译及转载授权均待确认。网站仅收录本站导读、书目信息和来源链接。三语术语定义为本站编写，词条附有按英文名称检索 NLM MeSH 的入口。术语译名仍可由学科编辑复核。


三语共享图表可独立成段，在该段正文首行写 `<!-- shared-figure -->`。仅当三语段落内容完全一致时，阅读器将其跨栏展示一次。含译文的表格请分别维护。
