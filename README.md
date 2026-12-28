# BIOENGINEERING HORIZONS

**Биоинженерия көкжиегі · 生物工程前沿 · Bioengineering Horizons**

一个以哈萨克语、中文和英语阅读生物工程文献的学生独立项目。每个研究方向均收录一篇真实论文的原创短评，并以统一段落 ID 支持对照阅读。内容通过静态生成发布，个人收藏保存在读者浏览器中。

## 本机启动

需要 Node.js 24。项目根目录执行以下命令：

```sh
npm install
npm run dev
```

浏览器打开终端显示的地址。首页入口支持 /kk/、/zh/ 和 /en/。另开终端运行 `npm run studio` 可维护本机草稿。构建好的站点位于 dist。

| 命令 | 用途 |
| --- | --- |
| npm ci | 根据 package-lock.json 安装依赖 |
| npm run dev | Astro 开发服务 |
| npm run studio | 仅回环地址监听的 Vite 内容编辑器 |
| npm run validate | 检查配置、文献、素材和术语关联 |
| npm run check | Astro 与 TypeScript 检查 |
| npm test | Vitest 单元测试 |
| npm run build | 校验并生成静态站点 |
| npm run test:e2e | 使用构建产物及 Studio 运行 Chromium 测试 |
| npm run preview | 预览静态构建 |

首次运行浏览器测试前执行 `npx playwright install chromium` 和 `npm run build`。Lighthouse 测量可在启动预览后执行 `node scripts/audit.mjs http://127.0.0.1:4321/en/`。

## 项目目录

| 路径 | 内容 |
| --- | --- |
| src/pages | 静态页面、搜索索引和 robots.txt |
| src/components | 全局布局、首页、浏览器和阅读器 |
| src/content/literature | 六篇论文的元数据及三语短评 |
| src/data | 集中配置、研究方向和三语词库 |
| src/lib | 数据模型、Markdown、安全渲染、引用与本机存储 |
| public/assets | 品牌、原创程序化示意图、占位图与 CSL 样式 |
| studio | 本机编辑器 |
| tests | 单元及浏览器测试 |
| dist | 可托管的公开静态站点 |

## 维护文档

- [文献添加与来源记录](docs/CONTENT.md)
- [Content Studio 使用指南](docs/STUDIO.md)
- [部署指南](docs/DEPLOY.md)
- [测试结果和交付边界](docs/TESTING.md)

本项目独立于阿法拉比哈萨克国立大学。页脚提供大学友情链接、学术检索资源和当前语言的项目声明。品牌图形和科研示意图由项目生成，图片说明注明其性质。CSL 样式文件保留上游作者与许可信息。

