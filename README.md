# ByteFerry 中文文档

[文档首页](https://byteferry.io.nexus/) · [第一次传输](https://byteferry.io.nexus/guide/start) · [服务端部署](https://byteferry.io.nexus/server/setup) · [线路选择](https://byteferry.io.nexus/network/routes)

这是 ByteFerry 的独立使用手册，使用 VitePress 构建。仓库不包含文件服务程序、配对凭据或安装包。本站不接收文件传输请求。

## 本地预览

使用 Node.js 22 和 npm，在仓库根目录执行：

```sh
npm ci
npm run dev
```

开发地址为 `http://127.0.0.1:5174/`。预览生产产物：

```sh
npm run build
npm run preview
```

构建会检查实际生成的站内链接、锚点和图片。生产预览地址为 `http://127.0.0.1:4174/`。修改页面时同步维护 `.vitepress/config.mts` 的导航和侧栏，截图放在 `public/`，先移除私人路径、实际服务地址和凭据。

## 自动部署

推送 `main` 后，Cloudflare Pages 直接从 GitHub 拉取仓库，在根目录执行 `npm run build`，发布 `.vitepress/dist` 到 `https://byteferry.io.nexus/`。项目名为 `byteferry-docs`，只有生产分支自动发布。GitHub Actions 的 Docs 工作流负责验证构建，不使用 Cloudflare 密钥。

上线时核对 Pages 生产部署的 Git 提交和正式域名上的页面内容。构建失败时检查 Deployments 日志；需要恢复时可在 Pages 回滚到上一次可用的生产部署，并在 Git 中撤销相应修改。
