<script setup>
import { computed, onMounted } from 'vue'
import AuthBar from './components/AuthBar.vue'
import Workspace from './components/Workspace.vue'
import { useAuth } from './stores/auth'
import { buildOAuthStartUrl } from './lib/oauthStart'
import { MAIN_SITE_URL, PRICING_URL } from './lib/siteLinks'

const { authError, isAuthenticated, refreshUser, user } = useAuth()
const currentYear = new Date().getFullYear()

const canUseDb = computed(() => {
  const u = user.value
  if (!u) return false
  if (String(u.role || '').toLowerCase() === 'admin') return true
  const plan = String(u.plan || '').toLowerCase()
  return plan === 'prime' || plan === 'admin' || plan === 'enterprise'
})

function openGoogleLogin() {
  window.location.href = buildOAuthStartUrl('google')
}

onMounted(() => {
  refreshUser()
})
</script>

<template>
  <div class="site-shell">
    <header class="site-header">
      <div class="site-brand">
        <div class="brand-mark">
          <img src="/quantgems-mark.svg" alt="" aria-hidden="true" />
        </div>
        <h1 class="brand-title">
          <span class="brand-title-name">QuantGems®</span>
          <span>金融資料庫</span>
        </h1>
      </div>
      <AuthBar />
    </header>

    <div v-if="authError && !isAuthenticated" class="auth-banner">
      {{ authError }}。請使用右上角「Google 登入」（與主站同一套帳號）。
    </div>

    <section v-if="!isAuthenticated" class="gate">
      <p>請先以 QuantGems 帳號登入。本站讀取 Neon 台股多表（股價、法人、月營收、三大報表、權證），僅 Prime／Admin 可查。資料僅供研究參考，不構成投資建議。</p>
      <button type="button" class="gate-btn" @click="openGoogleLogin">Google 登入</button>
    </section>

    <section v-else-if="!canUseDb" class="gate">
      <p>金融資料庫為 Prime 企業版功能。請至主站升級後再查表。</p>
      <a class="gate-btn" :href="PRICING_URL" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;text-decoration:none">查看方案</a>
    </section>

    <Workspace v-else :allowed="canUseDb" />

    <footer class="product-footer">
      <span>© {{ currentYear }} QuantGems®｜僅供研究參考，不保證資料完整或即時。</span>
      <nav aria-label="相關連結">
        <a :href="MAIN_SITE_URL" target="_blank" rel="noopener noreferrer">QuantGems® 主站</a>
        <a :href="`${MAIN_SITE_URL}/financial-database`" target="_blank" rel="noopener noreferrer">主站四表查詢</a>
        <a :href="PRICING_URL" target="_blank" rel="noopener noreferrer">訂閱方案</a>
      </nav>
    </footer>
  </div>
</template>
