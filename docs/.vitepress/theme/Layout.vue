<script setup lang="ts">
import { computed } from 'vue'
import { useData, useRoute, withBase } from 'vitepress'
import Home from './Home.vue'
import Project from './Project.vue'
import ContactIcon from './ContactIcon.vue'
import { site } from '../site'

const { frontmatter, isDark } = useData()
const route = useRoute()
const year = new Date().getFullYear()

const isHome = computed(() => frontmatter.value.layout === 'home')
// فایل‌های پروژه در docs/projects/ هستند؛ صفحه‌ی پروژه از روی مسیر تشخیص داده می‌شود
// تا فایل‌هایی که صفحه‌ی آپلود می‌سازد به فیلد اضافه‌ای نیاز نداشته باشند.
const isProject = computed(() => /\/projects\/[^/]+$/.test(route.path.replace(/\.html$/, '')))
</script>

<template>
  <div class="ayso">
    <header class="ayso-header">
      <div class="container header-inner">
        <a class="ayso-brand" :href="withBase('/')">
          {{ site.name }} <span>{{ site.nameEn }}</span>
        </a>
        <nav>
          <a :href="withBase('/')">خانه</a>
          <a :href="withBase('/#works')">نمونه‌کارها</a>
          <a :href="withBase('/#services')">خدمات</a>
          <a :href="withBase('/#about')">درباره‌ی من</a>
          <a :href="withBase('/#contact')">تماس</a>
          <button
            class="theme-toggle"
            type="button"
            :aria-label="isDark ? 'روشن کردن تم' : 'تیره کردن تم'"
            :title="isDark ? 'تم روشن' : 'تم تیره'"
            @click="isDark = !isDark"
          >
            {{ isDark ? '☀' : '☾' }}
          </button>
        </nav>
      </div>
    </header>

    <main>
      <Home v-if="isHome" />
      <Project v-else-if="isProject" />
      <div v-else class="container ayso-page vp-doc">
        <Content />
      </div>
    </main>

    <footer class="ayso-footer">
      <div class="container footer-grid">
        <div>
          <a class="ayso-brand" :href="withBase('/')">
            {{ site.name }} <span>{{ site.nameEn }}</span>
          </a>
          <p class="footer-intro">{{ site.intro }}</p>
        </div>
        <nav class="footer-nav">
          <a :href="withBase('/#works')">نمونه‌کارها</a>
          <a :href="withBase('/#services')">خدمات</a>
          <a :href="withBase('/#about')">درباره‌ی من</a>
          <a :href="withBase('/#contact')">تماس</a>
        </nav>
        <div class="footer-socials">
          <a
            v-for="c in site.contacts"
            :key="c.kind"
            :href="c.href"
            :target="c.kind === 'phone' ? undefined : '_blank'"
            rel="noopener"
            :aria-label="c.label"
            :title="c.label"
          >
            <ContactIcon :name="c.kind" />
          </a>
        </div>
      </div>
      <div class="container footer-bottom">
        © {{ year }} {{ site.name }} — همه‌ی حقوق نمونه‌کارها محفوظ است.
      </div>
    </footer>
  </div>
</template>
