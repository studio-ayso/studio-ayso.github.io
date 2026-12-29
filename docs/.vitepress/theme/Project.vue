<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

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
    <a class="back" :href="withBase('/#works')">→ همه‌ی نمونه‌کارها</a>

    <h1>{{ fm.title }}</h1>
    <p class="meta">
      <span v-if="fm.client">{{ fm.client }}</span>
      <span v-if="fm.category" class="badge">{{ fm.category }}</span>
      <span v-if="dateFa">{{ dateFa }}</span>
    </p>
    <p v-if="fm.description" class="lead">{{ fm.description }}</p>

    <video
      v-if="fm.video"
      class="player"
      controls
      preload="metadata"
      playsinline
      :poster="fm.poster || undefined"
      :src="fm.video"
    />

    <div v-if="images.length" class="gallery">
      <a v-for="(img, i) in images" :key="i" :href="img" target="_blank" rel="noopener">
        <img :src="src(img)" :alt="`${fm.title} — عکس ${i + 1}`" loading="lazy" />
      </a>
    </div>

    <div class="vp-doc project-body">
      <Content />
    </div>
  </article>
</template>
