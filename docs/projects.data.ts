import { createContentLoader } from 'vitepress'

export interface Project {
  title: string
  client: string
  category: string
  date: string
  description: string
  cover: string
  url: string
}

declare const data: Project[]
export { data }

export default createContentLoader('projects/*.md', {
  transform(raw): Project[] {
    return raw
      // پروژه‌های «فقط با لینک» در گالری و هیرو نمایش داده نمی‌شوند؛
      // صفحه‌شان فقط با آدرس مستقیم باز می‌شود.
      .filter(({ frontmatter }) => !frontmatter.unlisted)
      .map(({ url, frontmatter }) => ({
        title: frontmatter.title ?? '',
        client: frontmatter.client ?? '',
        category: frontmatter.category ?? '',
        date: frontmatter.date ?? '',
        description: frontmatter.description ?? '',
        cover: frontmatter.cover ?? '',
        url,
      }))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
  },
})
