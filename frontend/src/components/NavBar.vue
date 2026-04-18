<template>
  <nav class="navbar">
    <div class="container nav-inner">
      <!-- Logo -->
      <router-link to="/dashboard" class="nav-brand">
        <span class="brand-icon">🧠</span>
        <span class="brand-text">GrowthAI</span>
      </router-link>

      <!-- Nav Links -->
      <div class="nav-links" :class="{ open: mobileOpen }">
        <router-link to="/dashboard" class="nav-link" @click="mobileOpen = false">
          <span>📊</span> Dashboard
        </router-link>
        <router-link to="/habits" class="nav-link" @click="mobileOpen = false">
          <span>✅</span> Habits
        </router-link>
        <router-link to="/habits/new" class="nav-link" @click="mobileOpen = false">
          <span>➕</span> Log Habit
        </router-link>
        <router-link to="/ai-coach" class="nav-link" @click="mobileOpen = false">
          <span>🤖</span> AI Coach
        </router-link>
        <router-link to="/history" class="nav-link" @click="mobileOpen = false">
          <span>📜</span> History
        </router-link>
      </div>

      <!-- User + Logout -->
      <div class="nav-actions">
        <div class="user-chip">
          <span class="user-avatar">{{ initials }}</span>
          <span class="user-name">{{ authStore.user?.username }}</span>
        </div>
        <button class="btn btn-ghost btn-sm" @click="handleLogout">Sign Out</button>
        <button class="hamburger" @click="mobileOpen = !mobileOpen">☰</button>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()
const router = useRouter()
const mobileOpen = ref(false)

const initials = computed(() => {
  const name = authStore.user?.username || 'U'
  return name.slice(0, 2).toUpperCase()
})

function handleLogout() {
  authStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.navbar {
  position: sticky; top: 0; z-index: 100;
  background: rgba(10, 11, 15, 0.85);
  backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid var(--border);
  padding: 0 0;
}
.nav-inner {
  display: flex; align-items: center; justify-content: space-between;
  height: 64px; gap: 24px;
}
.nav-brand {
  display: flex; align-items: center; gap: 10px;
  text-decoration: none; flex-shrink: 0;
}
.brand-icon { font-size: 1.6rem; }
.brand-text {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 1.2rem; font-weight: 700;
  background: var(--gradient-primary);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
}
.nav-links { display: flex; align-items: center; gap: 4px; flex: 1; }
.nav-link {
  display: flex; align-items: center; gap: 6px;
  padding: 8px 14px; border-radius: var(--radius-md);
  color: var(--text-secondary); text-decoration: none;
  font-size: 0.88rem; font-weight: 500; transition: var(--transition);
}
.nav-link:hover, .nav-link.router-link-active {
  background: rgba(108, 99, 255, 0.12);
  color: var(--accent-primary);
}
.nav-actions { display: flex; align-items: center; gap: 12px; }
.user-chip {
  display: flex; align-items: center; gap: 8px;
  background: rgba(255,255,255,0.05); border: 1px solid var(--border);
  border-radius: var(--radius-full); padding: 5px 14px 5px 6px;
}
.user-avatar {
  width: 28px; height: 28px; border-radius: 50%;
  background: var(--gradient-primary);
  display: flex; align-items: center; justify-content: center;
  font-size: 0.7rem; font-weight: 700; color: #fff;
}
.user-name { font-size: 0.85rem; font-weight: 600; color: var(--text-secondary); }
.hamburger { display: none; background: none; border: none; color: var(--text-primary); font-size: 1.4rem; cursor: pointer; }

@media (max-width: 768px) {
  .nav-links {
    display: none; position: absolute; top: 64px; left: 0; right: 0;
    flex-direction: column; background: var(--bg-secondary);
    border-bottom: 1px solid var(--border); padding: 16px;
  }
  .nav-links.open { display: flex; }
  .nav-link { width: 100%; }
  .hamburger { display: block; }
  .user-name { display: none; }
}
</style>
