# 部署到 GitHub Pages

需要 Node.js 24 和 npm。源码库根目录包含 package-lock.json 与 .github/workflows/pages.yml。

1. 将本项目推送至目标 GitHub 仓库的 main 分支。
2. 在仓库 Settings → Pages → Build and deployment 中选择 GitHub Actions。
3. 推送更新或在 Actions 中手动运行 Publish Bioengineering Horizons。构建任务安装锁定依赖、校验数据、检查类型、执行单元测试并生成静态文件。
4. 查看 deploy 作业的 github-pages 环境链接。工作流只上传 dist，地址由 Pages 的 configure-pages 步骤确定。
5. 绑定自定义域名时，在仓库 Pages 设置中填写域名并配置域名商的 DNS，再运行一次工作流，让 canonical、hreflang 和 Sitemap 使用新地址。

## 手动构建

本地预览使用 localhost 的 canonical。手工上传到其他托管环境前，应设置 SITE_URL 为实际站点源，BASE_PATH 为实际路径。PowerShell 示例：

```powershell
$env:SITE_URL = 'https://example.org'
$env:BASE_PATH = '/research'
npm ci
npm run build
npm run preview
```

将 dist 的内容放在该路径下。根域名部署时把 BASE_PATH 设为 /。浏览器通过 HTTP(S) 加载 ES 模块和本地搜索索引，请使用预览服务打开构建结果。

