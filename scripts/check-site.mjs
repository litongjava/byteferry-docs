import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Validate rendered URLs and heading IDs, including links from the theme and home frontmatter.
const dist = '.vitepress/dist'
const pages = new Map()
for (const file of readdirSync(dist, { recursive: true })) {
  if (!file.endsWith('.html') || file === '404.html') continue
  const path = '/' + file.replaceAll('\\', '/').replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')
  pages.set(path, readFileSync(join(dist, file), 'utf8'))
}

const origin = 'https://byteferry.io.nexus'
const errors = new Set()
for (const [path, html] of pages) {
  for (const [, tag, value] of html.matchAll(/<(a|img)\s[^>]*?\b(?:href|src)="([^"]+)"/g)) {
    const url = new URL(value, origin + path)
    if (url.origin !== origin) continue
    const target = decodeURIComponent(url.pathname)
    const fragment = decodeURIComponent(url.hash.slice(1))
    if (tag === 'img') {
      if (!existsSync(join(dist, target))) errors.add(`${path}: missing image ${value}`)
    } else if (!pages.has(target) || (fragment && !pages.get(target).includes(`id="${fragment}"`))) {
      errors.add(`${path}: missing link target ${value}`)
    }
  }
}
if (!pages.has('/') || !pages.has('/guide/start')) errors.add('Missing home or quick start')
if (errors.size) throw new Error([...errors].join('\n'))
console.log(`Checked internal links, anchors and images on ${pages.size} pages`)
