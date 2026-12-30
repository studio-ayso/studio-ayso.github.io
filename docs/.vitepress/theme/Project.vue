<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { site } from '../site'

const { frontmatter: fm } = useData()

const images = computed<string[]>(() =>
  Array.isArray(fm.value.images) ? fm.value.images.filter(Boolean) : [],
)
const dateFa = computed(() => {
  if (!fm.value.date) return ''
  const d = new Date(fm.value.date)
  return Number.isNaN(d.getTime()) ? String(fm.value.date) : d.toLocaleDateString('fa-IR')
})
const src = (u: string) => (u.startsWith('http') ? u : withBase(u))
</script>

<template>
  <article class="project">
    <div class="container project-inner">
      <header class="project-head">
        <p v-if="fm.category" class="kicker">{{ fm.category }}</p>
        <h1>{{ fm.title }}</h1>
        <p class="project-meta">
          <span v-if="fm.client">{{ fm.client }}</span>
          <span v-if="fm.client && dateFa" class="dot" aria-hidden="true">•</span>
          <span v-if="dateFa">{{ dateFa }}</span>
        </p>
        <p v-if="fm.description" class="lead">{{ fm.description }}</p>
      </header>

      <div v-if="fm.video" class="player-wrap">
        <video
          class="player"
          controls
          preload="metadata"
          playsinline
          :poster="fm.poster || undefined"
          :src="fm.video"
        />
      </div>
      <img
        v-else-if="fm.cover"
        class="project-cover"
        :src="src(fm.cover)"
        :alt="fm.title"
      />

      <div v-if="images.length" class="gallery">
        <a v-for="(img, i) in images" :key="i" :href="img" target="_blank" rel="noopener">
          <img :src="src(img)" :alt="`${fm.title} — عکس ${i + 1}`" loading="lazy" />
        </a>
      </div>

      <div class="vp-doc project-body">
        <Content />
      </div>

      <aside class="project-cta">
        <div>
          <h2>پروژه‌ی مشابهی دارید؟</h2>
          <p>برای سفارش عکس یا ویدیوی محصول در تماس باشید.</p>
        </div>
        <a class="btn btn--accent" :href="site.contactHref" target="_blank" rel="noopener">
          {{ site.contactLabel }}
        </a>
      </aside>
    </div>
  </article>
</template>
