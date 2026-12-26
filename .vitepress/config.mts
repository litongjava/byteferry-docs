import { defineConfig } from 'vitepress'

const origin = 'https://byteferry.io.nexus'
const repository = 'https://github.com/litongjava/byteferry-docs'

export default defineConfig({
  lang: 'zh-CN',
  title: 'ByteFerry 文档',
  description: 'ByteFerry 中文使用手册：配对设备，使用双栏桌面客户端或命令行加密传输文件，自建服务端并配置 Hysteria 2、Realms 或 HTTPS 反向代理。',
  cleanUrls: true,
  srcExclude: ['README.md', '.agents/**', 'temp/**'],
  sitemap: { hostname: origin },
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }],
    ['meta', { name: 'theme-color', content: '#1559c7' }],
    ['meta', { property: 'og:site_name', content: 'ByteFerry 文档' }]
  ],
  transformPageData(page) {
    if (page.relativePath === '404.md') return
    const url = origin + '/' + page.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
    ;(page.frontmatter.head ??= []).push(
      ['link', { rel: 'canonical', href: url }],
      ['meta', { property: 'og:url', content: url }],
      ['meta', { property: 'og:title', content: page.title || 'ByteFerry 文档' }]
    )
  },
  themeConfig: {
    logo: '/logo.svg',
    nav: [
      { text: '快速开始', link: '/guide/start', activeMatch: '^/guide/' },
      { text: '桌面端', link: '/desktop/' },
      { text: '命令行', link: '/cli/' },
      { text: '服务端', link: '/server/setup', activeMatch: '^/server/' },
      { text: '传输加速', link: '/network/routes', activeMatch: '^/network/' },
      { text: '常见问题', link: '/faq' }
    ],
    sidebar: [
      { text: '开始使用', items: [
        { text: '安装与构建', link: '/guide/install' },
        { text: '第一次传输', link: '/guide/start' },
        { text: '双栏桌面客户端', link: '/desktop/' },
        { text: '命令行传输', link: '/cli/' },
        { text: '断点续传与同名冲突', link: '/guide/resume' }
      ] },
      { text: '部署与授权', items: [
        { text: '启动文件服务', link: '/server/setup' },
        { text: '配对与多用户权限', link: '/server/access' },
        { text: 'Nginx 与 Cloudflare', link: '/server/proxy' }
      ] },
      { text: '网络与性能', items: [
        { text: '自动选路与故障回退', link: '/network/routes' },
        { text: 'Hysteria 2 与 Realms 打洞', link: '/network/realms' },
        { text: 'Linux kTLS 与 sendfile', link: '/network/ktls' },
        { text: '测速方法与实测数据', link: '/network/benchmark' }
      ] },
      { text: '维护与排查', items: [
        { text: '更新与回滚', link: '/guide/updates' },
        { text: '常见问题', link: '/faq' }
      ] }
    ],
    search: { provider: 'local', options: { locales: { root: { translations: {
      button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
      modal: { noResultsText: '没有找到相关内容', resetButtonTitle: '清除搜索',
        footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' } }
    } } } } },
    outline: { level: [2, 3], label: '本页目录' },
    socialLinks: [{ icon: 'github', link: repository, ariaLabel: '文档仓库' }],
    editLink: { pattern: `${repository}/edit/main/:path`, text: '在 GitHub 上编辑此页' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    sidebarMenuLabel: '目录', returnToTopLabel: '回到顶部', darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色模式', darkModeSwitchTitle: '切换到深色模式',
    notFound: { title: '没有找到该页', quote: '请检查地址，或搜索文档中的命令和功能名称。', linkText: '返回首页' },
    footer: { message: 'ByteFerry 0.3.0 使用手册 · <a href="https://io.nexus/projects">io.nexus 项目导航</a>' }
  }
})
