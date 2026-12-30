<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { data as projects } from '../../projects.data'
import { site } from '../site'

const active = ref('همه')
const categories = computed(() => [
  'همه',
  ...new Set(projects.map((p) => p.category).filter(Boolean)),
])
const visible = computed(() =>
  active.value === 'همه' ? projects : projects.filter((p) => p.category === active.value),
)

const coverSrc = (cover: string) =>
  !cover ? '' : cover.startsWith('http') ? cover : withBase(cover)
</script>

<template>
  <section class="hero">
    <h1>{{ site.name }} <span>{{ site.nameEn }}</span></h1>
    <p>{{ site.intro }}</p>
  </section>

  <section id="works" class="works">
    <div v-if="categories.length > 2" class="chips">
      <button
        v-for="c in categories"
        :key="c"
        :class="{ active: active === c }"
        @click="active = c"
      >
        {{ c }}
      </button>
    </div>

    <p v-if="!visible.length" class="empty">
      هنوز نمونه‌کاری اینجا منتشر نشده است؛ به‌زودی اولین پروژه‌ها را می‌بینید.
    </p>

    <div v-else class="grid">
      <a v-for="p in visible" :key="p.url" class="card" :href="withBase(p.url)">
        <img v-if="p.cover" :src="coverSrc(p.cover)" :alt="p.title" loading="lazy" />
        <div class="card-body">
          <h2>{{ p.title }}</h2>
          <p class="meta">
            <span v-if="p.client">{{ p.client }}</span>
            <span v-if="p.category" class="badge">{{ p.category }}</span>
          </p>
        </div>
      </a>
    </div>
  </section>

  <section id="about" class="about">
    <h2>درباره‌ی من</h2>
    <p>{{ site.about }}</p>
    <a id="contact" class="contact-btn" :href="site.contactHref">{{ site.contactLabel }}</a>
  </section>
</template>
