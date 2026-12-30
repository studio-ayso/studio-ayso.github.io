import { defineConfig } from 'vitepress'
import { site } from './site'

export default defineConfig({
  lang: 'fa',
  dir: 'rtl',
  title: `${site.name} | ${site.nameEn}`,
  description: site.intro,
  // روی گیت‌هاب پیجز با نام فعلی ریپو: /studio-ayso/
  // اگر ریپو به studio-ayso.github.io تغییر نام داد، در ورک‌فلو BASE_PATH=/ بگذارید.
  base: process.env.BASE_PATH || '/studio-ayso/',
  cleanUrls: true,
  // تم دارک پیش‌فرض است؛ بازدیدکننده با دکمه‌ی بالای صفحه می‌تواند روشنش کند
  // و انتخابش در مرورگر خودش ذخیره می‌شود.
  appearance: 'dark',
  lastUpdated: false,
  head: [
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    [
      'link',
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;700;800&display=swap',
      },
    ],
  ],
  themeConfig: {
    nav: [
      { text: 'نمونه‌کارها', link: '/#works' },
      { text: 'درباره و تماس', link: '/#about' },
    ],
  },
})
