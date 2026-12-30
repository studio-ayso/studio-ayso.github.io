<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { data as projects } from '../../projects.data'
import { site } from '../site'
import ContactIcon from './ContactIcon.vue'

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

// کاور تازه‌ترین پروژه پس‌زمینه‌ی هیرو می‌شود؛ بدون پروژه، گرادیان پیش‌فرض دیده می‌شود.
const heroCover = computed(() => coverSrc(projects.find((p) => p.cover)?.cover ?? ''))
const tags = computed(() => site.services.map((s) => s.title))
</script>

<template>
  <section class="hero" :class="{ 'hero--photo': heroCover }">
    <div
      v-if="heroCover"
      class="hero-bg"
      :style="{ backgroundImage: `url(${heroCover})` }"
      aria-hidden="true"
    />
    <div class="hero-shade" aria-hidden="true" />
    <div class="container hero-inner">
      <p class="kicker kicker--light">AYSO — PHOTOGRAPHY &amp; VIDEO</p>
      <h1>{{ site.name }} <span>{{ site.nameEn }}</span></h1>
      <p class="hero-intro">{{ site.intro }}</p>
      <ul class="hero-tags">
        <li v-for="t in tags" :key="t">{{ t }}</li>
      </ul>
      <div class="hero-ctas">
        <a class="btn btn--accent" href="#works">دیدن نمونه‌کارها</a>
        <a class="btn btn--ghost" :href="site.contactHref" target="_blank" rel="noopener">
          {{ site.contactLabel }}
        </a>
      </div>
    </div>
  </section>

  <section id="services" class="section">
    <div class="container">
      <header class="section-head">
        <p class="kicker">SERVICES</p>
        <h2>خدمات</h2>
      </header>
      <div class="services">
        <article v-for="s in site.services" :key="s.title" class="service">
          <span class="service-icon"><ContactIcon :name="s.icon" /></span>
          <h3>{{ s.title }}</h3>
          <p>{{ s.text }}</p>
        </article>
      </div>
    </div>
  </section>

  <section id="works" class="section section--alt">
    <div class="container">
      <header class="section-head section-head--row">
        <div>
          <p class="kicker">SELECTED WORKS</p>
          <h2>نمونه‌کارها</h2>
        </div>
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
      </header>

      <p v-if="!visible.length" class="empty">
        هنوز نمونه‌کاری اینجا منتشر نشده است؛ به‌زودی اولین پروژه‌ها را می‌بینید.
      </p>

      <div v-else class="grid">
        <a v-for="p in visible" :key="p.url" class="card" :href="withBase(p.url)">
          <img v-if="p.cover" :src="coverSrc(p.cover)" :alt="p.title" loading="lazy" />
          <div v-else class="card-placeholder" aria-hidden="true">
            <span>{{ p.title.slice(0, 1) }}</span>
          </div>
          <div class="card-overlay">
            <span v-if="p.category" class="badge">{{ p.category }}</span>
            <h3>{{ p.title }}</h3>
            <p v-if="p.client">{{ p.client }}</p>
          </div>
        </a>
      </div>
    </div>
  </section>

  <section id="about" class="section">
    <div class="container about-grid">
      <div class="about-text">
        <p class="kicker">ABOUT</p>
        <h2>درباره‌ی من</h2>
        <p>{{ site.about }}</p>
      </div>
      <div id="contact" class="contact-box">
        <p class="kicker">CONTACT</p>
        <h2>تماس و سفارش</h2>
        <div class="contact-cards">
          <a
            v-for="c in site.contacts"
            :key="c.kind"
            class="contact-card"
            :href="c.href"
            :target="c.kind === 'phone' ? undefined : '_blank'"
            rel="noopener"
          >
            <span class="contact-icon"><ContactIcon :name="c.kind" /></span>
            <span class="contact-meta">
              <small>{{ c.label }}</small>
              <strong dir="ltr">{{ c.value }}</strong>
            </span>
            <span class="contact-arrow" aria-hidden="true">←</span>
          </a>
        </div>
      </div>
    </div>
  </section>
</template>
